import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import manifest from '../manifest.json'
import { App } from './App'
import type { Surface } from './config'
import { StandalonePreview } from './StandalonePreview'
import './styles.css'

const root = document.getElementById('root')
if (!root) throw new Error('Root element #root not found')

// The SDK toolkit needs `appletId` (and `bridgeOrigin`) in the URL and throws
// without them. Embedded by a doxy.me host they are present → run the applet.
// Opened directly in a browser they are absent → show a page that says what
// this is instead of a blank one.
const params = new URLSearchParams(window.location.search)
const isEmbedded = params.has('appletId')

// Each entry page names its surface on <body>: page/index.html the full page
// opened from the dashboard sidebar, call/index.html the panel beside a call.
const surface: Surface = document.body.dataset.surface === 'call' ? 'call' : 'page'

document.title = manifest.title

createRoot(root).render(
	<StrictMode>{isEmbedded ? <App surface={surface} /> : <StandalonePreview />}</StrictMode>,
)
