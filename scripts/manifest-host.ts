/**
 * Points manifest.json at the host that serves this app.
 *
 *   bun run manifest:host https://<the Pages address>          the deployed app: applets and listing images
 *   bun run manifest:host http://localhost:8081                `bun run dev` on its own; not for committing, the committed manifest names the deployed app
 *   bun run listing:base https://<box>.blitz.box:<port>/ext-open-clinical-evidence
 *                                                              a blitz stack: listing images only, the applets stay on localhost for blitz to rebase
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { rehost } from './manifest-urls'

const args = process.argv.slice(2)
const listingOnly = args.includes('--listing-only')
const base = args.find((a) => !a.startsWith('--')) ?? ''
if (!/^https?:\/\//.test(base)) {
	console.error('usage: bun run manifest:host <base url>   (or: bun run listing:base <base url>)')
	process.exit(1)
}

const path = resolve(import.meta.dirname, '..', 'manifest.json')
const { text, applets, listing } = rehost(readFileSync(path, 'utf8'), base, listingOnly)
writeFileSync(path, text)
console.log(
	listingOnly
		? `${listing} listing images now load from ${base}`
		: `${applets} applets and ${listing} listing images now load from ${base}`,
)
