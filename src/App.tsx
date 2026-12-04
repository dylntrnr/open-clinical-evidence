import { useToolkit } from '@doxyme/extensions-toolkit-react'
import type { JSX } from 'react'
import manifest from '../manifest.json'

/**
 * The applet as the doxy.me host embeds it: a dashboard applet with a
 * placeholder card. `useToolkit` attaches to the host's bridge and reports
 * ready; the rest is yours to replace.
 */
export function App(): JSX.Element {
	useToolkit()
	return (
		<main style={{ fontFamily: 'sans-serif', padding: 16, color: '#26232b' }}>
			<h1 style={{ fontSize: 18, margin: '0 0 8px' }}>{manifest.title}</h1>
			<p style={{ margin: 0 }}>
				A new doxy.me app. Replace <code>src/App.tsx</code> with what it does.
			</p>
		</main>
	)
}
