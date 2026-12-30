// Compare the catalog with the live portal manifest and each application index.
import { hasDistinctEcbSource } from "./cld-evidence.mjs";
import { readApplicationRelease, readPortfolio } from "./portal-release.mjs";
import { readFile, writeFile } from "node:fs/promises";
import { access } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const STALE_AFTER_DAYS = Number.parseInt(process.env.STALE_AFTER_DAYS ?? "30", 10);

function todayUtc() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

function daysBetween(earlier, later) {
  return Math.floor((later - earlier) / 86400000);
}

function ageInDays(dateOnly) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateOnly ?? "");
  if (!match) return null;
  const [, year, month, day] = match.map(Number);
  return daysBetween(new Date(Date.UTC(year, month - 1, day)), todayUtc());
}

async function fetchPage(address) {
  const response = await fetch(address, {
    redirect: "follow",
    headers: { "user-agent": "aserdargun-com-catalog-verifier" },
    signal: AbortSignal.timeout(20000),
  });
  const html = await response.text();
  return { status: response.status, finalUrl: response.url, html };
}

function pageIdentity({ application, html }) {
  const code = application.code.toUpperCase();
  const titleToken = application.title.en.split("—").pop().trim();
  const words = titleToken.split(/\s+/).filter((word) => word.length > 3 && !/^[A-Z]{2,}$/.test(word));
  const haystack = html.toLowerCase();
  const codeFound = haystack.includes(code.toLowerCase());
  const wordsFound = words.filter((word) => haystack.includes(word.toLowerCase().replace(/[^a-z0-9]/g, "")));
  return {
    codeFound,
    matchedWordCount: wordsFound.length,
    requiredWordCount: words.length,
    // A page that still carries the application code, or at least half of the
    // distinctive title words, is treated as the same published identity.
    identityHolds: codeFound || (words.length > 0 && wordsFound.length >= Math.ceil(words.length / 2)),
  };
}

const evidenceFiles = {
  swi: { sources: "content/sources.json", claims: "content/claims.json" },
  ctx: { sources: "content/sources.json", claims: "content/claims.json" },
  hns: { sources: "content/sources.json", claims: "content/claims.json" },
  sec: { sources: "content/sources.json", claims: "content/claims.json" },
  cld: { sources: "src/data/sources.json", reference: "src/data/reference-rate.json" },
  aos: { sources: "docs/SOURCE_PROVENANCE.json", sourcesKey: "documents" },
};

async function readJsonIfPresent(file) {
  try {
    await access(file);
  } catch {
    return null;
  }
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch {
    return null;
  }
}

async function siblingWorkspace() {
  const workspace = process.env.ASERDARGUN_WORKSPACE ?? path.resolve(rootDir, "..");
  try {
    await access(workspace);
  } catch {
    return null;
  }
  return workspace;
}

async function checkEvidenceCounts(application, workspace) {
  const spec = evidenceFiles[application.code];
  if (!spec || !workspace) {
    return { state: "not-checked", detail: "" };
  }
  const repo = application.repository.includes("/tree/main/apps/")
    ? path.join(rootDir, "apps", application.code)
    : path.join(workspace, `${application.code}-aserdargun-com`);
  const sources = await readJsonIfPresent(path.join(repo, spec.sources));
  if (!sources && spec.reference) {
    return { state: "counts-drifted", detail: "missing or invalid price archive in " + spec.sources };
  }
  if (!sources) {
    return { state: "not-checked", detail: "evidence file not available locally" };
  }

  const entries = Array.isArray(sources) ? sources : sources[spec.sourcesKey];
  let actualSources = entries?.length ?? null;
  if (spec.reference) {
    const reference = await readJsonIfPresent(path.join(repo, spec.reference));
    if (!hasDistinctEcbSource(entries, reference)) {
      return { state: "counts-drifted", detail: "missing, invalid or duplicate ECB source in " + spec.reference };
    }
    actualSources += 1;
  }
  const claimsDoc = spec.claims ? await readJsonIfPresent(path.join(repo, spec.claims)) : null;
  const actualClaims = Array.isArray(claimsDoc) ? claimsDoc.length : null;

  const problems = [];
  if (actualSources !== null && application.sourceCount !== undefined && application.sourceCount !== null && actualSources !== application.sourceCount) {
    problems.push(`sources ${application.sourceCount} recorded, ${actualSources} in ${[spec.sources, spec.reference].filter(Boolean).join(" + ")}`);
  }
  if (actualClaims !== null && application.claimCount !== undefined && application.claimCount !== null && actualClaims !== application.claimCount) {
    problems.push(`claims ${application.claimCount} recorded, ${actualClaims} in ${spec.claims}`);
  }
  if (problems.length === 0) {
    return { state: "counts-match", detail: `${actualSources ?? "?"} sources · ${actualClaims ?? "?"} claims`, actualSources, actualClaims };
  }
  return { state: "counts-drifted", detail: problems.join(" · "), actualSources, actualClaims };
}

