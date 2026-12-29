import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const workflowUrl = new URL("../../../.github/workflows/usl-standalone.yml", import.meta.url);

test("standalone checks validate the export and only the portal uploads it", async () => {
  const workflow = await readFile(workflowUrl, "utf8");
  const actionUses = [...workflow.matchAll(/^\s+(?:- )?uses: ([^\s#]+)/gm)].map((match) => match[1]);

  assert.match(workflow, /branches: \[main\]/);
  assert.match(workflow, /workflow_dispatch:/);
  assert.match(workflow, /permissions:\n {2}contents: read/);
  assert.match(workflow, /group: swa-usl-aserdargun-com-production/);
  assert.match(workflow, /cancel-in-progress: false/);
  assert.ok(actionUses.length >= 2);
  assert.ok(actionUses.every((use) => /@[0-9a-f]{40}$/.test(use)));
  assert.deepEqual(actionUses.slice(0, 2), [
    "actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1",
    "actions/setup-node@820762786026740c76f36085b0efc47a31fe5020",
  ]);
  assert.match(workflow, /npm run lint/);
  assert.match(workflow, /npm run typecheck/);
  assert.match(workflow, /npm test/);
  assert.doesNotMatch(workflow, /repo_token:/);
  assert.doesNotMatch(workflow, /static-web-apps-deploy|secrets\./);
  const portal = await readFile(new URL("azure-static-web-apps-red-tree-06630f303.yml", workflowUrl), "utf8");
  assert.match(portal, /\busl\b/);
  assert.match(portal, /node tools\/portfolio-build\.mjs compose/);
  assert.match(portal, /Azure\/static-web-apps-deploy@4d27395796ac319302594769cfe812bd207490b1/);
  assert.match(portal, /skip_app_build: true/);
  assert.match(portal, /AZURE_STATIC_WEB_APPS_API_TOKEN_RED_TREE_06630F303/);
});

test("no obsolete Azure deployment workflow remains active", async () => {
  await assert.rejects(access(new URL("../../../.github/workflows/azure-static-web-apps.yml", import.meta.url)));
});

test("the CI workflow uses the current immutable GitHub Actions runtimes", async () => {
  const workflow = await readFile(new URL("../../../.github/workflows/usl-ci.yml", import.meta.url), "utf8");
  const actionUses = [...workflow.matchAll(/^\s+(?:- )?uses: ([^\s#]+)/gm)].map((match) => match[1]);

  assert.deepEqual(actionUses.slice(0, 2), [
    "actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1",
    "actions/setup-node@820762786026740c76f36085b0efc47a31fe5020",
  ]);
});
