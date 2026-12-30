import {
  existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, writeFileSync,
} from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

export function isMain(meta) {
  if (typeof meta.main === "boolean") return meta.main;
  // Node 20 lacks import.meta.main. Resolve aliases such as /var on macOS.
  const script = process.argv[1];
  return Boolean(script && existsSync(script) && pathToFileURL(realpathSync(script)).href === meta.url);
}

export function files(directory) {
  if (!lstatSync(directory).isDirectory()) throw new Error("Expected a real directory: " + directory);
  const paths = [];
  for (const entry of readdirSync(directory, { recursive: true, withFileTypes: true })) {
    if (entry.isDirectory()) continue;
    if (!entry.isFile()) throw new Error("Non-regular file in static export: " + entry.name);
    const relative = path.relative(directory, path.join(entry.parentPath, entry.name));
    paths.push(relative.split(path.sep).join("/"));
  }
  return paths.sort();
}

export function readJson(file) {
  return JSON.parse(readFileSync(file, "utf8"));
}

export function write(file, body) {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, body);
}

// Build beside the destination on the same filesystem. A failed validation or
// budget check must leave the previous successful package available.
export function replaceDirectory(destination, populate) {
  const parent = path.dirname(destination);
  mkdirSync(parent, { recursive: true });
  const temp = mkdtempSync(path.join(parent, ".assemble-"));
  const next = path.join(temp, "next");
  const previous = path.join(temp, "previous");
  let backedUp = false;
  try {
    mkdirSync(next);
    const result = populate(next);
    try {
      renameSync(destination, previous);
      backedUp = true;
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
    try {
      renameSync(next, destination);
    } catch (error) {
      if (backedUp) {
        renameSync(previous, destination);
        backedUp = false;
      }
      throw error;
    }
    backedUp = false;
    return result;
  } finally {
    // Retain the backup for recovery if rolling back the rename itself failed.
    if (!backedUp) rmSync(temp, { recursive: true, force: true });
  }
}
