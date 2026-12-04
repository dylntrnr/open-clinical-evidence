/// <reference types="vite/client" />

type ImportMetaEnv = {
	/** Where the evidence engine is served. Defaults to doxy.me's deployment (src/config.ts). */
	readonly VITE_EVIDENCE_ENGINE_URL?: string
}
