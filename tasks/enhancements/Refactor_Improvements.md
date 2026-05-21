# Refactor Improvements — Backlog

**Status:** Backlog (opportunities identified 2026-05-21)  
**Purpose:** Improve maintainability, reduce duplication, and make the codebase easier to extend without changing product behavior.

Related: [Performance_Improvements.md](./Performance_Improvements.md) · Completed prior work: [Refactor_Spec.md](../completed/Refactor_Spec.md)

---

## Summary

The generator architecture is sound (`runPluginBuild`, per-plugin modules, shared `@shared/types`, Vitest on core paths). Remaining pain is concentrated in **large monolithic files**, **duplicated utilities**, **inconsistent module style**, and **build orchestration** that has outgrown a single IPC handler.

---

## High priority

### 1. Split `buildHandlers.ts` (~890 lines)

**Problem:** `electron/ipc/handlers/buildHandlers.ts` mixes orchestration, version-header stamping, and many plugin-specific code paths (generated YAML plugins vs copy-only bundles vs WorldGuard file copies).

**Proposal:**

- Introduce small **emitters** per plugin or plugin group, e.g. `emitRunPluginBuild(type)`, `emitPlaceholderApiBundle()`, `emitWorldGuardRegions()`, `emitLuckPermsCopy()`.
- Keep `registerBuildHandlers` as: validate inputs → load profile → run selected emitters → aggregate warnings → save profile + build report.
- Share helpers: `versionForEmit` / `persistGeneratorVersion`, `buildContextBase`, dual-write (flat + `buildDir`).

**Files:** `electron/ipc/handlers/buildHandlers.ts`, new `electron/build/emitters/` (or `electron/ipc/handlers/build/`).

**Acceptance:** Handler file shrinks to orchestration only; each emitter unit-testable in isolation; no behavior change on golden build output.

---

### 2. Split `aaGenerator.ts` (~1,200 lines)

**Problem:** Single module owns AA Commands, exploration Custom tiers, `structures_found` rollup, per-family structure Custom, milestone reward overlay, and `mergeAAConfig`.

**Proposal:**

| Module | Responsibility |
|--------|----------------|
| `aaCommands.ts` | `generateAACommands`, command id / display name helpers |
| `aaCustomExploration.ts` | Villages, regions, hearts, nether, nerves, `total_discovered` |
| `aaCustomStructures.ts` | Per-family tiers, `structures_found`, `structureTypeToSingularTitle` |
| `aaMerge.ts` | `mergeAAConfig`, legend alert append |
| `aaGenerator.ts` | Thin facade re-exporting public API |

**Files:** `electron/aaGenerator.ts` → split; update `electron/aaGenerator.test.ts` imports.

**Acceptance:** Existing tests pass without logic changes; imports from `aaGenerator` remain stable via re-exports.

---

### 3. Split large React screens

**Problem:** UI logic, data fetching, filtering, and forms live in very large components.

| File | ~Lines | Split ideas |
|------|--------|-------------|
| `src/screens/DropTableEditorScreen.tsx` | 1,000+ | `useDropTableEditor`, `DropTableItemList`, `DropTableOverridePanel`, `DropTableMetaForm` |
| `src/screens/CrateEditorScreen.tsx` | large | Prize editor, template preview, library picker hooks |
| `src/screens/BuildScreen.tsx` | large | Plugin toggles panel, build report panel, path overrides |

**Acceptance:** No UX regression; smaller re-render surfaces; shared hooks covered by tests where logic is non-trivial.

---

### 4. Unify duplicated utilities

**Problem:**

- `normalizeItemId` duplicated in `src/screens/DropTableEditorScreen.tsx` and `electron/dropTableNormalize.ts`.
- Region counting overlaps between `src/utils/regionStats.ts` (display breakdown) and `electron/utils/regionStats.ts` (build/TAB counts).

**Proposal:**

- Export `normalizeItemId` from `electron/dropTableNormalize.ts` (or `electron/shared/itemIds.ts`) and consume from renderer via a thin `src/utils/itemIds.ts` re-export if needed for bundling.
- Extract a **single counting core** (e.g. `countRegionsByKind`, structure breakdown) in `electron/shared/regionCounts.ts`; renderer maps to display shape; main process maps to `BuildReportRegionCounts`.

