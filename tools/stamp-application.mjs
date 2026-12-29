// Run inside the application after its own release checks, before upload.
import { execFileSync } from "node:child_process";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { accessSync, writeFileSync } from "node:fs";

const code = basename(process.cwd());
const apps = fileURLToPath(new URL("../apps", import.meta.url));
const directory = process.argv[2];
const { GITHUB_SHA: sha, GITHUB_RUN_ID: runId, GITHUB_REPOSITORY: repository } = process.env;
if (!/^[a-z]{3}$/.test(code) || dirname(process.cwd()) !== apps ||
    !["out", "dist", "azure-artifact"].includes(directory) ||
    repository !== "aserdargun/aserdargun-com" || !/^\d+$/.test(runId ?? "") ||
    !/^[a-f0-9]{40}$/.test(sha ?? "") ||
    sha !== execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim()) {
  throw new Error("Unexpected application, checkout or deployment identity");
}
accessSync(join(directory, "index.html"));
writeFileSync(resolve(directory, "portfolio-deployment.json"),
  JSON.stringify({ code, repository, sha, runId }) + "\n", { flag: "wx" });
