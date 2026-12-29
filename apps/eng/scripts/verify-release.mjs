import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { verifyArtifact, verifyReleaseIdentity } from './artifact-contract.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const candidate = process.argv[2] === '--candidate';
const registryFile = (!candidate && process.argv[2]) || path.resolve(root, '../../data/living-system.json');
try {
  const manifest = await verifyArtifact(root, path.join(root, 'dist'));
  const expectedSha = process.env.GITHUB_SHA || execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
  const registry = JSON.parse(await readFile(registryFile, 'utf8'));
  if (candidate) {
    // A commit cannot embed its own SHA. Verify the checkout and registered
    // project before upload. Record the new SHA only after the live check.
    const head = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
    const project = registry.applications.find(app => app.code === 'eng');
    if (project?.repository !== 'https://github.com/aserdargun/aserdargun-com/tree/main/apps/eng'
        || head !== expectedSha || manifest.workingTreeDirty || manifest.releaseSha !== head) {
      throw new Error('ENG candidate must match the registered app and clean checkout');
    }
  } else {
    verifyReleaseIdentity(manifest, registry, expectedSha);
  }
  console.log(`Release identity and artifact verified: ${expectedSha}`);
} catch (error) {
  console.error(`Release rejected: ${error.message}`);
  process.exitCode = 1;
}
