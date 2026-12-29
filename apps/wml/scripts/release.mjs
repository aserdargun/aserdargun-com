import { runRelease } from '../../../tools/lab-release/local.mjs'
import { application } from './release-contract.mjs'

await runRelease(application, process.argv[2])
