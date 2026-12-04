import { registerStaticRoutes } from '@convex-dev/static-hosting'
import { httpRouter } from 'convex/server'
import manifest from '../manifest.json'
import { components } from './_generated/api'
import { httpAction } from './_generated/server'

const http = httpRouter()

// The sideload flow fetches the manifest from another origin, and the
// static-hosting component sends no CORS headers, so the manifest has a route
// of its own: an exact path wins over the static catch-all below. It is bundled
// when functions are pushed, which both deploy scripts do, so it stays in step.
const manifestJson = JSON.stringify(manifest)

http.route({
	path: '/manifest.json',
	method: 'GET',
	handler: httpAction(
		async () =>
			new Response(manifestJson, {
				headers: {
					'Content-Type': 'application/json',
					'Access-Control-Allow-Origin': '*',
					'Cache-Control': 'no-cache',
				},
			}),
	),
})

// The build, at the root: /page/index.html and /call/index.html are the applets,
// /listing/* the catalogue images. A path with no file extension falls back to
// index.html, the page that says what this is.
registerStaticRoutes(http, components.selfHosting)

export default http
