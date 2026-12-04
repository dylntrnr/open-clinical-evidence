/**
 * The evidence engine this app wraps: doxy.me's Open Clinical Evidence service
 * on Google Cloud Run. The app never calls it directly and holds no key for it;
 * the engine runs in its own frame, on its own origin, and talks to its own
 * backend. Point VITE_EVIDENCE_ENGINE_URL at another deployment to wrap that
 * one instead (a staging engine, say).
 */
const DEFAULT_ENGINE_URL = 'https://open-clinical-evidence-880975164373.us-central1.run.app/'

export const ENGINE_URL: string =
	(import.meta.env.VITE_EVIDENCE_ENGINE_URL ?? '').trim() || DEFAULT_ENGINE_URL

/** How long the engine may take to load before the app offers a way out. */
export const SLOW_LOAD_MS = 12_000

/**
 * The surfaces the manifest declares, one HTML entry each: the host appends its
 * own query string to an applet URL, so a surface is told apart by its path.
 */
export type Surface = 'page' | 'call'

export const SAFETY_NOTICE =
	'Clinician decision support only. Verify all citations and dosing independently. This is not a medical device.'
