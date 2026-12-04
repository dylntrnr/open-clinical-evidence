/**
 * Publishes the app to this repository's GitHub Pages site.
 *
 *   bun run deploy
 *
 * It builds with relative asset URLs (`build:pages`), then pushes the contents
 * of dist/ as the single commit of the `gh-pages` branch, which GitHub serves at
 * https://<owner>.github.io/<repository>/. Each deploy replaces the branch: the
 * source's history is on `main`, the site is only its latest build.
 *
 * Production's doxy.me loads the app from that site, so running this is a
 * release: it is live for every clinic that has the app as soon as Pages
 * finishes, usually within a minute.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const dist = resolve(root, 'dist')

function run(cmd: string, args: string[], cwd = root): string {
	const r = spawnSync(cmd, args, { cwd, encoding: 'utf8' })
	if (r.status !== 0) {
		console.error(`deploy: ${cmd} ${args.join(' ')} failed\n${r.stderr || r.stdout}`)
		process.exit(1)
	}
	return r.stdout.trim()
}

const origin = run('git', ['remote', 'get-url', 'origin'])
const source = run('git', ['rev-parse', '--short', 'HEAD'])
if (run('git', ['status', '--porcelain', '--', 'src', 'page', 'call', 'index.html', 'public'])) {
	console.error('deploy: commit your changes to the app first, so the site matches a commit.')
	process.exit(1)
}

run('bun', ['run', 'build:pages'])
if (!existsSync(resolve(dist, 'page', 'index.html'))) {
	console.error('deploy: the build has no page/index.html; not publishing it.')
	process.exit(1)
}

// A repository of its own inside dist/, pushed over the branch.
rmSync(resolve(dist, '.git'), { recursive: true, force: true })
run('git', ['init', '--quiet', '--initial-branch', 'gh-pages'], dist)
run('git', ['add', '--all'], dist)
run('git', ['commit', '--quiet', '--message', `Deploy ${source}`], dist)
run('git', ['push', '--force', origin, 'gh-pages'], dist)
rmSync(resolve(dist, '.git'), { recursive: true, force: true })

console.log(`Published the build of ${source} to the gh-pages branch of ${origin}`)
