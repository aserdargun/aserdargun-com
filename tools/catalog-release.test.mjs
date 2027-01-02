import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { catalogPages, checkCatalog, checkPackage, reconcile, releasePins, sourcePins, sourceRevision } from "./portfolio/catalog.mjs";
import { buildCodes, publicCodes, repository } from "./portfolio/config.mjs";
import { readJson, write } from "./portfolio/files.mjs";

const repo = fileURLToPath(new URL("../", import.meta.url));
const { applications } = readJson(join(repo, "data/living-system.json"));
const apps = applications.filter(row => row.code !== "jpa").map(({ code, releaseSha: sha }) => ({ code, sha }));
const jpa = readJson(join(repo, "jpa/release.json")).commit;
const pins = releasePins(apps, jpa);
const different = sha => sha.slice(0, -1) + (sha.endsWith("f") ? "0" : "f");

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), "catalog-test-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: "pipe" }).trim();
  const put = (name, bytes) => write(join(root, name), bytes);
  const copy = name => put(name, readFileSync(join(repo, name)));
  git("init", "-b", "main");
  git("config", "user.name", "Test");
  git("config", "user.email", "test@example.org");
  git("config", "commit.gpgsign", "false");
  return { root, git, put, copy };
}

test("a release corrects only changed records and never renews content reviews", () => {
  const data = structuredClone(applications);
  const changed = ["usl", "ant", "itl", "eng", "cvl", "jpa"];
  for (const app of data.filter(row => changed.includes(row.code))) {
    app.releaseSha = different(app.releaseSha);
    app.lastReleased = "2020-01-01";
  }
  assert.throws(() => checkCatalog(data, pins), /release mismatch/);
  assert.deepEqual(reconcile(data, pins, "2027-01-01").sort(), changed.sort());
  checkCatalog(data, pins);
  assert.deepEqual(reconcile(data, pins, "2027-01-02"), []);
  assert.deepEqual(data, applications.map(app => changed.includes(app.code)
    ? { ...app, lastReleased: "2027-01-01" } : app));
});

test("missing, duplicate, private and malformed source entries cannot be released", () => {
  for (const entries of [apps.slice(1), [...apps.slice(1), apps[1]], [...apps, { code: "ctm" }]]) {
    assert.throws(() => releasePins(entries, jpa), /exactly once/);
  }
  assert.throws(() => checkCatalog(applications.slice(1), pins), /exactly once/);
  assert.throws(() => releasePins(apps, jpa.slice(0, 8)), /Invalid revision/);
  assert.throws(() => releasePins([...apps.slice(1), { ...apps[0], sha: "" }], jpa), /Invalid revision/);
});

test("both published tables and the full registry must describe the package including JPA", t => {
  const { root, copy, put } = fixture(t);
  for (const [,file] of catalogPages) copy(file);
  copy("jpa/release.json");
  assert.equal(checkPackage(root, { apps }).size, publicCodes.length);
  assert.throws(() => checkPackage(root, { apps: [...apps.slice(1), { ...apps[0], sha: different(apps[0].sha) }] }), /mismatch/);
  put("jpa/release.json", JSON.stringify({ commit: different(jpa) }));
  assert.throws(() => checkPackage(root, { apps }), /jpa release mismatch/);
  copy("jpa/release.json");
  for (const [,file] of catalogPages.slice(1)) {
    const html = readFileSync(join(repo, file), "utf8");
    put(file, html.replace(/<code>[0-9a-f]{8}<\/code>/, "<code>outdated</code>"));
    assert.throws(() => checkPackage(root, { apps }), /incorrect release/);
    copy(file);
  }
});

test("the build and catalog use per-app history and the checked snapshot, even after a portal commit", t => {
  const { root, git, put, copy } = fixture(t);
  for (const code of buildCodes) put("apps/" + code + "/index.html", code);
  for (const name of ["jpa/index.html", "jpa/release.json"]) copy(name);
  git("add", ".");
  git("commit", "-m", "Apps");
  const first = git("rev-parse", "HEAD");
  put("apps/eng/README.md", "Release guidance");
  git("add", ".");
  git("commit", "-m", "English");
  const second = git("rev-parse", "HEAD");
  git("commit", "--allow-empty", "-m", "Portal");
  const actual = sourcePins(root);
  assert.equal(actual.get("jpa"), jpa);
  for (const code of buildCodes) assert.equal(actual.get(code), code === "eng" ? second : first);
  assert.throws(() => sourceRevision(root, "ctm"), /Missing application history/);
  put("jpa/index.html", "different snapshot");
  assert.throws(() => sourcePins(root), /Invalid JPA/);
  git("clone", "--depth=1", pathToFileURL(root).href, "shallow");
  assert.throws(() => sourcePins(join(root, "shallow")), /full Git history/);
});

