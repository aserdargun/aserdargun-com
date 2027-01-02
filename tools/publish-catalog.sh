#!/usr/bin/env bash
# Only the protected main job supplies a write token. Reproduce the exact tree
# already tested with the application artifacts in the read-only job.
set -euo pipefail
stop() { echo "$1" >&2; exit 1; }
[[ $GITHUB_REPOSITORY == aserdargun/aserdargun-com && $GITHUB_REF == refs/heads/main ]] || stop "Expected production main"
[[ $GITHUB_EVENT_NAME == push || $GITHUB_EVENT_NAME == workflow_dispatch ]] || stop "Unexpected event"
[[ $(git rev-parse HEAD) == "$GITHUB_SHA" && -z ${CATALOG_COMMIT:-} ]] || stop "Unexpected source or repeated dispatch"
[[ $(git write-tree) == "$CATALOG_TREE" && "$CATALOG_TREE" != "$(git rev-parse HEAD^{tree})" ]] || stop "Expected a changed and validated tree"
git diff --exit-code
while IFS= read -r file; do
  case "$file" in
    data/living-system.json|portfolio.json|applications/index.html|tr/applications/index.html) ;;
    *) echo "Unexpected staged file $file" >&2; exit 1 ;;
  esac
done < <(git diff --cached --name-only)
remote_git() { git -c credential.helper= -c 'credential.helper=!gh auth git-credential' "$@"; }
main_head() { remote_git ls-remote --exit-code origin refs/heads/main | cut -f1; }
current=$(main_head)
if [[ $current != "$GITHUB_SHA" ]]; then
  echo "A newer main commit has its own queued catalog check." | tee -a "$GITHUB_STEP_SUMMARY"
  exit 0
fi
git -c user.name='github-actions[bot]' -c user.email='41898282+github-actions[bot]@users.noreply.github.com' \
  commit -m "Synchronize application release records for ${GITHUB_SHA:0:12}"
sha=$(git rev-parse HEAD)
[[ $(git rev-parse HEAD^{tree}) == "$CATALOG_TREE" ]] || stop "Catalog tree changed during commit"
remote_git push origin HEAD:refs/heads/main
current=$(main_head)
if [[ $current != "$sha" ]]; then
  echo "New changes followed the catalog commit. Deployment belongs to the newer main run." | tee -a "$GITHUB_STEP_SUMMARY"
  exit 0
fi
# GITHUB_TOKEN pushes do not normally trigger push workflows. Never wait here:
# the deployment is queued behind this run in the same concurrency group.
echo "Catalog commit $sha is ready. The following run publishes it." >> "$GITHUB_STEP_SUMMARY"
gh workflow run azure-static-web-apps-red-tree-06630f303.yml --ref main -f catalog_commit="$sha" | tee -a "$GITHUB_STEP_SUMMARY"
