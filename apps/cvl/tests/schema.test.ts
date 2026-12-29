import { describe, expect, test } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildScene } from "../src/engine/scene";
import { LAYERS, runLayer } from "../src/engine/pipeline";
import type { ExperimentRun } from "../src/engine/types";

/**
 * The published run schema is the contract this laboratory hands to a reader
 * who wants to check a measurement, and it is served from
 * `https://cvl.aserdargun.com/schemas/experiment-run.schema.json`. Nothing
 * checked it: the schema file was never opened by a test or a script, so its
 * vocabulary and its shape could drift away from the runs the engine actually
 * produces without any gate noticing.
 *
 * These tests read the published file itself. Every expectation is taken from
 * that file rather than restated here, so a schema that changes and an engine
 * that does not now fail on the same gate.
 */

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const schema = JSON.parse(
  readFileSync(path.join(root, "schemas/experiment-run.schema.json"), "utf8"),
) as Record<string, unknown>;

const SEED = 20261006;

/* The keywords this schema actually uses, and nothing more. */
type Schema = Record<string, unknown>;

/**
 * Every keyword this gate understands.
 *
 * A keyword outside this list is reported rather than ignored: a constraint the
 * validator does not read is a constraint nothing checks, and a schema that
 * grows one would otherwise be published as if it were enforced.
 */
const KNOWN_KEYWORDS = new Set([
  "$schema",
  "$id",
  "$defs",
  "$ref",
  "title",
  "description",
  "type",
  "const",
  "enum",
  "minimum",
  "minLength",
  "minProperties",
  "required",
  "properties",
  "additionalProperties",
]);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const property = (schema: Schema, name: string): unknown => schema[name];

const matchesType = (type: string, value: unknown): boolean => {
  switch (type) {
    case "object":
      return isRecord(value);
    case "array":
      return Array.isArray(value);
    case "string":
      return typeof value === "string";
    case "integer":
      return typeof value === "number" && Number.isInteger(value);
    case "number":
      return typeof value === "number";
    case "boolean":
      return typeof value === "boolean";
    case "null":
      return value === null;
    default:
      throw new Error(`the validator does not know the type "${type}"`);
  }
};

