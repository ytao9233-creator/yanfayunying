# App Decouple to Standalone SOP

> How to extract a business app (submodule) out of the monorepo into a fully standalone repo — decoupled from `workspace:*` / `catalog:` / turbo, depending only on the published `boe` framework.
>
> **Reverse of** [New App Onboarding](./new-app-onboarding.md).
>
> Authored from the **B7 migration** (monorepo `apps/B7` → standalone `ai-fps-b7-mdl-web`).

## Prerequisites

- App exists as a git submodule at `apps/<App>` (e.g. `apps/B7`).
- A **reference standalone** of a sibling app exists to copy the pattern from (B7 used `D:/source/fp/ai-fps-b20-acc-web`; auth used `D:/source/b8-0.0.2`).
- Network access to the private npm registry (`http://npmcto.boe.com.cn:4873`) and GitLab.
- The published `boe` package must already bundle the plugins this app needs (verify in Phase 1).

## Phase 0 — Mental model

```
monorepo app (apps/<App>)            standalone app
─────────────────────────────        ─────────────────────────────
@boe/plugin-*:  workspace:*          (removed — built into boe)
boe:            workspace:*   ──►    boe: <published>  (e.g. 0.2.3)
@boe/cli:       workspace:*   ──►    @boe/cli: <published latest>
external deps:  catalog:      ──►    concrete versions (^x.y.z)
+ .npmrc:       (none)        ──►    shamefully-hoist + registry
```

The published `boe` → `@boe/preset-buildin` → **all `@boe/plugin-*`**. A standalone app therefore lists **only `boe`**; `src/.boe/entry.ts` still does `import '@boe/plugin-access'` etc., and those resolve because `shamefully-hoist=true` lifts `boe`'s transitive plugin deps to the top-level `node_modules`.

## Phase 1 — Verify the published dependency graph

Do **not** trust the monorepo source (`packages/preset-buildin` may lag behind the published version). Verify against a working reference standalone's lockfile:

```bash
# In the reference standalone (e.g. ai-fps-b20-acc-web):
#   1. boe@X.Y.Z depends only on preset-buildin + runtime
#   2. preset-buildin@X.Y.Z bundles ALL plugins the app's entry.ts imports
grep -A2 "boe@0" pnpm-lock.yaml
grep -A20 "preset-buildin@0" pnpm-lock.yaml

# Latest published versions:
npm view boe version      --registry=http://npmcto.boe.com.cn:4873
npm view @boe/cli version --registry=http://npmcto.boe.com.cn:4873
```

Cross-check the app's `src/.boe/entry.ts` imports ⊆ plugins bundled by `preset-buildin`. If any plugin is **missing**, the app must keep it as a direct dep.

## Phase 2 — Rebuild `package.json` (standalone form)

| Section | Monorepo | Standalone |
|---|---|---|
| `@boe/plugin-*`, `@boe/runtime`, `@boe/preset-buildin` | `workspace:*` | **remove** (built into `boe`) |
| `boe` | `workspace:*` | `<published>` |
| `@boe/cli` (devDep) | `workspace:*` | `<published latest>` |
| external deps | `catalog:` | concrete `^x.y.z` (copy from catalog or reference) |

Audit the app's own CSS preprocessors — anything used in `<style lang="…">` must be declared (monorepo silently hoisted them):

- `<style lang="less">` → add `less` devDep
- `<style lang="stylus">` → add `stylus` devDep

## Phase 3 — Create `.npmrc`

```ini
shamefully-hoist=true
strict-peer-dependencies=false
registry=http://npmcto.boe.com.cn:4873
auto-install-peers=true
```

`shamefully-hoist=true` is **required** — without it, `entry.ts`'s direct `@boe/plugin-*` imports fail to resolve (they are transitive deps of `boe`).

## Phase 4 — Tailwind v3 → v4 migration

Only if the app uses tailwind. v4 changed enough that a blind bump fails the build.

| File | Change |
|---|---|
| `postcss.config.js` | `{ plugins: { '@tailwindcss/postcss': {} } }` (drop `tailwindcss` + `autoprefixer`) |
| `src/styles/tailwind.css` (NEW) | `@layer theme, base, tiny, components, utilities;` then `@import "tailwindcss";` then `@config "../../tailwind.config.ts";` |
| `src/App.vue` | import `./styles/tailwind.css` **before** `./styles/common.css` |
| `src/styles/common.css` | add `@reference "tailwindcss";` at top (every CSS file that uses `@apply` needs it) |
| `tailwind.config.ts` | `content` → `./node_modules/@boe/plugin-*/dist/**/*.{js,mjs}` (not `../../packages/*/src`) |
| `tailwind.config.ts` | drop `important: true` (the `@layer` order replaces it) |
| `package.json` | `tailwindcss` `^3`→`^4`, add `@tailwindcss/postcss`, remove `autoprefixer` |

Remove every `@apply … !important` in CSS — v4 rejects it.

