# Open Clinical Evidence

A doxy.me app that puts the Open Clinical Evidence engine inside doxy.me: in
the provider's dashboard, and beside the video during a call.

The engine is doxy.me's free, open clinical evidence service. It answers a
clinical question with a synthesis grounded in PubMed abstracts, open-access
PMC full text, FDA/DailyMed drug labels and the clinic's own guidelines, and
lists what it cited. It runs Google's open MedGemma 2 26B MoE model on
doxy.me's Google Cloud infrastructure, at

    https://open-clinical-evidence-880975164373.us-central1.run.app/

This repository is the wrapper, not the engine. The app frames that URL and
adds nothing to it but a loading state and a way out when the engine is slow.

## What it adds to doxy.me

| Where | Capability | What the provider sees |
|-------|------------|------------------------|
| Dashboard sidebar, Apps menu | `sidebar-menu-control` | "Clinical Evidence", which opens the full page |
| A page of its own | `page-applet` (`page/index.html`) | The engine, full size |
| Apps dock in a call | `apps-dock-control` | "Clinical Evidence", which opens the panel |
| Beside the video | `call-frame-applet` (`call/index.html`, `LeftHalf`) | The engine in the left half of the call |

Both applets are the provider's. Nothing is attached on the patient's side.

## What crosses into the engine

Nothing from doxy.me. The app declares no `receive-context`, `visit`,
`storage` or token capability, reads nothing from the host, and loads the
engine with `referrerpolicy="no-referrer"`. The engine sees what the clinician
types into it, and keeps its settings and saved guidelines in its own browser
storage on its own origin.

That makes the engine, not this app, the place to settle the questions a
production listing needs answered: what it logs, where free-text questions
that may describe a patient are stored, and under which agreement it runs.

## Changing the engine it wraps

`src/config.ts` holds the address. `VITE_EVIDENCE_ENGINE_URL` overrides it at
build or dev time, for a staging engine say:

```bash
VITE_EVIDENCE_ENGINE_URL=https://staging.example/ bun run dev
```

The engine must allow being framed (no `X-Frame-Options: DENY`, no
`frame-ancestors` that leaves doxy.me out).

## Listing

`manifest.json` carries the catalogue entry: title, descriptions, icon, card
and three carousel images. Its `category` is `Prototype`, which puts the app on
the App Library's Prototypes tab. The images are in `public/listing/`; what they were
made from is in `listing-src/` (the icon is `public/listing/icon.svg`, the card
and the carousel are HTML pages rendered at 884 × 740 and 1600 × 900, the
carousel over real screenshots of the app in `listing-src/shots/`).

The committed manifest points at the deployed app,
<https://dylntrnr.github.io/open-clinical-evidence/>, so it is ready to publish
as it is. doxy.me rebases an applet's `localhost` URL onto wherever the app is
served, but not image URLs, which must be absolute. To work on the app
elsewhere, point the manifest at the host that serves it, and do not commit
that:

```bash
bun run manifest:host http://localhost:8081                                      # `bun run dev` on its own
bun run listing:base https://<box>.blitz.box:<port>/ext-open-clinical-evidence   # a blitz stack: images only, after the line above
bun run manifest:host https://dylntrnr.github.io/open-clinical-evidence          # back to the deployed app
```

The build carries the images (`/listing/…`), so the deployed app serves its own
listing and nothing is uploaded separately.

## Deploying and publishing

[`scripts/README.md`](scripts/README.md) has the steps. In short:

- **Deploy** is GitHub Pages. `bun run deploy` builds the app and pushes it as
  the repository's `gh-pages` branch, which GitHub serves. Running it is a
  release.
- **Publish** (`scripts/publish.ts`) puts the manifest into an environment's
  Extensions Registry. It lists the app for doxy.me's own tenants unless run
  with `--all-tenants`, and refuses a manifest that still names `localhost`.

## Running it

Bun is the package manager and test runner. The `@doxyme` SDK installs from
the GitLab npm registry (doxyme-core, project 47790772): `bunfig.toml` scopes
it and reads `GITLAB_NPM_TOKEN` from your shell. Never write a token into the
repository.

| Task | Command |
|------|---------|
| Install | `bun install` |
| Dev server | `bun run dev` (port 8081, at `/`) |
| Typecheck, lint, tests | `bun run validate` |
| Production build | `bun run build` (into `dist/`) |
| The build GitHub Pages serves | `bun run build:pages` (relative asset URLs) |
| Publish that build | `bun run deploy` |
| What a publish would send | `bun run publish:dry-run` |

With [blitz](https://gitlab.com/doxyme/cooks/blitz), as a workstream member:
`blitz <workstream> up` installs it, serves it under
`/ext-open-clinical-evidence/` on the stack's origin, and registers it in the
stack's App Library where api-core runs (or sideloads it into the frontend
where it does not). Add it to the clinic from Apps, Library, then open it from
the Apps menu in the sidebar.

Without blitz, sideload the dev server into a dev frontend (never production,
where sideloading is off):

```
https://doxy-staging2.me/v2/account/dashboard#sideloadExtension=http://localhost:8081/;<encodeURIComponent(JSON.stringify(manifest))>
```

Opened directly, `http://localhost:8081/` shows a page that says what this is;
the applets run only inside a doxy.me host, which passes them `appletId` and
`bridgeOrigin`.

## Before it ships

- GitHub Pages must be on for the repository, and the manifest must name the
  site (`scripts/README.md`, Deploy).
- Publishing takes someone with the `extensions_admin` flag in the target
  environment. Publish for internal tenants first; every tenant waits on the
  engine review below.
- The engine, not this app, needs a privacy and security review before
  customers see it: what it logs and stores, who can call it, and the answer
  defects listed in `scripts/README.md`.
- The engine is light-themed; in the dark call layout the panel reads as a
  light sheet beside the video.
- The app is decision support for clinicians. The engine shows the notice
  itself at every width ("Clinician decision support only. Verify all
  citations and dosing independently. This is not a medical device."), the
  call panel's header repeats it in its info tooltip, and the listing says it.
  The app adds no notice of its own.

## Layout

```
manifest.json          the app as doxy.me sees it: capabilities and listing
page/, call/           one HTML entry per applet; the host appends its own query string, so a surface is its path
src/config.ts          the engine's address
src/EvidenceFrame.tsx  the frame, its loading and slow states
src/App.tsx            attaches to the host bridge, renders the frame
public/listing/        icon, card and carousel images
listing-src/           what those images were rendered from
scripts/deploy-pages.ts  builds and pushes the site to the gh-pages branch
scripts/manifest-host.ts  points the manifest at the host that serves the app
scripts/publish.ts     publishes the manifest to an environment's registry (scripts/README.md)
tests/                 bun test with happy-dom; the toolkit hook is stubbed, the engine never fetched
```

What blitz asks of an app repository is in blitz's `CONTRACT.md` § Apps from
their own repos: `manifest.json` at the root with a string `name` and a
`capabilities` array, a `dev` script that starts Vite and takes `--port`,
`--host`, `--strictPort` and `--base` (and honours `BUILD_BASE_PATH`),
`bun.lock` committed, and the `@doxyme` packages from the GitLab npm registry
through `bunfig.toml`.
