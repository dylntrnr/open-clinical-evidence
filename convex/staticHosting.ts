import { exposeDeploymentQuery, exposeUploadApi } from '@convex-dev/static-hosting'
import { components } from './_generated/api'

// Internal functions the upload command calls; none is publicly callable.
export const {
	generateUploadUrl,
	generateUploadUrls,
	recordAsset,
	recordAssets,
	gcOldAssets,
	listAssets,
} = exposeUploadApi(components.selfHosting)

// Public query the upload command uses for live-reload notifications.
export const { getCurrentDeployment } = exposeDeploymentQuery(components.selfHosting)
