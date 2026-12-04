#!/usr/bin/env bun
/**
 * Publishes manifest.json to the doxy.me Extensions Registry (served by
 * api-core) and sets who can see the app. Modelled on the script the
 * reference standalone app uses (doxyme/cooks/everybody-gets-a-hat), with one
 * difference: this one publishes for internal tenants unless told otherwise.
 *
 * What the registry does with an app:
 *   - an upsert creates it as `Beta`, and a Beta app is listed only for
 *     tenants holding one of its `featuresRequired`;
 *   - `Active` with no `featuresRequired` is listed for every tenant.
 * So publishing is three steps: upsert the manifest, set status and features,
 * then read the listing back to prove where it landed.
 *
 *   bun scripts/publish.ts --dry-run                       print the payload, send nothing
 *   DOXY_TOKEN=… bun scripts/publish.ts --env qa2          internal tenants on qa2 (the default)
 *   DOXY_TOKEN=… bun scripts/publish.ts --env prod         internal tenants on production
 *   DOXY_TOKEN=… bun scripts/publish.ts --env prod --all-tenants --yes
 *                                                          every tenant on production
 *   DOXY_TOKEN=… bun scripts/publish.ts --endpoint <url>   a stack that is none of the three: a blitz
 *                                                          stack's own api-core, to rehearse a publish
 *
 * Auth: a Frontegg user bearer token for the target environment, whose user
 * has the `extensions_admin` GrowthBook flag there. See scripts/README.md.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import manifest from '../manifest.json'
import { localOnlyUrls } from './manifest-urls'

// The canonical map is doxyme-core tools/plugins/extensions/src/executors/register-app/target.ts.
const ENDPOINTS: Record<string, string> = {
	qa2: 'https://api.doxy-qa2.me/doxyme-api-core/graphql',
	staging2: 'https://api.doxy-staging2.me/doxyme-api-core/graphql',
	prod: 'https://api.doxy.me/doxyme-api-core/graphql',
}

const has = (flag: string): boolean => process.argv.includes(flag)
const ENV = argValue('--env') ?? 'qa2'
const SLUG = argValue('--slug') ?? 'open-clinical-evidence'
const dryRun = has('--dry-run')
const allTenants = has('--all-tenants')

// --endpoint names a stack of your own (a blitz stack's `urls.apiCore`), where a
// publish can be rehearsed. Such a stack serves the app from a local address,
// so the checks that protect the shared environments do not apply to it.
const ownStack = argValue('--endpoint')
const endpoint =
	ownStack ??
	ENDPOINTS[ENV] ??
	fail(`Unknown env "${ENV}". Known: ${Object.keys(ENDPOINTS).join(', ')}`)
const target = ownStack ? new URL(ownStack).host : ENV

// A manifest that still names localhost or a blitz box would be handed to
// every clinic's browser as it is. Refuse it; `bun run manifest:host <url>` fixes it.
const manifestText = readFileSync(resolve(import.meta.dirname, '..', 'manifest.json'), 'utf8')
const stranded = localOnlyUrls(manifestText)
if (stranded.length) {
	const lines = stranded.map((u) => `   ${u}`).join('\n')
	const message = `manifest.json points at ${stranded.length} address(es) only a developer can reach:\n${lines}\n   Deploy the app, then: bun run manifest:host https://<where it is served>`
	if (dryRun || ownStack) console.warn(`warning: ${message}\n`)
	else fail(message)
}

const token = process.env.DOXY_TOKEN
if (!dryRun && !token) {
	fail('Missing DOXY_TOKEN (a Frontegg user bearer token for the target env). Or pass --dry-run.')
}

// Every tenant on production is the one step that reaches customers at once.
// It takes two flags, so neither a habit nor a stray argument gets there alone.
if (!ownStack && ENV === 'prod' && allTenants && !dryRun && !has('--yes')) {
	fail('--env prod --all-tenants lists the app for every clinic. Re-run with --yes to confirm.')
}

// The registry stores { name, title, capabilities, metadata }; the category is
// the extension's own field, beside the manifest.
const { category = 'Prototype', ...manifestBody } = manifest as typeof manifest & {
	category?: string
}

const UPSERT = `
  mutation Publish($input: UpsertExtensionInput!) {
    ExtensionsRegistry { extension { upsert(input: $input) { id slugUrl status } } }
  }`

const UPDATE = `
  mutation SetVisibility($input: UpdateExtensionInput!) {
    ExtensionsRegistry { extension { update(input: $input) { id } } }
  }`

const FIND_ALL = `
  query { ExtensionsRegistry { extension { findAll { id slugUrl status category featuresRequired } } } }`

const upsertInput = { slugUrl: SLUG, category, manifest: { ...manifestBody, published: true } }

// `featuresRequired` is a GraphQL enum, so the wire value is the enum's name
// (BetaAccessFull), not the Frontegg key (apps-beta-access-full-feature).
const visibility = allTenants
	? { status: 'Active', featuresRequired: [] as string[] }
	: { status: 'Beta', featuresRequired: ['BetaAccessFull'] }

if (dryRun) {
	console.log(`dry run: would POST to ${endpoint}`)
	console.log(JSON.stringify({ query: UPSERT, variables: { input: upsertInput } }, null, 2))
	console.log(`then set: ${JSON.stringify({ ...visibility, category })}`)
	process.exit(0)
}

// 1. Upsert the manifest (creates the app as Beta, or adds a manifest to an existing one).
const upserted = await gql<{ ExtensionsRegistry: { extension: { upsert: { id: string } } } }>(
	UPSERT,
	{ input: upsertInput },
)
const id = upserted.ExtensionsRegistry.extension.upsert.id

// 2. Set who sees it, and the tab: upsert applies `category` only on create.
// The update's response can come back with a null field although the write
// landed, so an error here is not final: step 3 is the check.
await gql(UPDATE, { input: { id, ...visibility, category } }, { tolerateErrors: true })

// 3. Read it back. findAll returns what the caller's tenant can see.
type Listed = {
	id: string
	slugUrl: string
	status: string
	category: string
	featuresRequired: string[]
}
const found = await gql<{ ExtensionsRegistry: { extension: { findAll: Listed[] } } }>(FIND_ALL)
const listed =
	found.ExtensionsRegistry.extension.findAll.find((e) => e.id === id) ??
	fail(
		`Upserted (id ${id}) but it is not in the listing.${
			allTenants
				? ''
				: ' Your tenant may lack apps-beta-access-full-feature, which an internal publish is gated on.'
		}`,
	)

if (listed.status !== visibility.status) {
	fail(
		`Expected status ${visibility.status} but the listing says "${listed.status}"${
			listed.status === 'Active'
				? ': it is visible to every tenant. Re-run without --all-tenants to pull it back'
				: ''
		}.`,
	)
}

const tab = listed.category === 'Prototype' ? 'Prototypes' : 'Library'
const audience = allTenants
	? 'every tenant (Active, open)'
	: `internal tenants only (Beta, gated on ${listed.featuresRequired.join(', ') || 'nothing: check this'})`
console.log(`Published on ${target} and read back from the listing: ${audience}.`)
console.log(`   ${manifest.title}: slug ${listed.slugUrl}, ${tab} tab, id ${id}`)

async function gql<T = unknown>(
	query: string,
	variables?: Record<string, unknown>,
	opts?: { tolerateErrors?: boolean },
): Promise<T> {
	const res = await fetch(endpoint, {
		method: 'POST',
		headers: {
			'content-type': 'application/json',
			// The edge filters bare clients; a browser-like agent and origin pass.
			'user-agent':
				'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/120 Safari/537.36',
			origin: `https://${new URL(endpoint).hostname.replace(/^api\./, '')}`,
			authorization: token?.startsWith('Bearer ') ? token : `Bearer ${token}`,
		},
		body: JSON.stringify({ query, variables }),
	})
	const raw = await res.text()
	let body: { data?: T; errors?: { message: string }[] }
	try {
		body = JSON.parse(raw)
	} catch {
		fail(`Not JSON (HTTP ${res.status}), so likely refused before the API:\n${raw.slice(0, 500)}`)
	}
	if (body.errors?.length && !opts?.tolerateErrors) {
		fail(
			`GraphQL error (HTTP ${res.status}):\n${body.errors.map((e) => `   ${e.message}`).join('\n')}`,
		)
	}
	return body.data as T
}

function argValue(flag: string): string | undefined {
	const i = process.argv.indexOf(flag)
	return i >= 0 ? process.argv[i + 1] : undefined
}

function fail(message: string): never {
	console.error(`publish: ${message}`)
	process.exit(1)
}
