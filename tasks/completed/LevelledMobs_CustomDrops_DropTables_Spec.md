# LevelledMobs CustomDrops Drop Tables — Specification

**Status: ✅ Completed**

## Purpose

Generate **LevelledMobs `customdrops.yml` drop tables** from a bundled item catalog with user-managed table definitions, item selection, and per-item overrides.

This is a separate generator track (`lmcd`) from existing **`rules.yml`** generation (`lm`).

---

## Scope (as implemented)

- **Item catalog**: Bundled `all.json` (single index; category field used for UI filtering).
- **Drop table library**: Global editable tables; each server assigns which library tables to emit.
- **Customization UI**: Drop Table Library + editor; per-server Drop Tables assignment on server detail.
- **Output**: Merged `customdrops.yml` with owned `drop-table` entries; non-owned sections preserved.

---

## Core Principles

1. **Catalog is source, not output**: `all.json` provides selectable items only.
2. **Table names are user-defined**: Library entry `name` becomes `drop-table.<name>` in YAML (not filename stem auto-mapping).
3. **Manual curation**: Users select items per library table; servers enable tables via assignment.
4. **Deterministic output**: Alphabetical table keys; per-table item list order follows editor selection order (with normalized IDs).
5. **Surgical ownership**: Generator replaces library-owned `drop-table` keys only; preserves defaults, entity/group sections, `file-version`, and non-library tables.

---

## Source Data Contract

### Item index (`all.json`)

- Location: `reference/data/all.json` (dev); `dist-electron/assets/data/all.json` (packaged).
- Loader: `electron/itemIndex.ts` — `loadBundledItemIndex()`.
- Parsing:
  - JSON object entries → item definitions.
  - Keys starting with `_` ignored (e.g. `_export_metadata`).
  - Metadata (`name`, `category`, `stack`, `unit_buy`, etc.) for UI/economy hints only.
  - Item keys normalized to LM style: upper snake case (`iron_ingot` → `IRON_INGOT`) via `electron/dropTableNormalize.ts`.

### Invalid / missing index

- Missing or invalid `all.json` at build: warnings; unknown items skipped during resolve.

**Original spec** described per-category files (`ores.json`, `drops.json`). **Implemented** uses one consolidated index instead.

---

## Data Model (implemented)

### Global drop table library

Persisted at `{dataDirectory}/drop-table-library.json`:

```ts
interface DropTableLibraryEntry {
  id: string
  name: string              // LevelledMobs drop-table key
  description?: string
  selectedEntries?: DropTableSelectedEntry[]  // preferred (supports duplicate item ids)
  selectedItems: string[]   // legacy
  itemOverrides?: Record<string, DropTableItemOverride>  // legacy
  createdAt: string
  updatedAt: string
}

interface DropTableSelectedEntry {
  entryId: string
  itemId: string
  override?: DropTableItemOverride
}

interface DropTableItemOverride {
  chance?: number
  amount?: string           // e.g. "1-2"; omitted in YAML when "1"
  minLevel?: number
  maxLevel?: number
}
```

IPC: `listDropTableLibrary`, `createDropTable`, `updateDropTable`, `deleteDropTable` (`electron/ipc/handlers/dropTableLibraryHandlers.ts`).

### Per-server assignment

```ts
interface DropTablesServerAssignment {
  libraryTableIds: string[]  // ids into global library
}
```

On `ServerProfile`: `dropTables?: DropTablesServerAssignment`.

Resolve at build: `resolveDropTablesForServer(profile)` in `electron/dropTableResolve.ts`.

---

## UI

| Screen | Role |
|--------|------|
| `DropTableLibraryScreen` | List/create/edit library tables |
| `DropTableEditorScreen` | Item search/filter (category, price), select rows, chance/amount/level overrides, duplicate item rows |
| `DropTablesScreen` | Per-server checkbox assignment of library tables |

Routes wired in `src/App.tsx`. Server detail opens library via `onOpenDropTableLibrary`.

Editor loads items from bundled index; overrides stored on library entry (`selectedEntries` + per-row `override`).

---

## Generation Details

### Module

`electron/lmCustomDropsGenerator.ts`:

- `generateOwnedLMCustomDropTables(resolvedTables)` — builds owned blocks.
- `mergeLMCustomDropsConfig(existingPath, generated, ownedTableNames)` — YAML merge via `yaml` document API.

### Per-item emission (actual)

For each selected entry:

- Normalized item id (enchanted books → `ENCHANTED_BOOK` + `enchantments` node when applicable).
- **`chance`**: override or default `0.01` (1%).
- **`amount`**: emitted only if override set and not `"1"`.
- **`minLevel` / `maxLevel`**: when overridden.
- **`groupid`**: set to table name; first item in table may include **`group-limits`** (`cap-select: 1`).

Empty selection → table omitted from generated output.

### Ownership / merge keys

`ownedTableNames` = **all** non-empty `name` values in the global library (`allLibraryTableNames()`), not only server-assigned tables. Merge deletes every library-owned key from base, then writes generated blocks for tables resolved for this server. Unassigned library tables therefore remove their YAML block if present in base.

### Ordering

