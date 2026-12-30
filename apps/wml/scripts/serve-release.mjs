import { previewIfMain } from '../../../tools/lab-release/server.mjs'

export { createReleaseServer, readReleaseConfig } from '../../../tools/lab-release/server.mjs'
await previewIfMain(import.meta.url)
