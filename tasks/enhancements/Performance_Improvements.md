# Performance Improvements — Backlog

**Status:** Backlog (opportunities identified 2026-05-21)  
**Purpose:** Reduce main-process blocking, redundant I/O, and UI jank without changing generated config semantics.

Related: [Refactor_Improvements.md](./Refactor_Improvements.md) · [Refactor_Improvements_High_Priority_Spec.md](../completed/Refactor_Improvements_High_Priority_Spec.md) (completed)

---

## Summary

Build and compare flows are **CPU- and I/O-bound on the Electron main thread**: synchronous file reads/writes, repeated JSON/YAML parsing, and full-config deep equality. Profile and catalog sizes are modest today; these improvements matter as regions, `all.json`, and bundled trees grow.

---

## High priority

### 1. Build session cache (bundled data + libraries) — done (2026-05-22)

**Problem:** A single build may load the same data multiple times:

| Resource | Example call sites |
|----------|-------------------|
| `all.json` | `buildPluginConfig` (`lmcd`), `dropTableResolve`, `dropTableLibraryHandlers`, crate generation |
| Drop table library | `resolveDropTablesForServer`, `allLibraryTableNames` |
| Milestone rewards library | `resolveMilestoneRewardsForServer` (AA path) |

**Proposal:** Introduce a `BuildSession` (or context object) created at start of `build-configs`:

```ts
interface BuildSession {
  itemIndex: ItemIndexEntry[]
  itemIndexWarnings: string[]
  dropTableLibrary: DropTableLibraryEntry[]
  milestoneLibrary: MilestoneRewardsLibraryEntry[] // if needed
}
```

Pass `session` into resolvers and `buildPluginContent`; load each source **once** per build.

**Files:** `buildSession.ts`, `buildEmitContext.ts`, `buildPluginConfig.ts`, `dropTableResolve.ts`, `milestoneRewardsResolve.ts`, `crateYamlFromTemplate.ts`, `crazyCratesEmitter.ts`.

**Expected gain:** Fewer disk reads and JSON parses; predictable latency as libraries grow.

**Acceptance:** One read per resource per build; warnings aggregated unchanged.

**Implementation:** `createBuildSession()` runs once in `createBuildEmitContext()`; `ctx.buildSession` passed to plugin builds and CrazyCrates crate templates. Resolvers accept optional `session` for non-build callers (unchanged load-on-demand).

---

### 2. Async file I/O for copy-heavy build steps

**Problem:** `readFileSync` / `writeFileSync` / `copyFileSync` block the main process. Worst cases:

- **PlaceholderAPI:** loop over every bundled relative path — read YAML, prepend header, write to `outDir` and `buildDir` (2× writes per file).
- **BookGUI:** read every guide `.yml`, substitute, write.
- **CrazyCrates / LuckPerms / WG:** binary and tree copies.

**Proposal:**

- Use `fs.promises` (`readFile`, `writeFile`, `copyFile`, `mkdir`).
- Run **independent** file operations with `Promise.all` (per-plugin batches).
- Keep YAML **generation** on main thread initially; move to worker only if profiling shows parse/stringify dominates.

**Files:** `buildHandlers.ts`, new `electron/build/fileEmitters.ts`.

**Expected gain:** UI remains responsive during large bundle copies; better overlap on multi-file plugins.

**Acceptance:** Same output bytes as sync path; build report timing improves on PlaceholderAPI-heavy runs.

---

### 3. Diff validation: parse once, compare smarter

**Problem:** For each validated plugin (`aa`, `ce`, `tab`, `lm`, `lmcd`):

1. `readFileSync` template from disk  
2. `yaml.parse` original + generated (full document)  
3. Custom `deepEqual` over entire cleaned trees  

Large TAB/AA configs make this O(size) twice per plugin.

**Proposals (incremental):**

| Step | Change |
|------|--------|
| A | Cache parsed **template** per `configPath` within a build (path → AST/JS object). |
| B | Compare only **non-owned** subtrees (already stripped); avoid walking owned keys twice. |
| C | Fast reject: `JSON.stringify(cleaned)` hash compare before `deepEqual` when no diff detail needed. |
| D | Replace custom `deepEqual` with `fast-deep-equal` for equality; keep path reporter only on failure. |

**Files:** `electron/diffValidator.ts`, `electron/build/buildPluginConfig.ts` (`validatePluginDiff`).

