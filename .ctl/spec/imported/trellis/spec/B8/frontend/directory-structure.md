# Directory Structure

> How B8 frontend code is organized.

---

## Overview

B8 is a git submodule at `apps/B8/` within the all-in-boe monorepo (GitLab repo: ai-fps-b8-array). Business code lives in `src/modules/`. Framework configuration files are at `src/` root.

---

## Directory Layout

```
apps/B8/                            # Git submodule (independent repo)
├── Dockerfile                      # Per-app Docker build
├── boe.config.ts                   # Build-time config
├── package.json                    # catalog: + workspace:* refs
├── vite.config.ts                  # Server proxy + optimizeDeps only
├── tsconfig.json                   # # alias, .boe/ paths
├── tailwind.config.ts              # important: true
├── index.html                      # SPA entry
├── postcss.config.js               # PostCSS with tailwind + autoprefixer
├── public/
│   ├── favicon.png
│   └── assets/
├── assets/
│   └── logo.png
├── src/
│   ├── App.vue
│   ├── boe-entry.ts                # import '.boe/entry.ts'
│   ├── main.ts                     # defineRuntimeConfig
│   ├── routes.config.ts            # layoutRoutes array
│   ├── layout/                     # Framework layouts
│   │   ├── index.ts
│   │   ├── MainLayout.vue
│   │   ├── LoginLayout.vue
│   │   └── CustomLayout.vue
│   ├── models/                     # Required: user.ts + menu.ts
│   │   ├── user.ts
│   │   └── menu.ts
│   ├── modules/                    # Business code (team-owned)
│   │   ├── dashboard/
│   │   ├── demand/
│   │   ├── monitoring/
│   │   ├── production-data/
│   │   ├── production-plan/
│   │   ├── setting/
│   │   ├── task-list/
│   │   └── common/
│   ├── styles/
│   │   └── common.css
│   ├── mock/                       # Mock data
│   └── .boe/                       # Generated (gitignored)
```

---

## Module Organization

Business modules in `src/modules/` follow the route path convention:
- Route path `/demand/sales` → `src/modules/demand/pages/sales.vue`
- If path ≠ filename, use explicit `component` in routes.config.ts

Standard module internal structure:
```
production-data/
├── api/            # API request functions
├── components/     # Module-scoped components
├── pages/          # Page components (route targets)
├── presenters/     # Presenter logic (MVP pattern)
├── types/          # TypeScript type definitions
├── utils/          # Module-scoped utilities
└── workers/        # Web Workers
```

Not all modules have every subdirectory — simpler modules like `setting/` may only contain `pages/`.

---

## Naming Conventions

- Module directories: kebab-case (`production-data/`)
- Page files: kebab-case (`wip-distribution.vue`)
- Route paths: kebab-case, match module directory names
- Layout files: PascalCase (`MainLayout.vue`)

---

## Key Differences from Other Apps

- B8 has a **tab-panel-visibility** feature — see `tab-panel-visibility.md` spec for details on how tabs control panel display states.
- B8 is at `apps/B8/`, GitLab repo: `ai-fps-b8-array`.
- B8 does **not** have a `material/` module (unlike B20).
- B8's `public/` contains `favicon.png` and `assets/` subdirectory (no top-level `logo.png`).