test("only the validated tree may advance main and dispatch once, with no write on a stale run", t => {
  const { root, git, put } = fixture(t);
  git("commit", "--allow-empty", "-m", "Source");
  git("init", "--bare", "-b", "main", "remote.git");
  git("remote", "add", "origin", join(root, "remote.git"));
  git("push", "origin", "main");
  put("bin/gh", '#!/bin/sh\necho "$*" >> dispatched\n');
  chmodSync(join(root, "bin/gh"), 0o755);
  const original = git("rev-parse", "HEAD");
  const run = overrides => spawnSync("bash", [join(repo, "tools/publish-catalog.sh")], {
    cwd: root, encoding: "utf8",
    env: {
      PATH: join(root, "bin") + ":" + process.env.PATH, HOME: root,
      GITHUB_REF: "refs/heads/main", GITHUB_REPOSITORY: repository, GITHUB_EVENT_NAME: "push",
      GITHUB_STEP_SUMMARY: join(root, "summary"), GITHUB_SHA: original,
      CATALOG_TREE: git("write-tree"), ...overrides,
    },
  });
  assert.notEqual(run().status, 0);
  put("portfolio.json", "{}");
  git("add", "portfolio.json");
  for (const input of [{ GITHUB_EVENT_NAME: "pull_request" }, { CATALOG_TREE: "invalid" },
    { CATALOG_COMMIT: original }, { GITHUB_REF: "refs/heads/preview" }]) {
    const result = run(input);
    assert.notEqual(result.status, 0, JSON.stringify(input));
  }
  put("unrelated", "keep out");
  git("add", "unrelated");
  assert.notEqual(run().status, 0);
  git("restore", "--staged", "unrelated");
  assert.equal(existsSync(join(root, "dispatched")), false);
  const tree = git("write-tree");
  const pushed = run();
  assert.equal(pushed.status, 0, pushed.stderr);
  const head = git("--git-dir=remote.git", "rev-parse", "refs/heads/main");
  assert.equal(git("rev-parse", head + "^"), original);
  assert.equal(git("rev-parse", head + "^{tree}"), tree);
  git("reset", "--soft", original);
  const stale = run();
  assert.equal(stale.status, 0, stale.stderr);
  assert.match(stale.stdout, /newer main/);
  assert.equal(git("rev-parse", "HEAD"), original);
  assert.equal(readFileSync(join(root, "dispatched"), "utf8"),
    "workflow run azure-static-web-apps-red-tree-06630f303.yml --ref main -f catalog_commit=" + head + "\n");
});

test("only the validated, synchronized tree can reach either production upload", () => {
  const workflow = readFileSync(join(repo, ".github/workflows/azure-static-web-apps-red-tree-06630f303.yml"), "utf8");
  const [build, rest] = workflow.split("\n  record_catalog:\n");
  const [record, mirror] = rest.split("\n  deploy_cloudflare:\n");
  assert.match(build, /catalog-candidate\.sh[\s\S]+npm test[\s\S]+portfolio-build\.mjs compose[\s\S]+steps\.catalog\.outputs\.changed == 'false'[\s\S]+Azure\/static-web-apps-deploy/);
  assert.match(build, /"\$CATALOG_COMMIT" != "\$GITHUB_SHA" \|\| "\$changed" == true/);
  assert.match(record, /needs: build_and_deploy_job/);
  assert.match(record, /refs\/heads\/main' && github\.event_name != 'pull_request' && needs\.build_and_deploy_job\.outputs\.changed == 'true'/);
  assert.match(record, /catalog-candidate\.sh[\s\S]+CATALOG_TREE:[\s\S]+publish-catalog\.sh/);
  assert.doesNotMatch(build + mirror, /contents: write|actions: write/);
  assert.match(mirror, /needs\.build_and_deploy_job\.outputs\.changed == 'false'[\s\S]+verify-release\.mjs azure[\s\S]+verify-release\.mjs cloudflare[\s\S]+catalog-verification-/);
});
