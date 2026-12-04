import { describe, expect, it } from 'bun:test'
import manifest from '../manifest.json'
import { localOnlyUrls, rehost } from '../scripts/manifest-urls'

// Wherever the manifest on disk points today, the tests start from the same place.
const onDisk = await Bun.file(new URL('../manifest.json', import.meta.url)).text()
const committed = rehost(onDisk, 'http://localhost:8081').text
const HOST = 'https://doxyme.gitlab.io/cooks/open-clinical-evidence'

describe('rehost', () => {
	it('moves the applets and the listing images to the deployed host', () => {
		const { text, applets, listing } = rehost(committed, `${HOST}/`)
		const moved = JSON.parse(text) as typeof manifest
		expect(applets).toBe(2)
		expect(listing).toBe(7)
		expect(JSON.stringify(moved.capabilities)).toContain(`${HOST}/page/index.html`)
		expect(JSON.stringify(moved.capabilities)).toContain(`${HOST}/call/index.html`)
		expect(moved.metadata.icon).toBe(`${HOST}/listing/icon.png`)
		expect(localOnlyUrls(text)).toEqual([])
	})

	it('leaves the applets on localhost for a blitz stack, which rebases them itself', () => {
		const box = 'https://some-box.blitz.box:20100/ext-open-clinical-evidence'
		const { text, applets } = rehost(committed, box, true)
		const moved = JSON.parse(text) as typeof manifest
		expect(applets).toBe(0)
		expect(JSON.stringify(moved.capabilities)).toContain('http://localhost:8081/page/index.html')
		expect(moved.metadata.cardMedia).toBe(`${box}/listing/card.png`)
	})

	it('can be run again from wherever the manifest already points', () => {
		const once = rehost(committed, HOST).text
		expect(rehost(once, HOST).text).toBe(once)
		expect(rehost(once, 'http://localhost:8081').text).toBe(
			rehost(committed, 'http://localhost:8081').text,
		)
	})

	it('touches nothing else: the links in the listing stay where they were', () => {
		const moved = JSON.parse(rehost(committed, HOST).text) as typeof manifest
		expect(moved.metadata.urls).toEqual(manifest.metadata.urls)
		expect(moved.metadata.overviewDescription).toEqual(manifest.metadata.overviewDescription)
	})
})

describe('localOnlyUrls', () => {
	it('names every address only a developer can reach', () => {
		const text = JSON.stringify({
			a: 'http://localhost:8081/page/index.html',
			b: 'https://some-box.blitz.box:20100/ext-x/listing/icon.png',
			c: 'https://doxy.me/en/privacy-policy/',
			d: `${HOST}/listing/icon.png`,
		})
		expect(localOnlyUrls(text)).toEqual([
			'http://localhost:8081/page/index.html',
			'https://some-box.blitz.box:20100/ext-x/listing/icon.png',
		])
	})
})

describe('the listing', () => {
	it('is a prototype: it belongs on the Prototypes tab until it graduates', () => {
		expect(manifest.category).toBe('Prototype')
	})
})