function validate(
  schema: Schema,
  value: unknown,
  at: string,
  errors: string[],
  root: Schema = schema,
): void {
  for (const keyword of Object.keys(schema)) {
    if (!KNOWN_KEYWORDS.has(keyword)) {
      errors.push(`${at}: the schema uses "${keyword}", which this gate does not read`);
    }
  }

  const reference = property(schema, "$ref");
  if (typeof reference === "string") {
    const target = reference
      .replace(/^#\//, "")
      .split("/")
      .reduce<unknown>((node, key) => (isRecord(node) ? node[key] : undefined), root);
    if (!isRecord(target)) {
      errors.push(`${at}: cannot resolve ${reference}`);
      return;
    }
    validate(target, value, at, errors, root);
    return;
  }

  const type = property(schema, "type");
  if (type !== undefined) {
    const types = Array.isArray(type) ? type : [type];
    if (!types.every((name) => typeof name === "string")) {
      errors.push(`${at}: the schema names a type that is not a string`);
      return;
    }
    if (!types.some((name) => matchesType(name as string, value))) {
      errors.push(
        `${at}: expected ${types.join(" or ")}, got ${value === null ? "null" : typeof value}`,
      );
      return;
    }
  }

  if ("const" in schema && value !== property(schema, "const")) {
    errors.push(`${at}: expected ${JSON.stringify(property(schema, "const"))}`);
  }

  const allowed = property(schema, "enum");
  if (Array.isArray(allowed) && !allowed.includes(value)) {
    errors.push(`${at}: ${JSON.stringify(value)} is not one of ${JSON.stringify(allowed)}`);
  }

  const minimum = property(schema, "minimum");
  if (typeof value === "number" && typeof minimum === "number" && value < minimum) {
    errors.push(`${at}: ${value} is below the minimum ${minimum}`);
  }

  const minLength = property(schema, "minLength");
  if (typeof value === "string" && typeof minLength === "number" && value.length < minLength) {
    errors.push(`${at}: is shorter than ${minLength}`);
  }

  if (isRecord(value)) {
    const required = property(schema, "required");
    if (Array.isArray(required)) {
      for (const key of required) {
        if (typeof key === "string" && !(key in value)) errors.push(`${at}: is missing ${key}`);
      }
    }

    const minProperties = property(schema, "minProperties");
    if (typeof minProperties === "number" && Object.keys(value).length < minProperties) {
      errors.push(`${at}: has fewer than ${minProperties} properties`);
    }

    const rawProperties = property(schema, "properties");
    const properties: Record<string, unknown> = isRecord(rawProperties) ? rawProperties : {};
    for (const [key, sub] of Object.entries(properties)) {
      if (key in value && isRecord(sub)) validate(sub, value[key], `${at}.${key}`, errors, root);
    }

    const additional = property(schema, "additionalProperties");
    if (additional === false) {
      for (const key of Object.keys(value)) {
        if (!(key in properties)) errors.push(`${at}: carries ${key}, which the schema does not allow`);
      }
    } else if (isRecord(additional)) {
      for (const key of Object.keys(value)) {
        if (!(key in properties)) validate(additional, value[key], `${at}.${key}`, errors, root);
      }
    }
  }
}

/**
 * The document form the schema describes.
 *
 * The schema calls a mask "binary row-major labelling of width*height entries,
 * stored as a typed array in the running application" and asks the document for
 * a `length`. A typed array serialises as an object of numbered keys with no
 * `length` at all, so a document written straight from a run would not satisfy
 * the published schema. The published shape is the projection: the mask's own
 * length.
 */
const document = (run: ExperimentRun): unknown => ({
  ...run,
  truth: { ...run.truth, mask: { length: run.truth.mask.length } },
  measured: { ...run.measured, mask: { length: run.measured.mask.length } },
});

describe("the published run schema", () => {
  test("names the same layers this laboratory measures", () => {
    // The schema's enum is a third copy of the layer vocabulary, next to the
    // type in engine/types.ts and the list in engine/pipeline.ts. A layer added
    // to one and not the others would publish a schema that rejects this
    // laboratory's own runs.
    const rawProperties = property(schema, "properties");
    const properties = isRecord(rawProperties) ? rawProperties : ({} as Record<string, unknown>);
    expect((properties.experimentId as Record<string, unknown>).enum).toEqual(LAYERS);
    expect((properties.engineId as Record<string, unknown>).enum).toEqual(["cpu", "webgpu"]);
    expect((properties.schemaVersion as Record<string, unknown>).const).toBe("1.0");
    // The address the schema declares is the address it is served from. A
    // schema that named another one would send a reader who followed its own
    // identity to a page that does not exist.
    expect(schema.$id).toBe("https://cvl.aserdargun.com/schemas/experiment-run.schema.json");
  });

  test("a run from every layer satisfies the schema that is published", () => {
    const scene = buildScene({ seed: SEED });
    for (const layer of LAYERS) {
      const errors: string[] = [];
      validate(schema, document(runLayer(layer, scene)), `run(${layer})`, errors, schema);
      expect(errors, `run(${layer}) does not satisfy the published schema`).toEqual([]);
    }
  });

  test("the mask a run carries is the one the schema describes", () => {
    // The schema asks a mask for a length; the running application keeps a
    // typed array of that many entries. The projection is only honest while
    // the two agree, so the length is measured rather than assumed.
    const scene = buildScene({ seed: SEED });
    const run = runLayer("edges", scene);
    expect(run.truth.mask).toBeInstanceOf(Uint8Array);
    expect(run.truth.mask.length).toBe(scene.size.width * scene.size.height);
    const errors: string[] = [];
    validate(schema, document(run), "run(edges)", errors, schema);
    expect(errors).toEqual([]);
  });
});
