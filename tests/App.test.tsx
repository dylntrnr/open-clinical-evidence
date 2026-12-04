import { afterEach, describe, expect, it, mock } from 'bun:test'
import { cleanup, render, screen } from '@testing-library/react'
import manifest from '../manifest.json'

// No doxy.me host under bun test: the toolkit hook is stubbed, as the proof
// app's tests stub it (mock.module is process-global in bun, so one file).
mock.module('@doxyme/extensions-toolkit-react', () => ({
	useToolkit: () => ({}),
}))

const { App } = await import('../src/App')
const { StandalonePreview } = await import('../src/StandalonePreview')

afterEach(cleanup)

describe('App', () => {
	it('renders the placeholder under the manifest title', () => {
		render(<App />)
		expect(screen.getByRole('heading', { name: manifest.title })).toBeTruthy()
		expect(screen.getByText(/replace/i)).toBeTruthy()
	})
})

describe('StandalonePreview', () => {
	it('names the app and its applet type', () => {
		render(<StandalonePreview />)
		expect(screen.getByRole('heading', { name: manifest.title })).toBeTruthy()
		expect(screen.getByText(manifest.name)).toBeTruthy()
		expect(screen.getByText(manifest.capabilities[0].type)).toBeTruthy()
	})
})
