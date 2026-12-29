import { validateReleaseManifest as validate } from '../../../tools/lab-release/manifest.mjs'

export const application = 'WML'
export const validateReleaseManifest = manifest => validate(application, manifest)
