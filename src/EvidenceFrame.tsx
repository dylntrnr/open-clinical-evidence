import type { JSX } from 'react'
import { useEffect, useState } from 'react'
import { ENGINE_URL, SAFETY_NOTICE, SLOW_LOAD_MS, type Surface } from './config'

type LoadState = 'loading' | 'slow' | 'ready'

/**
 * The engine in its own frame, filling the applet. The app passes it nothing:
 * no patient, visit or account data crosses from doxy.me into the engine, which
 * sees only what the clinician types there.
 *
 * A frame on another origin cannot say why it failed to load, so the only
 * signal is time: once SLOW_LOAD_MS pass without a `load` event the cover
 * offers a retry and the engine's own tab.
 */
export function EvidenceFrame({ surface }: { surface: Surface }): JSX.Element {
	const [state, setState] = useState<LoadState>('loading')
	const [attempt, setAttempt] = useState(0)

	// biome-ignore lint/correctness/useExhaustiveDependencies: each retry mounts a new frame and needs a new timer
	useEffect(() => {
		const timer = window.setTimeout(() => {
			setState((current) => (current === 'loading' ? 'slow' : current))
		}, SLOW_LOAD_MS)
		return () => window.clearTimeout(timer)
	}, [attempt])

	const retry = (): void => {
		setState('loading')
		setAttempt((n) => n + 1)
	}

	return (
		<div className="oce-shell" data-surface={surface}>
			<div className="oce-stage">
				<iframe
					key={attempt}
					className="oce-engine"
					src={ENGINE_URL}
					title="Open Clinical Evidence"
					allow="clipboard-write"
					referrerPolicy="no-referrer"
					onLoad={() => setState('ready')}
				/>
				<div className="oce-cover" data-state={state} aria-live="polite">
					{state === 'ready' ? null : state === 'slow' ? (
						<>
							<p className="oce-cover-title">The evidence engine is taking a while</p>
							<p className="oce-cover-text">
								It may be starting up. Try again, or open it in its own tab.
							</p>
							<div className="oce-actions">
								<button type="button" className="oce-button" onClick={retry}>
									Try again
								</button>
								<a
									className="oce-button"
									data-variant="quiet"
									href={ENGINE_URL}
									target="_blank"
									rel="noreferrer"
								>
									Open in a new tab
								</a>
							</div>
						</>
					) : (
						<>
							<div className="oce-spinner" aria-hidden="true" />
							<p className="oce-cover-text">Loading Open Clinical Evidence…</p>
						</>
					)}
				</div>
			</div>
			{surface === 'call' ? (
				<footer className="oce-notice">
					<p>{SAFETY_NOTICE}</p>
					<a href={ENGINE_URL} target="_blank" rel="noreferrer">
						Open in a new tab
					</a>
				</footer>
			) : null}
		</div>
	)
}
