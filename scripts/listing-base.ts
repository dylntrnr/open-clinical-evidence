/**
 * Points the manifest's listing images (icon, card, media) at wherever
 * public/listing/ is served from.
 *
 *   bun scripts/listing-base.ts http://localhost:8081                         run alone (what is committed)
 *   bun scripts/listing-base.ts https://<box>.blitz.box:<port>/ext-<slug>      on a blitz stack
 *   bun scripts/listing-base.ts https://files.doxy.me/…                        once the files are uploaded
 *
 * doxy.me rebases an applet's localhost URL onto the address an app is served
 * from, but not image URLs: those must be absolute and reachable by the
 * browser, so they are rewritten here rather than by the host.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const base = (process.argv[2] ?? '').replace(/\/+$/, '')
if (!/^https?:\/\//.test(base)) {
	console.error('usage: bun scripts/listing-base.ts <base url, e.g. http://localhost:8081>')
	process.exit(1)
}

const path = resolve(import.meta.dirname, '..', 'manifest.json')
const before = readFileSync(path, 'utf8')
let count = 0
const after = before.replace(/"https?:\/\/[^"]*\/listing\/([^"/]+)"/g, (_, file: string) => {
	count += 1
	return `"${base}/listing/${file}"`
})
writeFileSync(path, after)
console.log(`${count} listing URLs now start with ${base}/listing/`)
