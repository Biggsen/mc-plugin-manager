# Structures (POI) — Import, AA, CE, TAB — Specification

**Status: ✅ Completed**

## Purpose

Region Forge exports **`kind: structure`** regions with **`structureType`** and root **`structureFamilies`** (`label`, `counter`) in `regions-meta.yml` (see `reference/regions-meta-schema.md` §3.2, §7).

Mc-plugin-manager **imports** structure rows, **persists** `structureFamilies` on the server profile, and **generates** AA commands, per-family Custom tiers, CE `*_discover_once` events, and TAB scoreboard/condition output for POIs—without incrementing main exploration counters (`regions_discovered`, `total_discovered`, etc.).

---

## Dependencies

| Document / code | Role |
|-----------------|------|
| `reference/regions-meta-schema.md` | Authoritative YAML shape |
| `tasks/completed/Regions_Meta_Import_Spec.md` | Import merge for `profile.regions`, `regionsMeta.levelledMobs` |
| `tasks/completed/AA_Custom_Achievements_Spec.md` | Owned Custom merge patterns |
| `tasks/completed/TAB_Plugin_Integration_Spec.md` | Scoreboard / placeholder conventions |
| `electron/regionParser.ts` | `importRegionsMeta`, `parseStructureFamilies` |
| `electron/ipc/handlers/importHandlers.ts` | Merge `structureFamilies` into `profile.regionsMeta` |
| `electron/aaGenerator.ts` | Commands, per-family Custom, `structures_found` rollup |
| `electron/ceGenerator.ts` | `generateStructureDiscoverOnceEvent`, owned `*_discover_once` |
| `electron/tabGenerator.ts` | Structures overworld scoreboard, `structure-name`, `village-name` guard |

---

## Goals (met)

1. **Persist** `structureFamilies` from regions-meta import into `profile.regionsMeta`.
2. **Validate** structure rows on import (warn + skip bad rows).
3. **AA**: Per-POI Commands; per-family Custom with **single tier N(T)** per `structureType`.
4. **CE**: `{id}_discover_once` with `aach give` (AA command id) + `Custom.<counter>`; no `total_discovered` / village / heart counters.
5. **TAB**: Overworld structures scoreboard when POIs exist; family rows from `label`; `%condition:structure-name%`; `village-name` AND `%condition:structure-name%=-`.

---

## Non-goals (v1, unchanged)

- LevelledMobs rules for structure POIs.
- Top-explorers percentage including structures in `<TOTAL_COUNT>`.
- Nether/End structure scoreboards in v1 (generators remain data-driven for future worlds).
- TAB `structure-name` via `worldguard_region_name_2` only.

---

## Data model

```ts
regionsMeta?: {
  levelledMobs?: { ... }
  structureFamilies?: Record<string, { label: string; counter: string }>
}
```

- **`counter`**: AA stat name without `Custom.` prefix.
- **Import merge:** `{ ...existing, ...fromFile }`; omitting `structureFamilies` in a file does **not** clear existing profile data.

`importRegionsMeta` returns optional `structureFamilies`; parser type includes root `structureFamilies`.

---

## Import behaviour

### Parsing (`electron/regionParser.ts`)

- `parseStructureFamilies` — validate `label` + `counter`; skip invalid entries.
- Structure rows: skip if missing `structureType` or type not in file’s `structureFamilies`.
- Warn on non-`on_enter` discover method; row may still import.

### IPC (`importHandlers.ts`)

Merge `result.structureFamilies` into `profile.regionsMeta`; initialise `regionsMeta` if needed.

---

## Denominator and counting

- **N(T)** = structure regions with `structureType === T`, `discover.method !== 'disabled'` (all worlds).
- **N(T, W)** = same, filtered by `world`.
- AA Custom family tier key = **N(T)**; TAB family row denominator = **N(T)**; row shown on world W only if **N(T, W) > 0**.

---

## Advanced Achievements (`aaGenerator.ts`)

### Commands

- Include `kind === 'structure'`, `discover.method !== 'disabled'`.
- Command id: `discover.commandIdOverride` or `generateCommandId(region.id)`.
- **DisplayName:** `structureTypeToSingularTitle(structureType) + ' Found'` (override supported).
- Structure-specific per-POI **Experience** / **claimblocks** rewards on command entries (extension beyond original fixed-template spec).

### Custom — per family

For each `structureType` with **N(T) > 0** and matching `structureFamilies` entry:

| Field | Implemented |
|-------|-------------|
| YAML key | `counter` (e.g. `ancient_cities_found`) |
| Tier | Single numeric key **N(T)** |
| Message | `All <label> Found!` |
| Name | `<counter>_<N(T)>` |
| DisplayName | `<SingularType> Legend` (spec draft had `<label> Wanderer`) |
| Reward | Variable **Experience** + **claimblocks** (`acb`) from structure-set difficulty; legend alert execute appended |

