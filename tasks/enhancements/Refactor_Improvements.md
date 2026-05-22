# Refactor Improvements — Backlog

**Status:** Backlog (opportunities identified 2026-05-21; items 1–5 completed 2026-05-22)  
**Purpose:** Improve maintainability, reduce duplication, and make the codebase easier to extend without changing product behavior.

Related: [Performance_Improvements.md](./Performance_Improvements.md) · Completed prior work: [Refactor_Spec.md](../completed/Refactor_Spec.md)

---

## Summary

The generator architecture is sound (`runPluginBuild`, per-plugin modules, shared `@shared/types`, Vitest on core paths). Remaining pain is concentrated in **`tabGenerator`**, **duplicated utilities**, and **inconsistent module style**. Build IPC, AA generation, and the three largest React screens have been split into focused modules (see completed items 1–3).

---

## Completed

### 1. Split `buildHandlers.ts` — done (2026-05-22, `ceed920`)

**Shipped:**

- `electron/ipc/handlers/buildHandlers.ts` (~240 lines) — validate inputs → run selected emitters → report + profile save only.
- `electron/build/emitters/` — per-plugin emitters (`emitRunPluginBuild`, `emitDiscordSrv`, `emitEssentials`, `emitBookGui`, `emitGriefPrevention`, `emitCrazyCrates`, `emitLuckPermsCopy`, `emitPlaceholderApiBundle`, `emitWorldGuardRegions` / nether).
- Shared: `buildEmitContext.ts` (`versionForEmit`, `persistGeneratorVersion`, `buildContextBase`), `buildHandlerInputs.ts`, `dualWrite.ts`.
- Validation helpers: `mcValidation.ts`, `discordSrvValidation.ts`, `worldGuardValidation.ts`.

**Tests added (opt-in via `npm run test:run`):**

- `buildEmitContext.test.ts` — version bump vs test build.
- `dualWrite.test.ts` — flat vs propagate writes.
- `emitters/emitterValidation.test.ts` — MC / Discord / WorldGuard guard rails.
- `luckPermsEmitter.test.ts` — copy layout smoke test (flat + propagate).

**Acceptance:** Handler is orchestration-only; emitters isolated; behavior unchanged (golden build diff still recommended before release).

### 2. Split `aaGenerator.ts` — done (2026-05-22)

**Shipped:**

- `electron/aaGenerator.ts` (~33 lines) — facade re-exporting public API; `require('../aaGenerator')` and `./aaGenerator` imports unchanged.
- `electron/aaCommands.ts` (~184 lines) — `generateAACommands`, `generateCommandId`, `generateDisplayName`.
- `electron/aaCustomExploration.ts` (~460 lines) — exploration Custom tiers, `total_discovered`, `generateAACustom` orchestration, tier templates / `calculateTiers`.
- `electron/aaCustomStructures.ts` (~354 lines) — `structures_found`, per-family structure Custom, `structureTypeToSingularTitle`.
- `electron/aaMerge.ts` (~133 lines) — `mergeAAConfig`, legend alerts, milestone reward overlay helpers (`aaRewardFromSlot`, `applyMilestoneRewardToEntry`).

**Tests:** Existing `electron/aaGenerator.test.ts` unchanged (36 tests); all pass via `npm run test:run`.

**Acceptance:** Logic unchanged; stable facade; `rewardDisplayFromCeExecuteLine` now correctly re-exported from `shared/ceRewardTokens`.

### 3. Split large React screens — done (2026-05-22)

**Shipped:**

| Screen | Facade | Hook / utils | Panels |
|--------|--------|--------------|--------|
| `DropTableEditorScreen.tsx` (~35) | `dropTableEditor/` | `useDropTableEditor`, `dropTableEditorUtils` | `DropTableMetaForm`, `DropTableItemList`, `DropTableOverridePanel` |
| `CrateEditorScreen.tsx` (~37) | `crateEditor/` | `useCrateEditor`, `crateEditorUtils` | `CrateMetaForm`, `CrateEditorModals`, `CrateItemPicker`, `CratePrizeList` |
| `BuildScreen.tsx` (~30) | `buildScreen/` | `useBuildScreen`, `buildScreenConstants` | `BuildPluginTogglesPanel`, `BuildPathOverridesPanel`, `BuildOutputPanel`, `BuildReportPanel` |

