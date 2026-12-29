// Publish a byte-verified copy of the current Azure build without moving DNS.
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import assert from "node:assert/strict";
const root = fileURLToPath(new URL("../",import.meta.url));
const work = mkdtempSync(join(tmpdir(),"portfolio-worker-"));
const releaseDir = join(work,"source");
const gh = (...args) => execFileSync("gh",args,{cwd:root,encoding:"utf8"});
const git = (...args) => execFileSync("git",args,{cwd:root,encoding:"utf8"});
const run = (cli,args,cwd,env=process.env)=>execFileSync(cli,args,{cwd,env,stdio:"inherit"});
const url = "https://aserdargun.com/portfolio-release.json";
const read = async address => {
  const r = await fetch(address,{redirect:"error",cache:"no-store",signal:AbortSignal.timeout(30000)});
  if (!r.ok) throw Error(address + " returned " + r.status);
  return r.json();
};
let linked = false;
try {
  const deployed = await read(url);
  assert.equal(deployed.repository,"aserdargun/aserdargun-com");
  assert.match(deployed.commit,/^[0-9a-f]{40}$/);
  assert.match(deployed.runId,/^[0-9]+$/);
  const result = JSON.parse(gh("api","repos/aserdargun/aserdargun-com/actions/runs/"+deployed.runId));
  assert.equal(result.head_sha,deployed.commit);
  assert.equal(result.head_branch,"main");
  assert.equal(result.conclusion,"success");
  assert.equal(result.path,".github/workflows/azure-static-web-apps-red-tree-06630f303.yml");
  git("worktree","add","--detach",releaseDir,deployed.commit);
  linked=true;
  const dest=join(work,"artifacts");
  gh("run","download",deployed.runId,"--repo",deployed.repository,"--pattern","portfolio-*","--dir",dest);
  for (const dir of readdirSync(dest)) {
    assert.match(dir,/^portfolio-\d+$/);
    cpSync(join(dest,dir),join(releaseDir,".portfolio-build"),{recursive:true});
  }
  run("node",["tools/public-files.mjs"],releaseDir);
  run("node",["tools/portfolio-build.mjs","compose"],releaseDir,{...process.env,GITHUB_RUN_ID:deployed.runId});
  assert.deepEqual(JSON.parse(readFileSync(join(releaseDir,".site-dist/portfolio-release.json"))),deployed);
  cpSync(join(root,"cloudflare"),join(releaseDir,"cloudflare"),{recursive:true,filter:file=>!file.includes("/.wrangler")});
  // The deployed checkout can predate the current mirror adapter. Bring its
  // shared helpers along only after reproducing the original release.
  cpSync(join(root,"tools/portfolio"),join(releaseDir,"tools/portfolio"),{recursive:true});
  run("node",["cloudflare/prepare.mjs"],releaseDir);
  assert.deepEqual(await read(url),deployed);
  const args=["deploy","-c","cloudflare/wrangler.jsonc","--keep-vars"];
  if(process.argv.includes("--dry-run")) args.push("--dry-run");
  run(process.env.WRANGLER_BIN || "wrangler",args,releaseDir);
} finally {
  if(linked)git("worktree","remove","--force",releaseDir);
  rmSync(work,{recursive:true,force:true});
}
