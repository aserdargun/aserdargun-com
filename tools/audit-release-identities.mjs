// Compare the catalog with the live portal manifest and each application index.
import { readApplicationRelease, readPortfolio } from "./portal-release.mjs";
import { writeFile } from "node:fs/promises";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const data = JSON.parse(readFileSync(path.join(rootDir, "data/living-system.json"), "utf8"));

let portfolio;
export async function deployedCommit(application) {
  portfolio ??= readPortfolio();
  const release = await readApplicationRelease(application.code, await portfolio);
  return {
    code: application.code, recordedSha: application.releaseSha, recordedOn: application.lastReleased,
    deployedSha: release.sha, deployedOn: null, deployWorkflow: "Azure Static Web Apps CI/CD",
    deployState: "live snapshot", deployUrl: release.url,
  };
}

async function main() {
  const rows = [];
  for (const application of data.applications) {
    try {
      rows.push(await deployedCommit(application));
    } catch (error) {
      rows.push({ code: application.code, recordedSha: application.releaseSha ?? null, recordedOn: application.lastReleased ?? null, error: String(error.message ?? error).split("\n")[0] });
    }
  }

  if (process.argv.includes("--json")) {
    const target = process.argv[process.argv.indexOf("--json") + 1];
    await writeFile(target, `${JSON.stringify(rows, null, 2)}\n`);
    console.log(`wrote ${target}`);
    return 0;
  }

  const short = (sha) => (sha ? sha.slice(0, 8) : "—");
  console.log("code  recorded        deployed         on         state           verdict");
  const drift = [];
  for (const row of rows) {
    if (row.error) {
      drift.push(row);
      console.log(`${row.code.padEnd(5)} ${short(row.recordedSha).padEnd(16)} ${"error".padEnd(16)} ${"—".padEnd(11)} ${"—".padEnd(16)} ${row.error}`);
      continue;
    }
    const inSync = row.recordedSha === row.deployedSha;
    if (!inSync) drift.push(row);
    console.log(
      `${row.code.padEnd(5)} ${short(row.recordedSha).padEnd(16)} ${short(row.deployedSha).padEnd(16)} ${String(row.deployedOn ?? "—").padEnd(11)} ${row.deployState.padEnd(16)} ${inSync ? "in sync" : "DRIFT"}`,
    );
  }
  console.log(`\n${rows.length - drift.length}/${rows.length} recorded release identities match the deployed commit.`);
  if (drift.length > 0) {
    console.log(`Drifted: ${drift.map((row) => row.code).join(", ")}`);
    return 1;
  }
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(await main());
}
