# Refactor Improvements — High Priority (Completed)

**Status: Completed**  
*Shipped 2026-05-22 (items 1–5). Last reviewed against codebase: 2026-05-22.*

## Purpose

Improve maintainability, reduce duplication, and make the codebase easier to extend without changing product behavior. This spec records the **high-priority** refactor backlog items that were completed in May 2026.

Ongoing medium- and lower-priority work remains in [Refactor_Improvements.md](../enhancements/Refactor_Improvements.md).

Related: [Refactor_Spec.md](./Refactor_Spec.md) (2026-03-08) · [Performance_Improvements.md](../enhancements/Performance_Improvements.md)

---

## Summary

Five high-priority items shipped:

1. **Build handlers** — orchestration-only `buildHandlers.ts`; per-plugin emitters under `electron/build/emitters/`.
2. **AA generator** — facade + `aaCommands`, `aaCustomExploration`, `aaCustomStructures`, `aaMerge`.
3. **React screens** — Drop Table, Crate, and Build screens split into hooks, utils, and panels.
4. **Shared utilities** — canonical `normalizeItemId` and single-pass `tallyRegions()` region counting.
5. **Emit pipeline** — `emitPipeline.ts` unifies version headers and dual-write for copy/bundle plugins and `runPluginBuild`.

---

## 1. Split `buildHandlers.ts` — done (2026-05-22, `ceed920`)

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

---

## 2. Split `aaGenerator.ts` — done (2026-05-22)

**Shipped:**

- `electron/aaGenerator.ts` (~33 lines) — facade re-exporting public API; `require('../aaGenerator')` and `./aaGenerator` imports unchanged.
- `electron/aaCommands.ts` (~184 lines) — `generateAACommands`, `generateCommandId`, `generateDisplayName`.
- `electron/aaCustomExploration.ts` (~460 lines) — exploration Custom tiers, `total_discovered`, `generateAACustom` orchestration, tier templates / `calculateTiers`.
- `electron/aaCustomStructures.ts` (~354 lines) — `structures_found`, per-family structure Custom, `structureTypeToSingularTitle`.
- `electron/aaMerge.ts` (~133 lines) — `mergeAAConfig`, legend alerts, milestone reward overlay helpers (`aaRewardFromSlot`, `applyMilestoneRewardToEntry`).

**Tests:** Existing `electron/aaGenerator.test.ts` unchanged (36 tests); all pass via `npm run test:run`.

**Acceptance:** Logic unchanged; stable facade; `rewardDisplayFromCeExecuteLine` now correctly re-exported from `shared/ceRewardTokens`.

---

## 3. Split large React screens — done (2026-05-22)

**Shipped:**

| Screen | Facade | Hook / utils | Panels |
|--------|--------|--------------|--------|
| `DropTableEditorScreen.tsx` (~35) | `dropTableEditor/` | `useDropTableEditor`, `dropTableEditorUtils` | `DropTableMetaForm`, `DropTableItemList`, `DropTableOverridePanel` |
| `CrateEditorScreen.tsx` (~37) | `crateEditor/` | `useCrateEditor`, `crateEditorUtils` | `CrateMetaForm`, `CrateEditorModals`, `CrateItemPicker`, `CratePrizeList` |
| `BuildScreen.tsx` (~30) | `buildScreen/` | `useBuildScreen`, `buildScreenConstants` | `BuildPluginTogglesPanel`, `BuildPathOverridesPanel`, `BuildOutputPanel`, `BuildReportPanel` |

**Tests:** `dropTableEditorUtils.test.ts` (7), `crateEditorUtils.test.ts` (9), `buildScreenConstants.test.ts` (3).

**Acceptance:** No UX regression; screen files are composition-only; hooks hold state and IPC.

---

## 4. Unify duplicated utilities — done (2026-05-22)

**Shipped:**

- `electron/shared/itemIds.ts` — canonical `normalizeItemId`; `electron/dropTableNormalize.ts` and `src/utils/itemIds.ts` re-export.
- Renderer/editor imports: `dropTableEditorUtils`, `crateEditorUtils`, `MilestoneRewardItemsEditor`, `lmCustomDropsGenerator` use shared module (no local copies).
- `electron/shared/regionCounts.ts` — single-pass `tallyRegions()` with mappers for build report (`computeRegionStats`), TAB (`computeRegionCounts`), UI (`computeRegionDisplayStats`), and AA (`countRegionsByKind`).
- `electron/utils/regionStats.ts` and `src/utils/regionStats.ts` — thin re-exports; `aaCustomExploration` uses shared `countRegionsByKind`.

**Tests:** `electron/shared/itemIds.test.ts`, `electron/shared/regionCounts.test.ts`; existing `regionStats` tests unchanged.

**Acceptance:** One implementation per concern; renderer and electron stats stay consistent.

---

## 5. Extend `runPluginBuild` pattern to all build outputs — done (2026-05-22)

**Shipped:**

- `electron/build/emitPipeline.ts` — shared versioned emit session (`beginVersionedEmit`, `prependHeader`, `writeVersionedText` / `writeVersionedTexts`, `copyVersionedArtifact`, `runVersionedEmit`, `flatArtifactName`).
- `runPluginBuild` uses `writeTextDual` + `PLUGIN_OUTPUT_RELATIVE` (same dual-write path as copy emitters); CE event fragments use the same helper.
- Copy/bundle emitters refactored to thin `runVersionedEmit` wrappers: DiscordSRV, Essentials, GriefPrevention, CrazyCrates, PlaceholderAPI, WorldGuard (overworld/nether), LuckPerms; BookGUI uses pipeline header helpers (outDir-only book writes unchanged).

**Tests:** `emitPipeline.test.ts`; existing `dualWrite`, `luckPermsEmitter`, `emitterValidation` tests updated/passing.

**Acceptance:** New copy plugins add a short emitter + `GeneratorVersionKey`; header and dual-write live in one pipeline module.

---

## Key references

- `electron/ipc/handlers/buildHandlers.ts`
- `electron/build/emitters/`, `electron/build/emitPipeline.ts`, `electron/build/buildEmitContext.ts`, `electron/build/dualWrite.ts`, `electron/build/buildPluginConfig.ts`
- `electron/aaGenerator.ts` (facade), `electron/aaCommands.ts`, `electron/aaCustomExploration.ts`, `electron/aaCustomStructures.ts`, `electron/aaMerge.ts`
- `electron/shared/itemIds.ts`, `electron/shared/regionCounts.ts`
- `src/screens/dropTableEditor/`, `src/screens/crateEditor/`, `src/screens/buildScreen/`
