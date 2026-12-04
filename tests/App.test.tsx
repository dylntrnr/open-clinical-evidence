import { afterEach, describe, expect, it, mock } from 'bun:test'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import manifest from '../manifest.json'

// No doxy.me host under bun test: the toolkit hook is stubbed, as the proof
// app's tests stub it (mock.module is process-global in bun, so one file).
mock.module('@doxyme/extensions-toolkit-react', () => ({
	useToolkit: () => ({}),
}))

const { App } = await import('../src/App')
const { ENGINE_URL } = await import('../src/config')
const DEPLOYED_ENGINE = 'https://open-clinical-evidence-880975164373.us-central1.run.app/'
const { StandalonePreview } = await import('../src/StandalonePreview')

afterEach(cleanup)

const engine = (): HTMLIFrameElement => screen.getByTitle(manifest.title) as HTMLIFrameElement

describe('App', () => {
	it('frames the configured engine and passes it nothing from the host', () => {
		render(<App surface="page" />)
		// tests/setup.ts points the engine at a blank page through the app's own override.
		expect(ENGINE_URL).toBe('about:blank')
		expect(engine().getAttribute('src')).toBe(ENGINE_URL)
		expect(engine().getAttribute('referrerpolicy')).toBe('no-referrer')
	})

	it("wraps doxy.me's deployed engine unless told otherwise", async () => {
		const source = await Bun.file(new URL('../src/config.ts', import.meta.url)).text()
		expect(source).toContain(`DEFAULT_ENGINE_URL = '${DEPLOYED_ENGINE}'`)
	})

	it('covers the frame until the engine has loaded', () => {
		render(<App surface="page" />)
		expect(screen.getByText(/loading open clinical evidence/i)).toBeTruthy()
		fireEvent.load(engine())
		expect(screen.queryByText(/loading open clinical evidence/i)).toBeNull()
	})

	it('draws nothing of its own once the engine is in, on either surface', () => {
		for (const surface of ['page', 'call'] as const) {
			const { container, unmount } = render(<App surface={surface} />)
			fireEvent.load(engine())
			expect(container.textContent).toBe('')
			unmount()
		}
	})

	it('names the decision-support limits in the call panel header', () => {
		const frame = manifest.capabilities.find((c) => c.type === 'call-frame-applet')
		expect(JSON.stringify(frame)).toContain('Verify all citations and dosing independently')
	})
})

describe('manifest', () => {
	const byType = (type: string) => manifest.capabilities.filter((c) => c.type === type)

	it('opens the page applet it declares from the sidebar', () => {
		const [page] = byType('page-applet')
		const [control] = byType('sidebar-menu-control')
		expect(JSON.stringify(control)).toContain(String(page && 'name' in page && page.name))
	})

	it('attaches the call applet it declares from the apps dock', () => {
		const [frame] = byType('call-frame-applet')
		const [control] = byType('apps-dock-control')
		expect(JSON.stringify(control)).toContain(String(frame && 'name' in frame && frame.name))
	})
})

describe('StandalonePreview', () => {
	it('names the app and the surfaces it runs as', () => {
		render(<StandalonePreview />)
		expect(screen.getByRole('heading', { name: manifest.title })).toBeTruthy()
		expect(screen.getByText(manifest.name)).toBeTruthy()
		expect(screen.getByText(/page-applet, call-frame-applet/)).toBeTruthy()
	})
})