- Table keys in output: alphabetical (`sortedObject`).
- Items: list order from `selectedEntries` (not re-sorted by item id in generator).

---

## Merge Algorithm (`customdrops.yml`)

1. Parse base `customdrops.yml` (bundled default or `lmCustomDropsPath` override).
2. Delete all `drop-table.<ownedLibraryName>` keys from base.
3. Insert generated tables for server-assigned, non-empty resolved tables.
4. Preserve non-owned `drop-table` entries and other top-level sections.
5. Serialize with 2-space indent (`doc.toString`).

---

## Diff Validation

`validateLMCustomDropsDiff(originalPath, generatedContent, ownedTableNames)` in `electron/diffValidator.ts`:

- Strips generator version header line.
- Removes owned `drop-table` keys (all library table names).
- Deep-compares remainder; fails if non-owned sections differ.

Wired in `runPluginBuild` for `lmcd` via `validatePluginDiff`.

---

## Build Workflow

### Inputs

```ts
generateLMCustomDrops?: boolean
lmCustomDropsPath?: string   // optional base customdrops.yml override
```

### Pipeline (`buildPluginConfig.ts` → `runPluginBuild('lmcd')`)

1. Load bundled item index (warnings if missing).
2. `resolveDropTablesForServer(profile)`.
3. `generateOwnedLMCustomDropTables(resolved)`.
4. `mergeLMCustomDropsConfig` with `allLibraryTableNames()`.
5. Diff validate.
6. Prepend generator version header; write flat + build artifact.

### Output paths

| Artifact | Path |
|----------|------|
| Flat filename | `{serverNameSanitized}-levelledmobs-customdrops.yml` |
| Propagate | `LevelledMobs/customdrops.yml` |

Plugin type: `lmcd` (`electron/utils/configPathResolver.ts`).

Build handler: `electron/ipc/handlers/buildHandlers.ts` when `inputs.generateLMCustomDrops`.

---

## Build Report

Implemented:

```ts
generated: { lmcd?: boolean }
configSources: { lmcd?: { path, isDefault } }
```

Warnings from resolve/generate/index load are appended to build `warnings[]`.

**Not implemented:** `lmCustomDropsStats` (`tablesGenerated`, `itemsGenerated`, `catalogsSkipped`) from original draft.

---

## Edge Cases (behavior)

| Case | Behavior |
|------|----------|
| Empty table selection | Table omitted from generated output |
| Unknown item id | Skipped + warning |
| Duplicate item in same table | Allowed via distinct `entryId` rows |
| Library entry missing on server | Warning; skipped |
| No tables assigned | Merge still strips all library-owned keys; may leave only non-owned tables |
| Base missing `drop-table` | Created when generated tables exist |

---

## Testing

| Planned in original spec | Status |
|--------------------------|--------|
| Generator / merge / diff unit tests | Not added |
| `configPathResolver.test.ts` | Asserts `lmcd` → `levelledmobs-customdrops.yml` |

Manual verification via Build screen + Drop Table Library editor.

---

## Implementation Checklist

### Phase 1: Types + Persistence
- [x] Drop table types in `src/types/index.ts`
- [x] Global library persistence (`drop-table-library.json`)
- [x] Per-server `dropTables.libraryTableIds`

### Phase 2: Catalog Loader
- [x] `loadBundledItemIndex` from `all.json`
- [x] `_` metadata key exclusion
- [x] Item ID normalization + unknown-item warnings

### Phase 3: UI
- [x] Drop Table Library + Editor + server Drop Tables screen
- [x] Select/unselect and per-item overrides (chance, amount, level bands)

### Phase 4: Generator + Merge
- [x] `lmCustomDropsGenerator.ts`
- [x] Owned table emission + merge preserving non-owned sections

### Phase 5: Diff Gate + Build
- [x] `validateLMCustomDropsDiff`
- [x] `lmcd` build branch, paths, `generated.lmcd`, warnings

### Phase 6: Automated tests
- [ ] Full checklist from original spec (deferred; see Testing table)

---

## Resolved / deferred decisions

1. **Override fields (v1)**: `chance`, `amount`, `minLevel`, `maxLevel` (+ enchanted book handling). Not sparse `{}`-only emission; default chance always written.
2. **YAML shape without overrides**: Emits chance default + `groupid`; not empty `ITEM: {}`.
3. **Catalog discovery**: Single bundled `all.json`; no per-folder category JSON auto-discovery.
4. **Architecture**: Global library + server assignment instead of per-profile `DropTablesConfig` with per-file catalogs.

---

## References

- `electron/lmCustomDropsGenerator.ts` — generate + merge
- `electron/dropTableResolve.ts` — server resolve + `allLibraryTableNames`
- `electron/dropTableLibrary.ts` — library CRUD storage
- `electron/itemIndex.ts` — `all.json` loader
- `electron/build/buildPluginConfig.ts` — `lmcd` case + validation
- `electron/ipc/handlers/buildHandlers.ts` — build toggle
- `electron/diffValidator.ts` — `validateLMCustomDropsDiff`
- `src/screens/DropTableEditorScreen.tsx`, `DropTableLibraryScreen.tsx`, `DropTablesScreen.tsx`
