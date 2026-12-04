/**
 * The manifest's URLs, as text: where the applets and the listing images are
 * served from. doxy.me rebases an applet's `localhost` URL onto the address an
 * app is loaded from, but nothing rewrites image URLs, and a published manifest
 * must name hosts every browser can reach. These helpers move the manifest
 * between hosts and say when it still points somewhere only a developer can.
 *
 * They work on the file's text, not its parsed form, so the formatting the
 * linter checks is left as it is.
 */

/** An applet entry page: `<anything>/page/index.html` or `<anything>/call/index.html`. */
const APPLET_URL = /"https?:\/\/[^"]*\/((?:page|call)\/index\.html)"/g

/** A listing image: `<anything>/listing/<file>`. */
const LISTING_URL = /"https?:\/\/[^"]*\/listing\/([^"/]+)"/g

const ANY_URL = /"(https?:\/\/[^"]+)"/g

export type Rehosted = { text: string; applets: number; listing: number }

/**
 * Points the manifest at `base`: the listing images always, the applet pages
 * too unless `listingOnly`. A blitz stack wants `listingOnly`: it serves the
 * applets itself from their `localhost` URLs and only the images need its
 * address.
 */
export function rehost(manifestText: string, base: string, listingOnly = false): Rehosted {
	const root = base.replace(/\/+$/, '')
	let applets = 0
	let listing = 0
	let text = manifestText.replace(LISTING_URL, (_, file: string) => {
		listing += 1
		return `"${root}/listing/${file}"`
	})
	if (!listingOnly) {
		text = text.replace(APPLET_URL, (_, page: string) => {
			applets += 1
			return `"${root}/${page}"`
		})
	}
	return { text, applets, listing }
}

/**
 * The URLs in the manifest that resolve only on a developer's machine or a
 * blitz box. A manifest with any of these must not be published: the registry
 * would hand them to every clinic's browser.
 */
export function localOnlyUrls(manifestText: string): string[] {
	const found = new Set<string>()
	for (const [, url] of manifestText.matchAll(ANY_URL)) {
		if (!url) continue
		const { hostname } = new URL(url)
		const local =
			hostname === 'localhost' ||
			hostname === '127.0.0.1' ||
			hostname.endsWith('.blitz.box') ||
			hostname.endsWith('.ts.net')
		if (local) found.add(url)
	}
	return [...found]
}
