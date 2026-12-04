# Open Clinical Evidence

A doxy.me extension app that lives in its own repository and that
[blitz](https://gitlab.com/doxyme/cooks/blitz) runs as a workstream member:
a Vite + React frontend on the `@doxyme` extensions SDK, one placeholder
`dashboard-applet`, tests under `bun test`, nothing else. Its manifest names
it `@doxyme/open-clinical-evidence`. Until its author replaces the placeholder it
is the tree of [doxyme/cooks/blitz-app-template](https://gitlab.com/doxyme/cooks/blitz-app-template),
blitz's app template, as `blitz <workstream> app create <slug>` copies and
renames it.

## Starting an app from the template

```bash
blitz <workstream> app create <slug>
```

is the normal way. Blitz takes the template's tree at its default branch,
renames the template's scoped name, its title and its bare name to yours in
`manifest.json`, `package.json` and this README, commits it once on `main` at
`<workstream>/apps/<slug>`, and runs it on the next `blitz <workstream> up`
like any member: dependencies installed from `bun.lock`, the dev server on
the stack's origin under `/ext-<slug>/`, registered in the stack's registry
where api-core runs and sideloaded into the frontend where it does not. The
new repository has no remote: make an empty GitLab project for it, then
`git remote add origin …` and `git push -u origin main`.

Then replace the placeholder: `src/App.tsx` is what the doxy.me host embeds,
`manifest.json` says what the app is (its applet type, capabilities, listing
metadata). What blitz asks of an app repository is in blitz's `CONTRACT.md`
§ Apps from their own repos, and an app stays runnable in blitz as long as it
keeps to it: `manifest.json` at the root with a string `name` and a
`capabilities` array, a `dev` script that starts Vite and takes `--port`,
`--host`, `--strictPort` and `--base` (and honours `BUILD_BASE_PATH` as the
base, see `vite.config.ts`), `bun.lock` committed, and the `@doxyme` packages
from the GitLab npm registry through `bunfig.toml`.

## Running it alone

Bun is the package manager and test runner (`npm`, `pnpm` and `yarn` are
blocked through `engines`). The `@doxyme` SDK installs from the GitLab npm
registry (doxyme-core, project 47790772): `bunfig.toml` scopes it and reads
`GITLAB_NPM_TOKEN` from your shell, so export a token with `read_api` before
installing. Never write one into the repository.

| Task | Command |
|------|---------|
| Install | `bun install` |
| Dev server | `bun run dev` (port 8081, at `/`) |
| Typecheck, lint, tests | `bun run validate` |
| Production build | `bun run build` (into `dist/`) |

Opened in a browser, `http://localhost:8081/` shows a page that says what
this is; the applet itself runs only inside a doxy.me host, which passes it
`appletId` and `bridgeOrigin`. To see it in a dashboard without blitz,
sideload it into a dev frontend (never production, where sideloading is off):

```
https://doxy-staging2.me/v2/account/dashboard#sideloadExtension=http://localhost:8081/;<encodeURIComponent(JSON.stringify(manifest))>
```

with this repository's `manifest.json` as the manifest. Its applet `url` is
the dev server's; core rebases `localhost` URLs onto the sideload's base, and
blitz rewrites any other host to the dev server too, so a deployed app may
put its hosted URL there and still run from source in a workstream.

## Layout

```
manifest.json          the app as doxy.me sees it: name, title, capabilities, listing metadata
package.json           scripts and dependencies; `dev` is what blitz runs
vite.config.ts         base path from `--base` or BUILD_BASE_PATH; port 8081 alone
bunfig.toml            the @doxyme scope on the GitLab registry, test preload
index.html, src/       main.tsx picks App (embedded) or StandalonePreview (a plain browser)
tests/                 bun test with happy-dom; the toolkit hook is stubbed
```
