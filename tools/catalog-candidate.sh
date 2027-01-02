#!/usr/bin/env bash
# Return the tree ID for precisely the four catalog files on a clean checkout.
set -euo pipefail
git diff --exit-code HEAD >&2
node tools/sync-catalog.mjs "$1" >&2
git add -- data/living-system.json portfolio.json applications/index.html tr/applications/index.html
git diff --cached --check >&2
git diff --exit-code >&2
git write-tree