**Acceptance:** Validation result unchanged on existing test fixtures; measurable reduction in build time for full plugin set.

---

## Medium priority

### 4. Dual-write deduplication (flat + build artifact)

**Problem:** `runPluginBuild` and several handlers write identical content to `outputPath` and `buildPath` sequentially.

**Proposal:** Write once to build dir; hard link or copy file to flat path if same filesystem; or stream to both via single buffer in memory for small files.

**Files:** `buildPluginConfig.ts`, `getPluginOutputPaths` in `configPathResolver.ts`.

---

### 5. Plugin folder compare: lazy diff

**Problem:** `comparePmPluginFolders` reads files up to 6MB each and builds unified diffs for all entries synchronously.

**Proposal:**

- Phase 1: Compare normalized content hash; mark identical/different without diff text.  
- Phase 2: Generate `createTwoFilesPatch` only when UI requests detail for that row.

**Files:** `electron/utils/comparePmPluginFolders.ts`, `src/screens/PluginFolderCompareScreen.tsx`.

---

### 6. Renderer: virtualize large item catalogs

**Problem:** Drop Table Editor loads full `all.json` into React state; filtering thousands of rows can cause layout thrash if lists are not windowed.

**Proposal:** Confirm list rendering uses virtualization (`LIST_ROW_HEIGHT` / overscan in `DropTableEditorScreen.tsx`); if not, adopt `@tanstack/react-virtual` or Mantine-compatible windowing for search results.

**Files:** `src/screens/DropTableEditorScreen.tsx`, IPC `list-item-index` payload size.

---

### 7. `importRegionsMeta` / large profiles

**Problem:** Whole `profile.json` read/write on every save; region arrays can grow large.

**Proposal (future):** Profile only if needed — compress region storage, lazy-load regions for UI, or incremental save for import-only updates.

**Files:** `electron/storage.ts`, `electron/regionParser.ts`.

---

## Lower priority

### 8. YAML stringify/parse options

**Problem:** Multiple code paths use `yaml` with slightly different options.

**Proposal:** Centralize hot-path parse/stringify via `electron/utils/yamlOptions.ts` (already exists) everywhere in build pipeline to avoid duplicate work and inconsistent round-trips.

---

### 9. Worker thread for full build (optional)

**Problem:** Entire build runs on main thread even after async I/O.

**Proposal:** `worker_threads` job that receives profile snapshot + inputs, returns artifacts + report; main thread only for IPC. Higher complexity — only if builds exceed ~2–5s regularly.

---

### 10. Electron dev: avoid redundant `build:electron`

**Problem:** Developer friction, not runtime — document when `build:electron` is required vs HMR for renderer only.

**Note:** Operational, not code change.

---

## Measurement suggestions

Before/after each change, record on a representative server profile:

| Metric | How |
|--------|-----|
| Full build wall time | Log `Date.now()` at start/end of `build-configs` |
| Per-plugin phase | Optional spans around each emitter |
| Main-thread block | Electron `performance` or DevTools timeline during build |
| Compare folder | Time to load compare screen with N files |

Store sample profile id and plugin flags in enhancement PR description.

---

## Suggested implementation order

1. ~~**Build session cache**~~ — done.  
2. **Async copy loops** (PlaceholderAPI, BookGUI) — user-visible responsiveness.  
3. **Diff validator parse cache + hash fast path** — scales with config size.  
4. **Lazy compare diffs** — when using compare UI on large trees.  
5. **Virtualization audit** — when `all.json` row count increases.

---

## Out of scope (by design)

- Changing generator output semantics for speed (e.g. skipping diff validation in production builds) without explicit user opt-in.  
- Moving profile data to a database — unless product requires multi-GB profiles.  
- Parallelizing **dependent** plugins (CE after AA command ids) — order may matter for warnings only, not correctness.

---

## References

- `electron/ipc/handlers/buildHandlers.ts` — sync I/O hot path  
- `electron/build/buildPluginConfig.ts` — `runPluginBuild`, validation  
- `electron/diffValidator.ts` — `deepEqual`, per-plugin validators  
- `electron/dropTableResolve.ts`, `electron/itemIndex.ts` — repeated loads  
- `electron/utils/comparePmPluginFolders.ts` — compare reads  
- `src/screens/DropTableEditorScreen.tsx` — catalog UI
