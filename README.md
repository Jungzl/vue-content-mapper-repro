# vue-content-mapper-repro

Minimal reproduction for duplicate generic-component helper declarations emitted with `@vue/content-mapper`.

Each `<script setup generic="...">` SFC gets its own copy of the `__VLS_PrettifyGlobal` helper namespace (about 3.1 KB per component) in its declaration output. When declarations are bundled into one entry, `rolldown-plugin-dts` keeps every copy and only renames colliding namespaces (`__VLS_PrettifyGlobal`, `__VLS_PrettifyGlobal$1`, ...), even when the helper bodies are identical.

## Versions

- Node 20.19+ / 22.12+ (tested on Node 26.15.1)
- pnpm 12.31.0
- `@vue/content-mapper`: `4.0.0-alpha.20`
- `typescript`: `npm:typescript@7.1.2`
- `tsdown`: `0.23.13` (uses `rolldown-plugin-dts@0.31.3`)
- `vue`: `3.5.48`

## Run

```sh
pnpm install
pnpm repro
```

`pnpm repro` runs three steps:

1. `scripts/emit-raw.mjs`: directly calls the TypeScript 7.1 declaration emitter with the content mapper, without any bundler. Each `.vue` file's raw declaration is about 4 KB and already contains one full `__VLS_PrettifyGlobal` namespace (with the `FtExtraIn` / `FtTakeForms` / `FtRest` / ... fallthrough helper types).
2. `tsdown`: `dtsOnly` build of the two-component entry using `generator: 'tsgo'` and the `@vue/content-mapper` content mapper.
3. `scripts/analyze.mjs`: counts `__VLS_PrettifyGlobal` namespaces in `dist/index.d.ts`, normalizes only the `$N` suffix, and reports duplicates.

## Actual output

```text
src/GenericList.vue -> GenericList.d.vue.ts: 4045 bytes, 1 __VLS_PrettifyGlobal namespace(s)
src/GenericSelect.vue -> GenericSelect.d.vue.ts: 4055 bytes, 1 __VLS_PrettifyGlobal namespace(s)
ℹ tsdown v0.23.13 powered by rolldown v1.6.0
ℹ config file: D:\Projects\vue-content-mapper-repro\tsdown.config.ts
ℹ entry: ./src/index.ts
ℹ tsconfig: tsconfig.json
ℹ Build start
ℹ Cleaning 2 files
ℹ Emit types with typescript@7.1.2
ℹ dist\index.d.ts  7.41 kB │ gzip: 1.34 kB
ℹ 1 files, total: 7.41 kB
✔ Build complete in 433ms

dist/index.d.ts: 7412 bytes
__VLS_PrettifyGlobal namespaces: 2
unique namespaces after normalizing $N: 1
helper namespace bytes: 6208 (keep one per variant: 3100, redundant: 3108)
  2x copy (3100 B normalized each, 6208 B total): declare namespace __VLS_PrettifyGlobal$1 {
=> duplicated helper namespaces detected
```

Every additional component with the same generic signature adds another ~3.1 KB copy to the bundled declaration file. For example, 10 components produce about 28 KB of redundant helper bytes (9 extra copies), 50 components about 152 KB, and 100 components about 307 KB, before gzip.

## Notes

- Both components intentionally use the same `generic="T"` signature so the emitted helper namespaces are identical. With different generic signatures the helper bodies differ (for example `generic="T"` vs `generic="Item extends Record<string, unknown>"` or `generic="T = string"`), so a generic dedupe can only merge copies for the same generic signature, or content-mapper needs to emit shared/parameterized helper types instead of repeating them per file.
- `dist/index.d.ts` is generated output; run `pnpm repro` to regenerate it.
- The raw per-file emission in `scripts/emit-raw.mjs` uses the TypeScript 7.1 `typescript/async` declaration API directly, isolating `@vue/content-mapper` output from bundling.

## Files

- `src/GenericList.vue`, `src/GenericSelect.vue`: two minimal generic SFCs
- `src/index.ts`: entry exporting both
- `tsconfig.json`: configures `@vue/content-mapper` as a `contentMapper` for `.vue`
- `tsdown.config.ts`: TS7 `tsgo` declaration-only build
- `scripts/emit-raw.mjs`: raw per-file declaration emission via TypeScript 7.1 API
- `scripts/analyze.mjs`: duplicate helper namespace analyzer