**Tests:** `dropTableEditorUtils.test.ts` (7), `crateEditorUtils.test.ts` (9), `buildScreenConstants.test.ts` (3).

**Acceptance:** No UX regression; screen files are composition-only; hooks hold state and IPC.

### 4. Unify duplicated utilities — done (2026-05-22)

**Shipped:**

- `electron/shared/itemIds.ts` — canonical `normalizeItemId`; `electron/dropTableNormalize.ts` and `src/utils/itemIds.ts` re-export.
- Renderer/editor imports: `dropTableEditorUtils`, `crateEditorUtils`, `MilestoneRewardItemsEditor`, `lmCustomDropsGenerator` use shared module (no local copies).
- `electron/shared/regionCounts.ts` — single-pass `tallyRegions()` with mappers for build report (`computeRegionStats`), TAB (`computeRegionCounts`), UI (`computeRegionDisplayStats`), and AA (`countRegionsByKind`).
- `electron/utils/regionStats.ts` and `src/utils/regionStats.ts` — thin re-exports; `aaCustomExploration` uses shared `countRegionsByKind`.

**Tests:** `electron/shared/itemIds.test.ts`, `electron/shared/regionCounts.test.ts`; existing `regionStats` tests unchanged (246 total via `npm run test:run`).

**Acceptance:** One implementation per concern; renderer and electron stats stay consistent.

### 5. Extend `runPluginBuild` pattern to all build outputs — done (2026-05-22)

**Shipped:**

- `electron/build/emitPipeline.ts` — shared versioned emit session (`beginVersionedEmit`, `prependHeader`, `writeVersionedText` / `writeVersionedTexts`, `copyVersionedArtifact`, `runVersionedEmit`, `flatArtifactName`).
- `runPluginBuild` uses `writeTextDual` + `PLUGIN_OUTPUT_RELATIVE` (same dual-write path as copy emitters); CE event fragments use the same helper.
- Copy/bundle emitters refactored to thin `runVersionedEmit` wrappers: DiscordSRV, Essentials, GriefPrevention, CrazyCrates, PlaceholderAPI, WorldGuard (overworld/nether), LuckPerms; BookGUI uses pipeline header helpers (outDir-only book writes unchanged).

**Tests:** `emitPipeline.test.ts`; existing `dualWrite`, `luckPermsEmitter`, `emitterValidation` tests updated/passing.

**Acceptance:** New copy plugins add a short emitter + `GeneratorVersionKey`; header and dual-write live in one pipeline module.

---

## High priority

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

| Area | Suggestion | Status |
|------|------------|--------|
| `buildHandlers` / emitters | Integration test with mocked FS for one full build | Open |
| `buildHandlers` / emitters | Validation, `dualWrite`, LuckPerms layout unit tests | Done (2026-05-22) |
| `lmCustomDropsGenerator` | Unit tests for merge + empty table omission | Open |
| Emitter registry | Snapshot or golden-file tests per plugin type | Open |

---

## Suggested implementation order

1. Shared utilities (`normalizeItemId`, region counts) — low risk.  
2. ~~`buildHandlers` emitter extraction~~ — **done** (2026-05-22).  
3. ~~`aaGenerator` split~~ — **done** (2026-05-22).  
4. ~~React screen splits~~ — **done** (2026-05-22).  
5. `runPluginBuild` extension — as new plugins are added.

---

## References

- `electron/ipc/handlers/buildHandlers.ts` (orchestration)
- `electron/build/emitters/` (per-plugin build emitters)
- `electron/build/buildEmitContext.ts`, `electron/build/dualWrite.ts`
- `electron/build/buildPluginConfig.ts`
- `electron/aaGenerator.ts` (facade), `electron/aaCommands.ts`, `electron/aaCustomExploration.ts`, `electron/aaCustomStructures.ts`, `electron/aaMerge.ts`
- `electron/ceGenerator.ts`, `electron/tabGenerator.ts`
- `src/screens/DropTableEditorScreen.tsx`, `src/screens/BuildScreen.tsx`
- `tasks/completed/Refactor_Spec.md` (completed 2026-03-08)
