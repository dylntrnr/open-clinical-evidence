import { useToolkit } from '@doxyme/extensions-toolkit-react'
import type { JSX } from 'react'
import type { Surface } from './config'
import { EvidenceFrame } from './EvidenceFrame'

/**
 * The applet as the doxy.me host embeds it. `useToolkit` attaches to the host's
 * bridge and reports ready; everything the clinician sees is the engine.
 */
export function App({ surface }: { surface: Surface }): JSX.Element {
	useToolkit()
	return <EvidenceFrame surface={surface} />
}
