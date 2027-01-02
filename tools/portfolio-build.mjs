// Each project builds in isolation. Only its public export may enter a shard.
import { execFileSync } from "node:child_process";
import { cpSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { sourceRevision } from "./portfolio/catalog.mjs";
import { compose } from "./portfolio/compose.mjs";
import { buildPlan, selectCodes } from "./portfolio/config.mjs";
import { isMain, replaceDirectory, write } from "./portfolio/files.mjs";
import { relocate } from "./portfolio/relocate.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
const revision = code => sourceRevision(root, code);

function build(appDirectory, plan, sha) {
  const env = {
    ...process.env, CI: "true", NEXT_TELEMETRY_DISABLED: "1", NEXT_PUBLIC_COMMIT_SHA: sha, ...plan.env,
  };
  const run = (cmd, ...args) => execFileSync(cmd, args, { cwd: appDirectory, env, stdio: "inherit" });
  run("npm", "ci", "--no-audit", "--no-fund", ...plan.installArgs);
  if (plan.testBeforeBuild) run("npm", "test");
  if (plan.script) return run("npm", "run", plan.script);

  // POL is authored as static files and has no bundler.
  // npm test above matches every card against the recorded compiler runs.
  // Re-run the base tools here. pol-standalone also provisions the other SDKs.
  run("node", "tools/verify.mjs", "--languages", "c,cpp,python,js,bash,sql", "--no-write");
  const target = path.join(appDirectory, plan.output);
  rmSync(target, { recursive: true, force: true });
  for (const file of [
    "index.html", "app.js", "favicon.svg", "icon.png", "apple-icon.png", "assets", "data",
    "programming-languages.md", "programming-languages.tr.md",
    "cs-coverage-assessment.md", "cs-coverage-assessment.tr.md", "staticwebapp.config.json",
  ]) {
    cpSync(path.join(appDirectory, file), path.join(target, file), { recursive: true });
  }
}

export function stage(code, rebuild = false) {
  const plan = buildPlan(code);
  const sha = revision(code);
  const appDirectory = path.join(root, "apps", code);
  if (rebuild) build(appDirectory, plan, sha);

  const staging = path.join(root, ".portfolio-build");
  const source = path.join(appDirectory, plan.output);
  const { marker, settings } = replaceDirectory(path.join(staging, "apps", code), destination =>
    relocate({ code, source, destination, appDirectory, revision: sha }));
  write(path.join(staging, "settings", code + ".json"), JSON.stringify(settings));
  return marker;
}

async function main([action, ...args]) {
  if (action === "compose") {
    if (args.length) throw new Error("compose always includes every published application");
    console.log(await compose({ root, revision, commit: git("rev-parse", "HEAD"), runId: process.env.GITHUB_RUN_ID }));
    return;
  }
  if (!["build", "stage"].includes(action)) throw new Error("Expected build, stage, or compose");
  for (const code of selectCodes(args)) {
    const marker = stage(code, action === "build");
    console.log(code, marker.files, marker.bytes);
  }
}

if (isMain(import.meta)) {
  await main(process.argv.slice(2));
}