`mergeAAConfig` replaces every category key present in generated Custom (including dynamic structure `counter` keys).

### Custom — `structures_found` rollup (post-v1 extension)

- Global **`structures_found`** category with quarter/half/three-quarter/all (and ten-segment) tiers from total structure site count.
- Milestone reward overrides supported via profile library.
- CE increments `Custom.structures_found` on each structure discover_once (in addition to family counter).

---

## ConditionalEvents (`ceGenerator.ts`)

- Events: `{id}_discover_once`, `wgevents_region_enter`, `one_time: true`.
- `aach give <commandId>` then `aach add 1 Custom.<familyCounter>`.
- Also increments **`Custom.structures_found`** and emits **EXPMETRIC** `console_message` lines (extension).
- Skips onboarding start region; requires `structureFamilies[structureType].counter`.
- Does **not** increment `total_discovered`, `regions_discovered`, or village/heart counters.

---

## TAB (`tabGenerator.ts`)

### Overworld structures scoreboard

- Key: `structures-overworld` (when overworld has active structure POIs).
- **Current:** `%condition:structure-name%`
- **Structures Total:** rollup `%aach_custom_structures_found%/<total>` with percentage (extension).
- **Per family:** `&e<label>&7:||%aach_custom_<counter>%/<N(T)>`, sorted by `structureType`.

### Condition `structure-name` (owned)

- OR of `%worldguard_region_name_1%=<id>` for overworld structure POI ids.
- `true`: capitalize placeholder; `false`: `'-'`
- v1: **`name_1` only**

### Condition `village-name`

- AND list includes **`%condition:structure-name%=-`** so village/heart path does not run inside structure POIs.

---

## Build pipeline

`buildPluginConfig.ts` passes `profile.regions` and `profile.regionsMeta?.structureFamilies` into AA, CE, and TAB generators.

---

## Testing (implemented)

| Area | Tests |
|------|--------|
| Parser | `electron/regionParser.test.ts` — `structureFamilies`, skip invalid structure rows |
| AA | `electron/aaGenerator.test.ts` — `structureTypeToSingularTitle`, structure commands, family Custom, `structures_found` |
| CE | `electron/ceGenerator.test.ts` — structure discover_once, no emit without `structureFamilies` |
| TAB | `electron/tabGenerator.test.ts` — structures lines, `structure-name`, `village-name` guard |

---

## Phased delivery

| Phase | Status |
|-------|--------|
| 1 — Types + parser + IPC merge | ✅ |
| 2 — CE structure `discover_once` | ✅ |
| 3 — AA Commands + family Custom + merge | ✅ |
| 4 — TAB scoreboard + conditions | ✅ |
| 5 — Docs / mark completed | ✅ (this file) |

---

## Acceptance criteria

- [x] Import persists `structureFamilies`; structure rows validated; bad rows skipped with warnings.
- [x] AA discover commands for structure POIs; per-family Custom single tier **N(T)**.
- [x] CE `{id}_discover_once` with matching `aach give` and family `Custom.<counter>`.
- [x] TAB overworld structures section, `structure-name`, family rows from `label`, `village-name` guard.
- [x] No structure Custom/commands for servers with zero structure regions (no empty family injection).
- [x] **`structures_found` rollup** and richer family rewards (extensions documented above).

---

## Implementation vs original spec draft

| Topic | Draft | Shipped |
|-------|-------|---------|
| Family Custom DisplayName | `<label> Wanderer` | `<SingularType> Legend` |
| Family Custom Reward | Fixed `Experience: 1000` | Difficulty-based XP + claimblocks |
| CE actions | Minimal two commands | Waits, metrics, `structures_found` bump |
| TAB scoreboard key | `structures` (conceptual) | `structures-overworld` |
| Rollup counter | Not in v1 | `structures_found` AA/CE/TAB |

---

## Changelog (spec revisions)

| Revision | Notes |
|----------|--------|
| 1.0–1.7 | Import, AA/CE/TAB design iterations (see git history of draft). |
| **Completed** | Moved to `tasks/completed/`; purpose updated; extensions (`structures_found`, Legend rewards, CE metrics) documented. |

---

## References

- `electron/regionParser.ts`, `electron/ipc/handlers/importHandlers.ts`
- `electron/aaGenerator.ts`, `electron/ceGenerator.ts`, `electron/tabGenerator.ts`
- `electron/diffValidator.ts` — owned AA Custom keys including `structures_found` and `*_found` family counters; TAB `structure-name` normalization
- `src/types/index.ts` — `regionsMeta.structureFamilies`
