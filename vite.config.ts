import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Blitz serves the app under /ext-<slug>/ and names that base twice: `--base` on
// the dev command (Vite's CLI flags win over this file) and BUILD_BASE_PATH in
// the environment, the variable core's apps read through getBasePath. Run alone,
// the app serves at / on port 8081, the URL manifest.json carries.
//
// BUILD_BASE_PATH=./ builds with relative asset URLs instead. The GitHub Pages
// build uses it (`bun run build:pages`): the same files then work whether Pages
// serves the repository at a path (owner.github.io/repository/) or on a domain of its own.
const requested = (process.env.BUILD_BASE_PATH ?? '').trim()
const buildBasePath = requested.replace(/^\/+|\/+$/g, '')
const base = requested === './' ? './' : buildBasePath ? `/${buildBasePath}/` : '/'

export default defineConfig({
	base,
	plugins: [react()],
	server: { port: 8081, strictPort: true },
	preview: { port: 8081, strictPort: true },
	build: {
		outDir: 'dist',
		sourcemap: true,
		// One HTML entry per surface the manifest declares, plus the plain page at /.
		rollupOptions: {
			input: {
				index: resolve(import.meta.dirname, 'index.html'),
				page: resolve(import.meta.dirname, 'page/index.html'),
				call: resolve(import.meta.dirname, 'call/index.html'),
			},
		},
	},
})
