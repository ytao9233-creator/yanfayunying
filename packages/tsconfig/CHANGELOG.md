# @boe/tsconfig

## 0.1.0

### Minor Changes

- Unify all framework packages to a single aligned release. Includes:
  - runtime: hash router mode support (`config.router.mode`)
  - plugin-model: global state instead of module singleton (fixes multi-instance/HMR registry pollution)
  - preset-buildin: register plugin-icon & plugin-tiny-ui; discover `@boe/plugin-*` recursively under `node_modules/@boe`
  - plugin-icon/plugin-track: copy assets/pages into dist via tsup `onSuccess`; fix dist resource paths
  - plugin-tiny-ui: import dropdown components in collapsed layout Menu (resolve unresolved-component warnings)
