import { verifyLive } from '../../../tools/lab-release/live.mjs'
import { application } from './release-contract.mjs'

const result = await verifyLive(application, process.argv.slice(2))
console.log(JSON.stringify(result, null, 2))
