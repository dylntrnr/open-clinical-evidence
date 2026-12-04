import selfHosting from '@convex-dev/static-hosting/convex.config'
import { defineApp } from 'convex/server'

// The app has no backend of its own. Convex is here for one thing: the
// static-hosting component serves the built applets and listing images.
const app = defineApp()
app.use(selfHosting)

export default app
