import type { JSX } from 'react'
import manifest from '../manifest.json'
import { ENGINE_URL } from './config'

const applets = manifest.capabilities.flatMap((c) => ('url' in c ? [c.type] : []))

/**
 * Shown when the app is opened directly in a browser (no doxy.me host), so the
 * dev server's URL is not a blank page: what this is and how it is meant to run.
 */
export function StandalonePreview(): JSX.Element {
	return (
		<main style={{ maxWidth: 640, margin: '0 auto', padding: 24 }}>
			<h1>{manifest.title}</h1>
			<p>
				This is the dev server of <code>{manifest.name}</code>, a doxy.me extension app. It wraps
				the evidence engine at <a href={ENGINE_URL}>{new URL(ENGINE_URL).host}</a>. On its own it
				shows only this page; inside doxy.me it runs as: {applets.join(', ')}.
			</p>
			<p>
				Run it through blitz (<code>blitz &lt;workstream&gt; up</code> serves it on the stack's
				origin and registers or sideloads it), or sideload this URL into a dev frontend by hand; the
				README says how.
			</p>
		</main>
	)
}
