# Deploying and publishing

Two separate things put this app in front of people:

1. **Deploy**: the built applets and listing images go to a public host.
2. **Publish**: the manifest, which names that host, goes into an
   environment's Extensions Registry, with a setting for who can see it.

Neither has been run yet. Both follow the reference standalone app,
`doxyme/cooks/everybody-gets-a-hat`.

## One-time setup

Someone with the access does each of these once:

1. **A GitLab project** for this repository, then `git remote add origin …`
   and `git push -u origin main`.
2. **A Convex project** owned by a team, not a person. It gets two
   deployments, dev and production; the production one's address is the app's
   public home, `https://<name>.convex.site`.
3. **`CONVEX_DEPLOY_KEY`** in the GitLab project's CI/CD variables: the
   production deploy key from the Convex dashboard, protected and masked. The
   deploy job appears in pipelines once it is set.
4. **Point the manifest at the deployed host** and commit it:

   ```bash
   bun run manifest:host https://<name>.convex.site
   ```

   That moves the two applets and the seven listing image URLs. The images
   are served from the same host as the app (`/listing/…`), so they need no
   separate upload.

## Deploy

| | |
|---|---|
| Production | automatic on every merge to `main` (`.gitlab-ci.yml`); by hand, `bun run deploy:prod` with `CONVEX_DEPLOY_KEY` set |
| Dev deployment | `bun run deploy:dev`, after `bunx convex dev` has linked your checkout to the project |

A deploy pushes the Convex functions (`convex/`, which only serve files),
builds with Vite and uploads `dist/`. Production's doxy.me loads the app from
that host, so **a merge to `main` is a release**: what merges is live for
every clinic that has the app, as soon as the job finishes.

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
