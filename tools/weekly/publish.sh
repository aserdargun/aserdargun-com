#!/usr/bin/env bash
# Only this step needs write access. gh uses the built-in, short-lived token.
set -euo pipefail
sha=$(git rev-parse HEAD)
repo="$GITHUB_REPOSITORY"
[[ $GITHUB_REF == refs/heads/main && "$sha" == "$(cat "$WEEKLY_REPORT/candidate.txt")" ]]
git merge-base --is-ancestor "$GITHUB_SHA" "$sha"
[[ $(gh api "repos/$repo/commits/main" --jq .sha) == "$GITHUB_SHA" ]] || { echo "::error::main changed. Rerun from the new main commit."; exit 1; }
if [[ "$sha" != "$GITHUB_SHA" ]]; then
  git -c credential.helper= -c 'credential.helper=!gh auth git-credential' push origin HEAD:refs/heads/main
elif curl --fail --silent --max-time 30 https://aserdargun.com/portfolio-release.json | jq -e --arg sha "$sha" '.commit == $sha' >/dev/null; then
  echo "No changes. The current commit is already live."
  exit 0
fi
# Push events caused by GITHUB_TOKEN do not start deployment workflows.
# Dispatch each validation once and bind it to this exact commit and run ID.
dispatch() {
  local name="$1" output id
  [[ $(gh api "repos/$repo/commits/main" --jq .sha) == "$sha" ]] || return 1
  output=$(gh workflow run "$name" --ref main)
  id=$(echo "$output" | sed -nE 's,.*/actions/runs/([0-9]+).*,\1,p' | head -1)
  for _ in {1..12}; do
    if [[ "$id" =~ ^[0-9]+$ ]]; then break; fi
    sleep 5
    id=$(gh run list --workflow "$name" --branch main --event workflow_dispatch --commit "$sha" --json databaseId --jq '.[0].databaseId // empty')
  done
  [[ "$id" =~ ^[0-9]+$ ]]
  echo "$id" >> "$WEEKLY_REPORT/runs.txt"
  echo "[$name]($GITHUB_SERVER_URL/$repo/actions/runs/$id)" >> "$GITHUB_STEP_SUMMARY"
  echo "Dispatched $name as $id"
}
while read -r app; do
  case "$app" in
    cld|lcl|aia) dispatch "$app-standalone.yml" ;;
    '') ;;
    *) exit 1 ;;
  esac
done < "$WEEKLY_REPORT/apps.txt"
wait_for_runs() {
  local id run result
  while read -r id; do
    if [[ -f "$WEEKLY_WORK/success-$id" ]]; then continue; fi
    for _ in {1..120}; do
      run=$(gh api "repos/$repo/actions/runs/$id")
      [[ $(jq -r .head_sha <<< "$run") == "$sha" ]]
      if [[ $(jq -r .status <<< "$run") == completed ]]; then
        result=$(jq -r .conclusion <<< "$run")
        echo "Run $id $result"
        [[ "$result" == success ]]
        touch "$WEEKLY_WORK/success-$id"
        break
      fi
      sleep 15
    done
    [[ -f "$WEEKLY_WORK/success-$id" ]]
  done < "$WEEKLY_REPORT/runs.txt"
}
if [[ -f "$WEEKLY_REPORT/runs.txt" ]]; then wait_for_runs; fi
dispatch azure-static-web-apps-red-tree-06630f303.yml
wait_for_runs
