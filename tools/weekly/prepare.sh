#!/usr/bin/env bash
# All changes remain on the ephemeral runner until all gates pass.
set -euo pipefail
git config user.name 'github-actions[bot]'
git config user.email '41898282+github-actions[bot]@users.noreply.github.com'
export CI=true PYTHONDONTWRITEBYTECODE=1
npm ci --no-audit --no-fund
for app in cld lcl aia; do
  if [[ $app != cld ]]; then
    (cd apps/"$app"; npm ci --no-fund --no-audit)
  fi
done
python -m unittest discover -s tools/weekly -p 'test_*.py'
python tools/weekly/inventory.py
node tools/weekly/wfm.mjs
python tools/weekly/portfolio.py
python tools/weekly/report.py
git diff --check
# The CLD app checks real UTC freshness as well as its frozen research date.
if python -c 'import json,os,sys; sys.exit(not json.load(open(os.environ["WEEKLY_REPORT"]+"/cld.json"))["complete"])'; then
  (cd apps/cld; npm run validate:codex)
else
  git diff --exit-code -- apps/cld
  echo "::warning::CLD evidence incomplete. Retaining the previous price book, see cld.json"
fi
if ! git diff --quiet -- apps/lcl; then
  (cd apps/lcl; npx playwright install chromium; npm run validate)
fi
if ! git diff --quiet -- apps/aia; then
  (cd apps/aia; npx playwright install --with-deps chromium webkit; npm run validate:codex)
fi
python tools/weekly/check_output.py
apps=()
for code in cld lcl aia; do
  if ! git diff --quiet -- apps/"$code"; then
    git add -u -- apps/"$code"
    git diff --cached --check
    git commit -m "Refresh $code from verified primary sources"
    apps+=("$code")
  fi
done
python tools/weekly/catalog.py "${apps[@]}"
# Keep the candidate commit identical to the subsequent portal dispatch.
node tools/sync-catalog.mjs
npm run generate:site
npm run check:generated
npm run verify:pins
npm test
npm run test:server
git add -- weekly-data.json data/weekly-documents.json data/living-system.json portfolio.json index.html tr/index.html applications/index.html tr/applications/index.html sitemap.xml
git diff --cached --check
git diff --exit-code
if ! git diff --cached --quiet; then
  git commit -m 'Publish weekly observations and pin verified application revisions'
fi
git diff --stat "$GITHUB_SHA" HEAD > "$WEEKLY_REPORT/files.txt"
printf '%s\n' "${apps[@]}" > "$WEEKLY_REPORT/apps.txt"
git rev-parse HEAD > "$WEEKLY_REPORT/candidate.txt"
