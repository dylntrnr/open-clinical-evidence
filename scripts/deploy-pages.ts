/**
 * Publishes the app to this repository's GitHub Pages site.
 *
 *   bun run deploy
 *
 * It builds with relative asset URLs (`build:pages`) into a folder of its own,
 * outside the checkout, then pushes that folder as the single commit of the
 * `gh-pages` branch, which GitHub serves at https://<owner>.github.io/<repository>/.
 * Each deploy replaces the branch: the source's history is on `main`, the site
 * is only its latest build. dist/ is left alone, so a stack serving this
 * checkout keeps the build it has.
 *
 * Production's doxy.me loads the app from that site, so running this is a
 * release: it is live for every clinic that has the app as soon as Pages
 * finishes, usually within a minute.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')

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

const site = mkdtempSync(resolve(tmpdir(), 'open-clinical-evidence-pages-'))
try {
	run('bun', ['run', 'build:pages', '--outDir', site, '--emptyOutDir'])
	for (const file of ['page/index.html', 'call/index.html', 'listing/icon.png', '.nojekyll']) {
		if (!existsSync(resolve(site, file))) {
			console.error(`deploy: the build has no ${file}; not publishing it.`)
			process.exit(1)
		}
	}

	// A repository of its own in the build folder, pushed over the branch.
	run('git', ['init', '--quiet', '--initial-branch', 'gh-pages'], site)
	run('git', ['add', '--all'], site)
	run('git', ['commit', '--quiet', '--message', `Deploy ${source}`], site)
	run('git', ['push', '--force', origin, 'gh-pages'], site)
} finally {
	rmSync(site, { recursive: true, force: true })
}

console.log(`Published the build of ${source} to the gh-pages branch of ${origin}`)
