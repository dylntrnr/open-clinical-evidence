import { GlobalRegistrator } from '@happy-dom/global-registrator'

// Register a DOM into the global scope so @testing-library/react works under
// `bun test` (the SDK + React need window/document). The URL carries the
// launch params the toolkit reads on attach(): appletId + bridgeOrigin.
GlobalRegistrator.register({
	url: 'http://localhost:8081/?appletId=test-applet-1&bridgeOrigin=http://host.local',
})

// The app's one job is to frame the evidence engine, and happy-dom really loads
// what a frame points at. A test must never fetch the engine, so the override
// the app offers (src/config.ts) points it at a blank page before anything loads.
process.env.VITE_EVIDENCE_ENGINE_URL = 'about:blank'

// happy-dom lacks ResizeObserver (the SDK installs one in ready()). Stub it.
class RO {
	observe() {}
	unobserve() {}
	disconnect() {}
}
;(globalThis as any).ResizeObserver = RO