let portfolio;
async function checkRepository(application) {
  try {
    portfolio ??= readPortfolio();
    const { sha, url } = await readApplicationRelease(application.code, await portfolio);
    return { state: application.releaseSha === sha ? "release-matches" : "release-drifted",
      deployedSha: sha, detail: url + " · " + sha.slice(0, 8) };
  } catch (error) {
    return { state: "release-unconfirmed", detail: error.message };
  }
}

async function main() {
  const args = process.argv.slice(2);
  const offline = args.includes("--offline");
  const jsonIndex = args.indexOf("--json");
  const jsonPath = jsonIndex >= 0 ? args[jsonIndex + 1] : null;
  if (args.some((argument, index) => argument.startsWith("--") && !["--offline", "--json"].includes(argument) && index !== jsonIndex + 1)) {
    throw new Error("Usage: node tools/verify-applications.mjs [--offline] [--json report.json]");
  }

  const data = JSON.parse(await readFile(path.join(rootDir, "data", "living-system.json"), "utf8"));
  const workspace = await siblingWorkspace();
  const report = [];
  let failures = 0;

  for (const application of data.applications) {
    const age = ageInDays(application.lastVerified);
    const entry = {
      code: application.code,
      address: application.address,
      lastVerified: application.lastVerified ?? null,
      verificationAgeDays: age,
      stale: age === null ? true : age > STALE_AFTER_DAYS,
      publication: offline ? "not-checked" : "pending",
      repository: offline ? "not-checked" : "pending",
      evidence: "pending",
      deployedSha: null,
      releasedOn: null,
      detail: "",
    };
    if (age === null) {
      entry.detail = "no verification date recorded";
      failures += 1;
    } else if (entry.stale) {
      entry.detail = `verification is ${age} days old (window ${STALE_AFTER_DAYS})`;
      failures += 1;
    }

    if (!offline) {
      try {
        const { status, finalUrl, html } = await fetchPage(application.address);
        if (status !== 200) {
          entry.publication = `http-${status}`;
          entry.detail = `${entry.detail} ${entry.detail ? "·" : ""} address answered ${status}`;
          failures += 1;
        } else {
          const identity = pageIdentity({ application, html });
          entry.publication = identity.identityHolds ? "identity-confirmed" : "identity-unconfirmed";
          if (!identity.identityHolds) {
            entry.detail = `${entry.detail} ${entry.detail ? "·" : ""} published page no longer shows ${application.code.toUpperCase()}`;
            failures += 1;
          }
          if (finalUrl.replace(/\/$/, "") !== application.address.replace(/\/$/, "")) {
            entry.detail = `${entry.detail} ${entry.detail ? "·" : ""} served from ${finalUrl}`;
          }
        }
      } catch (error) {
        entry.publication = "unreachable";
        entry.detail = `${entry.detail} ${entry.detail ? "·" : ""} ${String(error.message).slice(0, 120)}`;
        failures += 1;
      }

      const repository = await checkRepository(application);
      entry.repository = repository.state;
      entry.deployedSha = repository.deployedSha ?? null;
      entry.releasedOn = repository.releasedOn ?? null;
      if (repository.detail) entry.detail = `${entry.detail} ${entry.detail ? "·" : ""} ${repository.detail}`;
      if (["release-drifted", "release-unconfirmed", "release-unrecorded"].includes(repository.state)) failures += 1;
    }

    const evidence = await checkEvidenceCounts(application, workspace);
    entry.evidence = evidence.state;
    if (evidence.state === "counts-drifted") {
      entry.detail = `${entry.detail} ${entry.detail ? "·" : ""} evidence ${evidence.detail}`;
      failures += 1;
    }

    report.push(entry);
    const padded = `${application.code} `.padEnd(6, " ");
    console.log([
      padded,
      `verified ${application.lastVerified ?? "—"} (${age ?? "?"}d)`,
      offline ? "" : `publication=${entry.publication}`,
      offline ? "" : `release=${entry.repository}`,
      `evidence=${entry.evidence}`,
      entry.detail,
    ].filter(Boolean).join("  "));
  }

  if (jsonPath) await writeFile(path.resolve(rootDir, jsonPath), `${JSON.stringify(report, null, 2)}\n`);

  const stale = report.filter((entry) => entry.stale).map((entry) => entry.code);
  console.log(`\napplications=${report.length} stale=${stale.length} failures=${failures} window=${STALE_AFTER_DAYS}d`);
  if (stale.length > 0) console.log(`needs refresh: ${stale.join(", ")}`);
  if (failures > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
