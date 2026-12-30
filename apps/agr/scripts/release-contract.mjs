import { validateReleaseManifest as validate } from '../../../tools/lab-release/manifest.mjs'

export const application = 'AGR'
export const validateReleaseManifest = manifest => validate(application, manifest)
