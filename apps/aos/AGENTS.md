# AOS working contract

- This repository is the bilingual product, target-architecture and technical narrative site for the Agent Operating System. It is not the running system: do not develop an operating-system core or a Linux distribution here, and do not imply that a described capability already ships.
- Keep site truth in `src/content.mjs`, `src/pages.mjs` and `src/client.mjs`; `docs/CONTENT.md` records the provenance rules and `docs/SITE_APPLICATION_BOUNDARY.md` records where the site ends and a real application begins.
- Architecture claims must stay traceable to their stated source. A described component is not an implemented one, and the site must not carry credentials, endpoints, or operational detail that belongs to a deployed system.
- Keep Turkish and English pages structurally equivalent; a page present in one language must exist in the other with the same anchors and the same evidence. `docs/SOURCE_PROVENANCE.json` is the record for that mapping.
- Verify `npm run validate` and review `git diff --check` before handoff.
- Local work only unless the user authorizes external publication. Preserve unrelated work and processes.