## Phase 5 — Remove dev mock user + harden auth

Align to the reference (B7 used `D:/source/b8-0.0.2/src/{main.ts,models/user.ts}`).

`src/models/user.ts`:
- `token: sessionStorage.getItem('token') || ''` — drop the `import.meta.env.DEV ? 'mock-dev-token' : ''` fallback.
- Add `isTokenExpiredLocally()` (local JWT `exp` check; non-JWT → `false`).
- Add `handleAuthFailure()` (dedup flag + toast + `logout()` + `window.location.hash = '/login'`).
- Cold-start cleanup: `if (isTokenExpiredLocally()) logout()`.
- Export `handleAuthFailure`, `isTokenExpiredLocally`.

`src/main.ts`:
- `runtime.hook('onRouterCreated', …)` guard: before each route, if token locally expired → `handleAuthFailure()`.
- On `401` (only when a token already existed, to avoid mis-flagging the login call itself) → `handleAuthFailure()`.

Three-layer "not-logged-in → login" defense:
1. **No token** (mock removed) → `plugin-access` route guard redirects.
2. **Token locally expired** (JWT) → `onRouterCreated` guard.
3. **API 401** → response hook → `handleAuthFailure`.

## Phase 6 — Build-verify OUTSIDE the monorepo

⚠️ **Never verify in `apps/<App>` in place.** pnpm detects the monorepo workspace and reuses its store — it links `boe`/`@boe/cli` from local `packages/` instead of the published registry, so the test passes for the wrong reason and hides real breakage.

```bash
# 1. Clone the app's remote to a sibling of the reference standalone
git clone --branch <branch> <repo-url> D:/source/fp/<repo-name>
cd D:/source/fp/<repo-name>

# 2. Overlay the changed files from apps/<App>
#    (package.json, .npmrc, tailwind.*, postcss.config.js, App.vue,
#     common.css, user.ts, main.ts, …)

# 3. Install + build
pnpm install
pnpm build    # must succeed end-to-end
```

Confirm `boe` came from the registry (has an `integrity` hash, not a `link:`/`path:` to local `packages/`):

```bash
grep -A1 "boe@0" pnpm-lock.yaml   # expect: resolution: { integrity: sha512-… }
```

## Phase 7 — Commit + push the standalone

```bash
# Logical commits, e.g.:
git commit -m "chore: 解耦为独立仓库 + tailwind v4 升级"
git commit -m "feat(auth): 移除 dev mock token，未登录/失效统一跳登录页"
git push origin <branch>
```

**Order matters**: the standalone must be committed & pushed **before** Phase 8 removes the submodule, or the only copy of the changes dies with the submodule's working tree.

## Phase 8 — Remove the app from the monorepo

```bash
cd <monorepo-root>
git submodule deinit   -f apps/<App>
git rm -f apps/<App>                       # removes gitlink + .gitmodules entry
# delete leftover metadata (rm not on Windows → use PowerShell Remove-Item)
Remove-Item -Recurse -Force .git/modules/apps/<App>
```

Then edit:
- `pnpm-workspace.yaml` — drop `  - apps/<App>`
- root `package.json` — drop `build:<app>` / `dev:<app>` convenience scripts

Commit + push the monorepo.

## Common Pitfalls

| Pitfall | Symptom | Fix |
|---|---|---|
| Verifying install in-place (`apps/<App>`) | `boe` linked from local `packages/`, build "passes" but is wrong | Always verify in a clone **outside** the monorepo |
| `@apply` in a non-entry CSS file | `Cannot apply unknown utility class 'rounded-lg'` | Add `@reference "tailwindcss";` at top of that file |
| `@apply … !important` | `Cannot apply unknown utility class '!important'` | Remove `!important` (v4 dropped this syntax) |
| Missing preprocessor dep | `Preprocessor dependency "less" not found` | Add `less`/`stylus` devDep (audit `<style lang=…>`) |
| tailwind scanning monorepo paths | Plugin utility classes missing in standalone build | `content` → `./node_modules/@boe/plugin-*/dist/**` |
| Trusting monorepo `boe` for plugin bundling | Standalone missing a plugin at runtime | Verify the **published** `preset-buildin` (lockfile), not `packages/` source |
| Windows file lock during `git rm` submodule | `fatal: could not remove 'apps/<App>'`; index silently **not** updated | Kill the dev server holding the dir, then re-run `git rm` |
| Removing submodule before pushing standalone | Local-only changes lost with the working tree | Phase 7 (push) **before** Phase 8 (remove) |
| `@boe/cli` version from an old reference | Reference pins a stale CLI | Re-check `npm view @boe/cli version` against the registry |

## Reference artifacts (B7 run)

- Standalone result: `D:/source/fp/ai-fps-b7-mdl-web` (branch `dev`)
- Structural reference: `D:/source/fp/ai-fps-b20-acc-web` (tailwind v4, deps shape)
- Auth reference: `D:/source/b8-0.0.2/src/{main.ts, models/user.ts}`
