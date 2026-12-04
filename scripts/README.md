# Deploying and publishing

Two separate things put this app in front of people:

1. **Deploy**: the built applets and listing images go to a public host.
2. **Publish**: the manifest, which names that host, goes into an
   environment's Extensions Registry, with a setting for who can see it.

## Deploy: GitHub Pages

The app is static files, and the repository's own GitHub Pages site serves
them, the way doxy.me Labs' other apps on GitHub are served
(`dylntrnr.github.io/doxy-record-app`, for one).

```bash
bun run deploy
```

builds with relative asset URLs, in a folder of its own so `dist/` is left
alone, and pushes that build as the `gh-pages` branch. GitHub then serves it at
`https://<owner>.github.io/<repository>/`:

- the two applets, `/page/index.html` and `/call/index.html`;
- the listing images, `/listing/…`, so they need no separate upload.

There is no pipeline: the `@doxyme` SDK installs from doxy.me's GitLab
registry, which a GitHub runner cannot reach without a token of its own.
Deploys are run by hand from a checkout that has the dependencies.

Production's doxy.me loads the app from that site, so **a deploy is a
release**: it is live for every clinic that has the app within about a minute.

Two things about the site are settings, not code:

- **Pages must be on**, serving the `gh-pages` branch (Settings, Pages). On a
  free account that needs a public repository.
- **Its address is the app's address.** The manifest names it; if the
  repository is renamed or moved, run `manifest:host` again and re-publish.

After the first deploy, or whenever the address changes:

```bash
bun run manifest:host https://<owner>.github.io/<repository>
```

That moves the two applet URLs and the seven listing image URLs. Commit it.

## Publish

`scripts/publish.ts` upserts `manifest.json` through api-core's
`ExtensionsRegistry.extension.upsert`, sets status, required features and
category, then reads the listing back to confirm where the app landed.

```bash
# See the exact payload; sends nothing, needs no token:
bun run publish:dry-run

# Internal tenants only (the default everywhere):
DOXY_TOKEN='eyJ…' bun run publish:qa2
DOXY_TOKEN='eyJ…' bun run publish:staging2
DOXY_TOKEN='eyJ…' bun run publish:prod

# Every tenant. On production it also takes --yes:
DOXY_TOKEN='eyJ…' bun scripts/publish.ts --env prod --all-tenants --yes
```

Who sees it:

| Run | Status | Seen by |
|---|---|---|
| default | `Beta`, requires `BetaAccessFull` | tenants holding `apps-beta-access-full-feature`: doxy.me's own |
| `--all-tenants` | `Active`, no required feature | every tenant |

Re-running without `--all-tenants` pulls an app back to internal-only.

To rehearse on a stack of your own, pass its api-core instead of an
environment: `--endpoint <url>` (a blitz stack prints it as `urls.apiCore`;
force the admin flag there with `blitz <name> flags extensions_admin=on`).

The manifest's `category` is `Prototype`, so the app is listed on the App
Library's **Prototypes** tab, not the main Library tab. Change the manifest
and publish again to move it.

The script refuses a manifest that still names `localhost` or a blitz box:
the registry would hand those addresses to every clinic's browser.

The Labs team's registry tool does the same job in a browser, for anyone who
would rather paste the manifest than run a script:
<https://extension-registry-mgmt.doxymelabs.dev/> (production), with
`-staging2` and `-qa2` variants. Its README is in
`doxyme/teams/labs/extensions_registry_management_gui`.

### Auth

The mutations are guarded twice (api-core
`extensions-registry/common/guards`):

1. a **Frontegg user bearer token** for the target environment;
2. that user has the **`extensions_admin` GrowthBook flag** there. Without
   it the API answers `Invalid user - must be Extensions Admin`.

To get a token: sign in to the target environment as that user, open
DevTools, Network, find a request to `…/doxyme-api-core/graphql` and copy its
`authorization` header. Pass it as `DOXY_TOKEN`. It is a credential: keep it
out of files, CI logs and chat.

Endpoints (the canonical map is doxyme-core
`tools/plugins/extensions/src/executors/register-app/target.ts`):

- qa2: `https://api.doxy-qa2.me/doxyme-api-core/graphql`
- staging2: `https://api.doxy-staging2.me/doxyme-api-core/graphql`
- prod: `https://api.doxy.me/doxyme-api-core/graphql`

## Before `--all-tenants` on production

These are about the engine the app frames, not the app:

- A privacy and security review of the engine: clinicians will type patient
  details into it. What it logs and stores, and under which agreement.
- Access control or rate limits on the engine's query endpoint, a stable
  domain for it, and framing limited to doxy.me.
- The answer-rendering and citation defects found while testing (raw math
  markup, stray markdown, unrelated guidelines listed as sources, a
  follow-up that cited a source while listing none).
