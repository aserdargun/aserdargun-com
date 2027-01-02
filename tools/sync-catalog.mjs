import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { checkCatalog, reconcile, sourcePins } from "./portfolio/catalog.mjs";
import { readJson } from "./portfolio/files.mjs";

const root = process.cwd();
const file = "data/living-system.json";
const contents = readFileSync(file, "utf8");
const data = JSON.parse(contents);
const pins = sourcePins(root);
const day = process.argv[2] ?? new Date().toISOString().slice(0, 10);
if (process.argv.length > 3 || !/^\d{4}-\d\d-\d\d$/.test(day) ||
    new Date(day).toISOString().slice(0, 10) !== day) throw new Error("Expected a UTC release date");

const changed = reconcile(data.applications, pins, day);
if (changed.length) {
  const serialize = value => JSON.stringify(value, null, 2) + "\n";
  if (serialize(JSON.parse(contents)) !== contents) throw new Error("Unexpected catalog formatting");
  writeFileSync(file, serialize(data));
  console.log("Updated release records for " + changed.join(", "));
}
for (const script of ["tools/portfolio-registry.mjs", "tools/render-living-system.mjs"]) {
  execFileSync(process.execPath, [script], { stdio: "inherit" });
}
checkCatalog(readJson("portfolio.json").applications, pins);
console.log(pins.size + " catalog revisions match the source checkout");