**Acceptance:** One implementation per concern; tests for shared module; renderer and electron stats stay consistent.

---

### 5. Extend `runPluginBuild` pattern to all build outputs

**Problem:** AA, CE, TAB, LM, LMCD, MC, CW use `electron/build/buildPluginConfig.ts` → `runPluginBuild`. DiscordSRV, Essentials, BookGUI, CrazyCrates, PlaceholderAPI, WorldGuard, etc. are inline in `buildHandlers.ts`.

**Proposal:** Register copy/generate plugins in the same pipeline (validate → optional diff → header → write paths) where applicable.

**Acceptance:** New plugins add one emitter + optional `PluginType` extension, not a new 80-line block in the handler.

---

## Medium priority

### 6. Consistent module style in `electron/`

**Problem:** Many files mix `import type` with `require()` and `module.exports`, which obscures exports and blocks static analysis.

**Proposal:** Standardize on TypeScript `import`/`export` compiled to CommonJS (already `tsconfig.electron.json`), or document and enforce one pattern via lint rule.

**Files:** Widespread; start with `buildPluginConfig.ts`, generators, IPC handlers.

---

### 7. Extract shared CE / AA discover-once helpers

**Problem:** `ceGenerator.ts` and `aaGenerator.ts` both encode discover command ids, display names, and structure vs exploration branching.

**Proposal:** `electron/shared/discoverRegion.ts` with `getAACommandId(region)`, `formatDiscoverDisplayName(region)`, shared guards (`startRegion`, `discover.method`).

---

### 8. Modularize `tabGenerator.ts`

**Problem:** ~500+ lines covering header/footer, overworld/nether scoreboards, structures section, top explorers, owned conditions.

**Proposal:** `tabStructures.ts`, `tabScoreboards.ts`, `tabConditions.ts` with `generateOwnedTABSections` as composer.

---

### 9. Document or narrow LM customdrops merge ownership

**Problem:** `allLibraryTableNames()` removes every library table key from base `customdrops.yml`, including tables not assigned to the current server.

**Proposal:** Either document as intentional “library is source of truth” or scope deletes to server-assigned tables only.

**Files:** `electron/dropTableResolve.ts`, `electron/build/buildPluginConfig.ts` (`lmcd` case).

---

### 10. Build failure semantics

**Problem:** First plugin failure returns early; partial files may already exist on disk.

**Proposal:** Define policy: transactional build dir (write to temp, rename on success) vs continue-with-errors report vs rollback.

**Files:** `buildHandlers.ts`, `storage.ts` (`ensureBuildDirectory`).

---

## Lower priority

- **Plugin folder compare UI:** Split `PluginFolderCompareScreen.tsx` if it grows further.
- **IPC handler index:** `electron/ipc/index.ts` — keep registration table-driven.
- **Milestone / crate / drop-table library handlers:** Already separated; only refactor if adding cross-cutting validation.

---

## Testing gaps to close during refactors

| Area | Suggestion |
|------|------------|
| `buildHandlers` / emitters | Integration test with mocked FS for one full build |
| `lmCustomDropsGenerator` | Unit tests for merge + empty table omission |
| Emitter registry | Snapshot or golden-file tests per plugin type |

---

## Suggested implementation order

1. Shared utilities (`normalizeItemId`, region counts) — low risk.  
2. `buildHandlers` emitter extraction — highest daily-dev friction.  
3. `aaGenerator` split — when touching AA/structures/milestones.  
4. React screen splits — incremental per screen.  
5. `runPluginBuild` extension — as new plugins are added.

---

## References

- `electron/ipc/handlers/buildHandlers.ts`
- `electron/build/buildPluginConfig.ts`
- `electron/aaGenerator.ts`, `electron/ceGenerator.ts`, `electron/tabGenerator.ts`
- `src/screens/DropTableEditorScreen.tsx`, `src/screens/BuildScreen.tsx`
- `tasks/completed/Refactor_Spec.md` (completed 2026-03-08)
