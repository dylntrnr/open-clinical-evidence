import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import manifest from '../manifest.json'
import { App } from './App'
import { StandalonePreview } from './StandalonePreview'

const root = document.getElementById('root')
if (!root) throw new Error('Root element #root not found')

// The SDK toolkit needs `appletId` (and `bridgeOrigin`) in the URL and throws
// without them. Embedded by a doxy.me host they are present → run the applet.
// Opened directly in a browser they are absent → show a page that says what
// this is instead of a blank one.
const params = new URLSearchParams(window.location.search)
const isEmbedded = params.has('appletId')

document.title = manifest.title

createRoot(root).render(<StrictMode>{isEmbedded ? <App /> : <StandalonePreview />}</StrictMode>)
