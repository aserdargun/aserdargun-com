# DCL production deployment

- Public repository: https://github.com/aserdargun/aserdargun-com/tree/main/apps/dcl
- Canonical public address: https://dcl.aserdargun.com/
- Azure generated host: https://happy-rock-053a30403.6.azurestaticapps.net/
- Branch: `main`
- Azure subscription: `aserdargun subscription 3`
- Region / tier: West Europe / Free
- Resource group: `rg-dcl-aserdargun-com`
- Static Web App: `swa-dcl-aserdargun-com`
- Authoritative workflow: `.github/workflows/deploy-swa-dcl-aserdargun-com.yml`
- Actions secret: `AZURE_STATIC_WEB_APPS_API_TOKEN_SWA_DCL_ASERDARGUN_COM`

Production validates locked dependencies, TypeScript, domain tests, Vite build and artifact hashes before uploading prebuilt `dist`. Official actions are pinned to verified immutable commits. Production jobs serialize and never cancel an in-flight upload. The separate CI workflow runs for pull requests or explicit dispatch; it does not deploy.

`/release.json` exposes the intended Git commit, build timestamp and SHA-256 hashes for the publicly served HTML, JavaScript, CSS and favicon. The separate `deploymentConfigSha256` field verifies the Azure configuration before upload; Azure consumes that file instead of serving it publicly. Verify that its commit equals the successful deployment run's SHA and the remote `main` commit. The generated host, Azure Ready state and source branch, representative assets, security headers, and desktop/mobile interactions must all agree before declaring a release complete.

The resource was provisioned without Azure source integration to avoid a competing generated workflow. The canonical custom domain is `dcl.aserdargun.com`; normal HTTPS returned 200 during the 2026-09-21 content review. This availability check is not evidence that the current local changes have been deployed. Recheck domain/TLS, Azure state and release hashes for every publication.

Historical local CORE QA lives in `qa.md`; it records the pre-publication stage and should not be mistaken for current deployment status. All application prices/capacities remain educational assumptions after publication.
