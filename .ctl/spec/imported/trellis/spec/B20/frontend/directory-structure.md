# Directory Structure

> How B20 frontend code is organized.

---

## Overview

B20 is a git submodule at `apps/B20/` within the all-in-boe monorepo (GitLab repo: ai-fps-b20-acc). Business code lives in `src/modules/`. Framework configuration files are at `src/` root. B20 has the most complete route configuration among all apps and serves as the reference implementation.

---

## Directory Layout

```
apps/B20/                           # Git submodule (independent repo)
├── Dockerfile                      # Per-app Docker build
├── boe.config.ts                   # Build-time config
├── package.json                    # catalog: + workspace:* refs
├── vite.config.ts                  # Server proxy + optimizeDeps only
├── tsconfig.json                   # # alias, .boe/ paths
├── tailwind.config.ts              # important: true
├── index.html                      # SPA entry
├── postcss.config.js               # PostCSS with tailwind + autoprefixer
├── .env.development                # Dev environment variables
├── .env.production                 # Prod environment variables
├── public/
│   ├── logo.png
│   └── img/
│       └── avatar.png
├── assets/
│   ├── logo.png
│   └── B20FP智能排产系统操作手册V1.0.pdf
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
│   │   ├── material/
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

- B20 has the **most complete route configuration** among all apps — use B20's `routes.config.ts` as the reference when adding routes to other apps.
- B20 is at `apps/B20/`, GitLab repo: `ai-fps-b20-acc`.
- B20 also serves as a submodule on the `b7_dev` branch.
- B20 has a `material/` module (absent in B8).
- B20's `public/` has a top-level `logo.png` plus `img/avatar.png` (B8 uses `public/assets/` instead).
- B20 has `.env.development` and `.env.production` files at app root.
