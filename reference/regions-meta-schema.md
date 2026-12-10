# regions-meta.yml — Schema for mc-plugin-manager

This document defines the `regions-meta.yml` format. **Region Forge** should export this file so that **mc-plugin-manager** can import it as the single source of region data, onboarding, and LevelledMobs metadata.

---

## 1. Overview

- **Filename:** `regions-meta.yml` (or any name; mc-plugin-manager will accept it via file picker)
- **Format:** YAML
- **Encoding:** UTF-8
- **Root:** Single mapping with required `format`, `world`, and `regions`, and optional sections: `onboarding`, `spawnCenter`, `levelledMobs`, `structureFamilies`

---

## 2. Root Fields

| Field        | Type   | Required | Description |
|-------------|--------|----------|-------------|
| `format`    | integer| **Yes**  | YAML format integer. Use `1`. Mc-plugin-manager rejects other values. This is not the documentation revision in §13. |
| `world`     | string | **Yes**  | The world this export represents. Typically `overworld`, `nether`, or `end`. All `regions[].world` should match this value. |
| `regions`   | array  | **Yes**  | List of region objects. See §3. |
| `onboarding`| object | No       | First-join teleport and start region. See §4. |
| `spawnCenter` | object | No     | World spawn center (for spawn region). See §5. |
| `levelledMobs` | object | No     | LevelledMobs bands and village strategy. See §6. |
| `structureFamilies` | object | No | Labels and AA counter names for **structure** regions (POIs). See §7. Should be present when any region has `kind: structure`. |

Unknown top-level keys are ignored. Mc-plugin-manager does not require `onboarding`, `spawnCenter`, `levelledMobs`, or `structureFamilies` to be present; if missing, it uses defaults or leaves those areas unset. `regions` is required.

The integer in `format` is the YAML contract Mc-plugin-manager checks. The revision numbers in §13 are documentation revisions. The current documentation revision is **3.3**, and revision 3.3 files still use `format: 1`.

---

## 3. `regions` (array of region objects)

Each element describes one region. Order is preserved for display; mc-plugin-manager indexes by `id` + `world` for lookups.

### 3.1 Region Object

| Field     | Type   | Required | Description |
|----------|--------|----------|-------------|
| `id`     | string | **Yes**  | Region ID. Lowercase, snake_case recommended. Must be unique within `world`. |
| `world`  | string | **Yes**  | World name. Should match the root-level `world` field. Typically `overworld`, `nether`, or `end`; mc-plugin-manager accepts any string. |
| `kind`   | string | **Yes**  | One of: `system`, `region`, `village`, `heart`, `nerve`, `soul`, `structure`, `water`. See §3.2. |
| `structureType` | string | **If `kind: structure`** | Which structure family this region belongs to. Must match a key in root `structureFamilies`. See §3.2 and §7. |
| `discover` | object | **Yes**  | Discovery behaviour. See §3.3. For `kind: structure` and `kind: heart`, use `method: on_enter`. For `kind: nerve` and `kind: soul`, use `method: on_enter` (same convention as `heart`). For `kind: water`, use `method: on_enter` (see §3.4). |
| `biomes` | array  | No       | Biome breakdown for this region (from map scan). See §3.6. Present for `kind: region` or `kind: water` when a biome map is available. Omitted for `kind: structure`. |
| `category` | string | No     | Minecraft item category (e.g. `ores`, `stone`, `wood`, `food`). Used for economy plugins or discovery rewards. VZ price guide categories. |
| `items`  | array  | No       | Up to 3 Minecraft items for this region. See §3.7. Used for economy plugins or discovery rewards. VZ price guide item IDs. |
| `activationItem` | object | No | Single activation item for a placed AMP. See §3.10. Present on `kind: heart`, `nerve`, and `soul` when Region Forge has assigned one. Distinct from `items`. |
| `activationStructure` | string | No | Exported region id of the structure assigned to this AMP, in this file's world. See §3.11. Present on `kind: heart`, `nerve`, and `soul` when the assignment still resolves. |
| `locationClue` | string | No | Clue revealed at the AMP, pointing at the assigned structure. See §3.11. |
| `activationClue` | string | No | Clue revealed at the structure, identifying the activation item. See §3.11. |
| `theme`  | array  | No       | Up to 3 theme pairs (A + B) for narrative flavor. See §3.8. Storyteller's Automaton table. |
| `description` | string | No   | Free-form description of the region. Used for display, quest hooks, or discovery text. mc-plugin-manager may use this for region lore or UI. May be multiline; Region Forge exports as YAML literal block scalar (`|`) to preserve line breaks. |
| `coords` | object | No       | Canonical block position for this region in the export world. See §3.9. Region Forge should export on `kind: village`, `heart`, `nerve`, `soul`, and `structure` when a navigation anchor is known. |

Unknown keys on a region object are ignored.

### 3.2 `kind` — Allowed Values

| Value    | Meaning |
|----------|---------|
| `system` | System region (e.g. spawn). No discovery rewards. |
| `region` | Normal discoverable region. Counts toward main exploration metrics (with villages, hearts, and overworld nerves and souls when present). |
| `village`| Village. Uses village-specific crates/counters in CE and village band in LevelledMobs. Counts toward main exploration metrics. |
| `heart`  | Region heart (e.g. `heart_of_xyz`). Uses heart-specific crates/counters. Counts toward main exploration metrics. |
| `nerve`  | Region nerve (e.g. `nerve_of_xyz`). Parallel gameplay anchor to a heart; consumer plugins may treat it like a heart or separately. Use **`discover.method: on_enter`** (same convention as `heart`). **Overworld only:** Region Forge emits `kind: nerve` rows only when the export `world` is `overworld`. Nether and End exports must not include nerve rows (there is no `nether_nerve` / `end_nerve` split in this schema). |
| `soul`   | Region soul (e.g. `soul_of_xyz`). Parallel gameplay anchor to a heart and a nerve; consumer plugins may treat it like a heart or separately. Use **`discover.method: on_enter`** (same convention as `heart`). **Overworld only:** Region Forge emits `kind: soul` rows only when the export `world` is `overworld`. Nether and End exports must not include soul rows (there is no `nether_soul` / `end_soul` split in this schema). |
| `structure` | WorldGen / POI footprint (ancient city, desert well, igloo, nether fortress, bastion, etc.). **Does not** count toward main exploration totals. Uses separate AA counters, CE rules, and TAB scoreboard lines defined via `structureFamilies` and `structureType`. Display strings are derived from `id` (unique snake_case ids). Region Forge emits `kind: structure` rows for **overworld, nether, and end** when structure markers are included and the parent region is enabled. Each dimension has its own structure types (e.g., `nether_fortress`, `bastion`, `nether_ruined_portal` for nether). |
| `water` | Large water body (ocean, sea, lake). Discoverable: use **`discover.method: on_enter`**. Region Forge exports the row and does not calculate `total_discovered`; mc-plugin-manager decides its contribution to progression. Water regions contribute to `total_discovered` through MCPM and ExplorationCore. Live WorldGuard region for **LevelledMobs** `regionBands` and TAB region-name difficulty coloring when bands are set. Optional metadata (`biomes`, `description`, `theme`, etc.) is allowed. **Overworld only:** Region Forge emits `kind: water` rows only when the export `world` is `overworld`. Nether and End exports must not include water rows. |

When `kind` is `structure`, **`structureType` is required** and must be one of the keys in `structureFamilies` for this export. Region Forge writes these rows for overworld, nether, and end, with dimension-specific structure types (e.g., nether has `nether_fortress`, `bastion`, `nether_ruined_portal`).

When `kind` is `water`, **`structureType` must be omitted**, the file's root `world` must be `overworld`, and **`discover.method` should be `on_enter`**. Region Forge exports the row as discoverable and does not calculate `total_discovered`.

When `kind` is `nerve` or `soul`, **`discover.method` should be `on_enter`** (same as `heart`).

**`structureType` — canonical values** (extend in Region Forge if you add families; keep in sync with `structureFamilies`):

| `structureType`   | Typical use |
|-------------------|-------------|
| `ancient_city`    | Ancient Cities |
| `bastion`         | Bastion Remnants (Nether) |
| `buried_treasure` | Buried Treasures |
| `desert_pyramid`  | Desert Pyramids |
| `desert_well`     | Desert Wells |
| `igloo`           | Igloos |
| `jungle_temple`   | Jungle Temples |
| `nether_fortress` | Nether Fortresses (Nether) |
| `nether_ruined_portal` | Nether Ruined Portals (Nether) |
| `ocean_ruin`      | Ocean Ruins |
| `ocean_monument`  | Ocean Monuments |
| `pillager_outpost`| Pillager Outposts |
| `ruined_portal`   | Ruined Portals (Overworld) |
| `shipwreck`       | Shipwrecks |
| `swamp_hut`       | Swamp Huts |
| `trail_ruins`     | Trail Ruins |
| `woodland_mansion`| Woodland Mansions |

### 3.3 `discover` Object

| Field               | Type   | Required | Description |
|---------------------|--------|----------|-------------|
| `method`            | string | **Yes**  | One of: `disabled`, `on_enter`, `first_join`, `passive`. See §3.4. |
| `recipeId`         | string | No (deprecated) | **Omit** in new Region Forge exports. Mc-plugin-manager derives a stored value from `kind` + `world` when absent. If present, must be one of: `none`, `region`, `nether_region`, `end_region`, `heart`, `nerve`, `soul`, `nether_heart`, `end_heart`, `village`. See §3.5. |
| `commandIdOverride` | string | No       | Stored on the region. The build no longer writes an Advanced Achievements command id from it. |
| `displayNameOverride` | string | No     | Override for AA display name. If omitted, derived from `id`. |

### 3.4 `discover.method` — Allowed Values

| Value       | Meaning |
|-------------|---------|
| `disabled`  | No discovery (e.g. spawn). The region is not treated as an active exploration target. New exports **omit** `recipeId`; mc-plugin-manager derives `none` for `kind: system`. In legacy files, if `recipeId` is present it **must** be `none`. |
| `on_enter`  | Discover when player enters the region. **Convention:** use for `kind: region`, `village`, `heart`, `nerve`, `soul`, `structure`, and `water`. |
| `first_join`| Discover on first join (only one region per world should use this). |
| `passive`   | Region remains **active** in the catalogue (WorldGuard id, LM bands, UI). Mc-plugin-manager **does not** emit CE discover-once events, AA discovery commands, or main exploration counters for this row. Historically this was the convention for `kind: water` (no CE/AA discovery output). New water exports must use `on_enter`. `passive` stays a valid method for other kinds. Distinct from `disabled`, which implies system-style exclusion from discovery flows. |

**Region Forge (current exports):** omits `recipeId` on **every** `discover` object (all kinds). Omitting `recipeId` with `method: disabled` matches the importer's derived `none` for `kind: system`—the same end state as legacy `recipeId: none`. For `kind: water`, omit `recipeId`; the importer derives **`none`** as a stored recipe. That derived value is not an exclusion from progression.

### 3.5 `discover.recipeId` — Allowed Values

| Value          | Typical use |
|----------------|-------------|
| `none`         | `kind: system`, `method: disabled`; **`kind: water`** (and `kind: structure`). |
| `region`       | Overworld region. |
| `nether_region`| Nether region. |
| `end_region`   | End region. |
| `heart`        | Overworld heart. |
| `nerve`        | Overworld nerve. |
| `soul`         | Overworld soul. |
| `nether_heart` | Nether heart. |
| `end_heart`    | End heart. |
| `village`      | Overworld village. (Note: Villages are overworld-only; there is no `nether_village` or `end_village`.) |

**`kind: nerve`:** Region Forge omits `recipeId` on new exports (like other kinds). Nerve rows exist **only** when `world` is `overworld`; nether and end exports must not include `kind: nerve` entries. Use **`discover.method: on_enter`**.

**`kind: soul`:** Region Forge omits `recipeId` on new exports (like other kinds). Soul rows exist **only** when `world` is `overworld`; nether and end exports must not include `kind: soul` entries. There is no `nether_soul` or `end_soul`. Use **`discover.method: on_enter`**.

When `recipeId` is **omitted**, mc-plugin-manager sets a stored value from `kind` + `world` (e.g. `region` + overworld → `region`; `nerve` + overworld → `nerve`; `soul` + overworld → `soul`; `structure` and **`water`** → `none`). **Generators use `kind` and `world`, not `recipeId`.** When `recipeId` is **present**, it should match `kind` and `world`. The field is deprecated for new exports; it remains documented for older files.

### 3.6 `biomes` (array, optional)

Biome breakdown for a region, derived from sampling the biome map within the region polygon. Region Forge populates this when a biome map is loaded and the map origin is set. Present for **`kind: region`** in overworld and nether exports when a biome map is available, and for **`kind: water`** in **overworld** exports only. Omitted for spawn, hearts, nerves, souls, villages, `kind: structure`, and for End dimension (End has no biome map support).

| Field        | Type   | Required | Description |
|-------------|--------|----------|-------------|
| `biome`     | string | **Yes**  | Biome identifier (e.g. `plains`, `forest`, `oak_forest`). |
| `percentage` | number | **Yes**  | Approximate percentage of the region covered by this biome (0–100). Percentages sum to 100 across all entries. |

Entries are sorted by percentage descending. Mc-plugin-manager may use this for filtering, display, or plugin configuration. Unknown keys in a biome entry are ignored.

### 3.7 `items` (array, optional)

Up to 3 Minecraft items associated with this region. Region Forge populates these from the VZ price guide (random or manual assignment). Mc-plugin-manager may use them for economy plugins, discovery rewards, or CE crate configuration.

| Field  | Type   | Required | Description |
|--------|--------|----------|-------------|
| `id`   | string | **Yes**  | Minecraft item ID (e.g. `diamond`, `acacia_planks`). |
| `name` | string | **Yes**  | Display name (e.g. `diamond`, `acacia planks`). |

### 3.8 `theme` (array, optional)

Up to 3 theme pairs (A + B) from the Storyteller's Automaton table. Region Forge populates these for narrative flavor; mc-plugin-manager may use them for region descriptions, quest hooks, or discovery text.

| Field  | Type   | Required | Description |
|--------|--------|----------|-------------|
| `a`    | string | **Yes**  | First word (e.g. `Return`, `Seek`, `Hidden`). |
| `b`    | string | **Yes**  | Second word (e.g. `Death`, `Truth`, `Conquest`). |

### 3.9 `coords` (object, optional)

Block coordinates for the region's canonical map/navigation position (e.g. lodestone, village centre, structure landmark). **World is not repeated here** — use the region's `world` field (§3.1); mc-plugin-manager maps that to the correct Minecraft dimension when generating configs.

Region Forge should export `coords` on regions where players need a fixed point to navigate to:

| `kind`      | Export `coords`? |
|-------------|------------------|
| `village`   | Yes, when known |
| `heart`     | Yes, when known |
| `nerve`     | Yes, when known (overworld only) |
| `soul`      | Yes, when known (overworld only) |
| `structure` | Yes, when known |
| `region`, `water`, `system` | Omit unless a future consumer needs them |

| Field | Type   | Required | Description |
|-------|--------|----------|-------------|
| `x`   | number | **Yes**  | Block X coordinate. |
| `y`   | number | No       | Block Y coordinate. Region Forge exports when set (manual; default 0). |
| `z`   | number | **Yes**  | Block Z coordinate. |

Omitted regions are skipped by consumers that require coordinates (e.g. random compass rewards in MyCommand). Unknown keys inside `coords` are ignored.

### 3.10 `activationItem` (object, optional)

The Minecraft item that activates this AMP. Region Forge exports it on **`kind: heart`**, **`kind: nerve`**, and **`kind: soul`** when that AMP has an assignment. Omit the field when the AMP is placed but still unassigned. Do not put it on `kind: region`, `water`, `village`, `structure`, or `system`. It is separate from §3.7 `items`, which stays on the parent region for economy and discovery rewards.

| Field  | Type   | Required | Description |
|--------|--------|----------|-------------|
| `id`   | string | **Yes**  | Canonical Minecraft item id from the VZ price guide (e.g. `spore_blossom`). |
| `name` | string | **Yes**  | Display name from the catalogue (e.g. `spore blossom`). If the id is no longer in the catalogue, Region Forge repeats `id`. |

The configured activation price range is not exported. Unknown keys inside `activationItem` are ignored.

### 3.11 AMP structure and clues (optional)

Region Forge may add these fields on **`kind: heart`**, **`kind: nerve`**, and **`kind: soul`**, beside `activationItem`. Omit a field when its condition is not met. Do not export `null` or an empty string. Do not add separate fields for the structure's name, type, or coordinates on the AMP row. A clue string may still name the structure.

| Field | Type | Export when |
|-------|------|-------------|
| `activationStructure` | string | The stored structure assignment still resolves to a structure in the project. |
| `locationClue` | string | `activationStructure` is exported and the location clue is non-empty after trimming. |
| `activationClue` | string | `activationItem` is exported and the activation clue is non-empty after trimming. |

`locationClue` requires `activationStructure`. `activationClue` requires `activationItem`. A location clue has no dependence on an activation item, and an activation clue has no dependence on a structure row being present in the file.

`activationStructure` is the exported region id of that structure, produced by the same function that names `kind: structure` rows and WorldGuard structure keys (`yamlSubregionRegionId`). For a structure stored internally as `structure_ocean_ruin_99` and displayed as Lost Coralreach, the value is `lost_coralreach`. When a `kind: structure` row or a WorldGuard region key is present, the string matches that id. A clue may be multiline; Region Forge exports it as a YAML literal block scalar (`|`), the same way as `description`.

An `activationStructure` reference may be present even when the corresponding structure metadata row is absent. The structure row can be absent when structure markers are toggled off or the structure's parent region is disabled. The AMP row still carries the id reference.

The reference remains scoped to the file's world. It belongs to the AMP row's `world`, which matches the file's root `world`. Consumers must tolerate unresolved structure references and must not attempt cross-world resolution. Hearts may carry the reference in an overworld, nether, or end export. Nerve and soul rows exist only in overworld exports, so their references appear only there.

---

## 4. `onboarding` (object, optional)

First-join spawn and discovery. If absent, mc-plugin-manager leaves `profile.onboarding` unset or uses in-app defaults.

| Field           | Type   | Required | Description |
|-----------------|--------|----------|-------------|
| `startRegionId` | string | **Yes**  | Region `id` treated as "first-join" discovery. Should match one `regions[].id` with `discover.method: first_join` (or mc-plugin-manager can infer). |
| `teleport`      | object | **Yes**  | Where to teleport the player on first join. See §4.1. |

### 4.1 `onboarding.teleport`

| Field   | Type   | Required | Description |
|---------|--------|----------|-------------|
| `world` | string | **Yes**  | World name. |
| `x`     | number | **Yes**  | X coordinate. |
| `y`     | number | No       | Y coordinate. Region Forge exports this when set (manual; default 0). Mc-plugin-manager may override after checking in-game. |
| `z`     | number | **Yes**  | Z coordinate. |
| `yaw`   | number | No       | Yaw (degrees). |
| `pitch` | number | No       | Pitch (degrees). |

---

## 5. `spawnCenter` (object, optional)

Center of the spawn region. Used for distance-from-origin logic in some plugins. If the spawn region is in `regions`, this can describe its center.

| Field  | Type   | Required | Description |
|--------|--------|----------|-------------|
| `world`| string | **Yes**  | World name. |
| `x`    | number | **Yes**  | X coordinate. |
| `y`    | number | No       | Y coordinate. Region Forge exports when set (manual; default 0). |
| `z`    | number | **Yes**  | Z coordinate. |

---

## 6. `levelledMobs` (object, optional)

Per-region difficulty bands and village band strategy for LevelledMobs custom-rules. If absent, mc-plugin-manager does not generate LevelledMobs region-band or village-band rules.

| Field                | Type   | Required | Description |
|----------------------|--------|----------|-------------|
| `villageBandStrategy`| string | No       | Strategy for the "Villages" band. One of: `easy`, `normal`, `hard`, `severe`, `deadly`. Default in mc-plugin-manager: `easy`. |
| `regionBands`       | object | No       | Map of region `id` → difficulty. See §6.1. |

### 6.1 `levelledMobs.regionBands`

- **Type:** Object (map)
- **Keys:** Region `id` (must exist in `regions` for the rule to be generated). May include **`kind: region`** and **`kind: water`** ids (same difficulty band model).
- **Values:** One of: `easy`, `normal`, `hard`, `severe`, `deadly`

Only include entries for regions that should have a LevelledMobs region-band rule. Omitted regions get no region-band.

---

## 7. `structureFamilies` (object, optional)

Metadata for **structure** regions (`kind: structure`): a plural label for TAB, a compact `shortLabel` for eCore, and the **Advanced Achievements counter name** (suffix after `Custom.`) used for `aach add` and placeholders such as `%aach_custom_<counter>%`.

**Totals** (e.g. `14/14` on TAB, AA tier thresholds): **not** stored here. Mc-plugin-manager derives denominators by **counting** imported regions per `structureType` so generated configs always match the region list.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| *(keys)* | string | **Yes** | Each key is a `structureType` (e.g. `ancient_city`). Must match `regions[].structureType` values used in this file. |
| *(each value)* | object | **Yes** | See §7.1. |

If any region has `kind: structure`, `structureFamilies` **should** include an entry for every `structureType` used. Mc-plugin-manager may warn if a `structureType` is missing from this map.

Unknown keys in `structureFamilies` are ignored unless referenced by a region.

### 7.1 Structure family entry

| Field   | Type   | Required | Description |
|---------|--------|----------|-------------|
| `label` | string | **Yes**  | Plural display label for TAB and UI (e.g. `Ancient Cities`, `Desert Wells`). |
| `shortLabel` | string | **Yes** on current exports | Compact plural name for eCore config (e.g. `Ancient Cities`, `Treasures`). Region Forge hard-codes one per family and always writes it. Files from before documentation revision 2.7 may omit it. Those files still use `format: 1`, so a missing `shortLabel` must be accepted. Importers cannot tell the revisions apart from `format`. |
| `counter` | string | **Yes** | AA counter key **without** the `Custom.` prefix (e.g. `ancient_cities_found`). Used for `Custom.<counter>` in CE and TAB. |

Unknown keys on each structure family object are ignored (same forward-compatibility rule as region objects in §3.1).

Example:

```yaml
structureFamilies:
  ancient_city:
    label: Ancient Cities
    shortLabel: Ancient Cities
    counter: ancient_cities_found
  desert_well:
    label: Desert Wells
    shortLabel: Desert Wells
    counter: desert_wells_found
  ocean_ruin:
    label: Ocean Ruins
    shortLabel: Ocean Ruins
    counter: ocean_ruins_found
```

---

## 8. World Names

- **Root-level `world`**: Required field indicating which world this export represents. Typically `overworld`, `nether`, or `end`. All `regions[].world` values should match this field.
- **`regions[].world`**: Should match the root-level `world` field. Mc-plugin-manager may warn if they differ.
- **`onboarding.teleport.world` and `spawnCenter.world`**: Use the server's actual world name (e.g. `world`, `world_nether`, `world_the_end`, or custom names like `Teledosi`). These do not need to match the root `world` field.
- Common choices: `overworld`, `world`, `nether`, `world_nether`, `end`, `world_the_end`. Region Forge should use whatever matches the server's world names.

---

## 9. Region ID Uniqueness

- `id` must be unique per **world**. The same `id` may appear in both `overworld` and `nether` (e.g. different regions in different worlds).

---

## 10. Full Example

```yaml
format: 1
world: overworld

onboarding:
  startRegionId: acornbrook
  teleport:
    world: world
    x: 120
    y: 64
    z: -340
    yaw: 90
    pitch: 0

spawnCenter:
  world: world
  x: 0
  y: 0
  z: 0

regions:
  - id: spawn
    world: overworld
    kind: system
    discover:
      method: disabled

  - id: heart_of_dradacliff
    world: overworld
    kind: heart
    discover:
      method: on_enter
    coords:
      x: 224
      y: 99
      z: -848
    activationItem:
      id: spore_blossom
      name: spore blossom
    activationStructure: lost_coralreach
    locationClue: Lost Coralreach contains knowledge of the object that will unlock our installation here.
    activationClue: It is the blue-green shade known as cyan that matters in the banner selected for the Heart of Dradacliff.

  - id: nerve_of_dradacliff
    world: overworld
    kind: nerve
    discover:
      method: on_enter
    coords:
      x: 220
      y: 100
      z: -850
    activationItem:
      id: tnt
      name: tnt

  - id: soul_of_dradacliff
    world: overworld
    kind: soul
    discover:
      method: on_enter
    coords:
      x: 218
      y: 101
      z: -846
    activationItem:
      id: cauldron
      name: cauldron

  - id: acornbrook
    world: overworld
    kind: village
    discover:
      method: first_join
    coords:
      x: 120
      y: 64
      z: -340

  - id: rotherhithe
    world: overworld
    kind: village
    discover:
      method: on_enter
    coords:
      x: 507
      y: 72
      z: -1220

  - id: dradacliff
    world: overworld
    kind: region
    discover:
      method: on_enter
    description: A rugged highland region rich in mineral deposits.
    category: ores
    items:
      - id: diamond
        name: diamond
      - id: gold_ingot
        name: gold ingot
      - id: coal
        name: coal
    theme:
      - a: Seek
        b: Truth
      - a: Hidden
        b: Conquest
    biomes:
      - biome: plains
        percentage: 45
      - biome: forest
        percentage: 30
      - biome: oak_forest
        percentage: 25

  - id: elfdonia
    world: overworld
    kind: region
    discover:
      method: on_enter

  - id: northern_sea
    world: overworld
    kind: water
    discover:
      method: on_enter
    biomes:
      - biome: cold_ocean
        percentage: 100

  - id: inner_core
    world: overworld
    kind: structure
    structureType: ancient_city
    discover:
      method: on_enter
    coords:
      x: -300
      y: 85
      z: 600

structureFamilies:
  ancient_city:
    label: Ancient Cities
    shortLabel: Ancient Cities
    counter: ancient_cities_found

levelledMobs:
  villageBandStrategy: easy
  regionBands:
    dradacliff: hard
    elfdonia: deadly
    northern_sea: severe
```

---

## 11. Minimal Valid Example

```yaml
format: 1
world: overworld
regions:
  - id: spawn
    world: overworld
    kind: system
    discover:
      method: disabled
```

---

## 12. Validation and Mc-Plugin-Manager Behaviour

- **`format`**  
  - If `format` is not `1`, mc-plugin-manager should reject the file with a clear error.  
  - `format` is the YAML integer. Documentation revision 3.3 still uses `format: 1`. Revision numbers in §13 are not a second format field.

- **`world`**  
  - Required. If missing, reject.  
  - Indicates which world this export represents. Typically `overworld`, `nether`, or `end`.  
  - Mc-plugin-manager may validate that all `regions[].world` values match this field, or warn if they differ.

- **`regions`**  
  - Required. If missing or not an array, reject.  
  - Each element must have `id`, `world`, `kind`, `discover` with **`method`**. `discover.recipeId` is optional; if omitted, mc-plugin-manager derives it (Region Forge omits it on all kinds in new exports). Invalid or missing required fields: warn and skip that region, or reject the file (mc-plugin-manager may choose per-field).  
  - `regions[].world` should match the root-level `world` field. Mc-plugin-manager may warn if they differ.

- **`discover.method` / `recipeId`**  
  - If `method` is `disabled`, legacy `recipeId` (when present) should be `none`; mc-plugin-manager may warn otherwise. When `recipeId` is omitted, the importer derives stored values from `kind` + `world` (`none` for `kind: system`, `structure`, and **`water`**, and the appropriate recipe for regions, hearts, nerves, souls, and villages).  
  - If `method` is not one of `disabled`, `on_enter`, `first_join`, **`passive`**, mc-plugin-manager should skip that region (or reject the file).  
  - See **`kind: nerve`**, **`kind: soul`**, and **`kind: water`** below for per-kind `method` conventions.

- **`kind: nerve`**  
  - Valid **only** when the file's root `world` is `overworld`. If `kind` is `nerve` and `world` is `nether` or `end`, mc-plugin-manager should warn or reject that row (Region Forge does not emit nerves for non-overworld exports).  
  - **`discover.method` should be `on_enter`** (same convention as `heart`). Other methods may produce an importer warning.

- **`kind: soul`**  
  - Valid **only** when the file's root `world` is `overworld`. If `kind` is `soul` and `world` is `nether` or `end`, mc-plugin-manager should warn or reject that row (Region Forge does not emit souls for non-overworld exports).  
  - **`discover.method` should be `on_enter`** (same convention as `heart`). Other methods may produce an importer warning.

- **`kind: water`**  
  - Valid **only** when the file's root `world` is `overworld`. If `kind` is `water` and `world` is `nether` or `end`, mc-plugin-manager should warn or reject that row (Region Forge does not emit water rows for non-overworld exports).  
  - Does not use `structureType`. Exported as discoverable (`discover.method: on_enter`). Region Forge does not calculate `total_discovered`. Mc-plugin-manager decides the row's contribution to progression; water regions contribute to `total_discovered` through MCPM and ExplorationCore. May still appear in build-report "water" tallies.  
  - **`discover.method` should be `on_enter`**. `passive` or `disabled` may produce importer warnings. New exports must not use `passive` for water. `passive` remains a valid method for other kinds.  
  - May appear in `levelledMobs.regionBands` like `kind: region`.

- **`levelledMobs.regionBands`**  
  - Keys that do not match any `regions[].id` (for the same logical world) are ignored; no rule is generated.

- **`levelledMobs.villageBandStrategy` and `regionBands` values**  
  - Must be one of: `easy`, `normal`, `hard`, `severe`, `deadly`. Invalid values: mc-plugin-manager skips that entry and may warn.

- **`onboarding.startRegionId`**  
  - Should match a `regions[].id`. If it does not, mc-plugin-manager can still store it and use it for first-join logic; behaviour is implementation-defined.

- **`kind: structure` and `structureType`**  
  - If `kind` is `structure`, `structureType` must be set and should appear under `structureFamilies`. Mc-plugin-manager may skip or reject regions that violate this.  
  - **Denominators** for TAB and AA structure tiers: derive from the **count** of imported regions per `structureType`, not from fixed numbers in `structureFamilies`.

- **`structureFamilies`**  
  - Each `counter` should be a stable snake_case identifier matching the AA custom counter you configure (e.g. `ancient_cities_found`).  
  - `label` is the plural display name. `shortLabel` is the compact plural name mc-plugin-manager uses when generating eCore config. Current Region Forge exports always include `shortLabel`. Files from before documentation revision 2.7 may omit it; accept those files. `format` remains `1` either way. Human-facing names for individual regions come from **`id`** (formatting rules in mc-plugin-manager).  
  - Region Forge emits an entry for **each `structureType` used** in that file (not necessarily every known family).

- **`coords`**  
  - Optional on any region. **Region Forge should export on `kind: village`, `heart`, `nerve`, `soul`, and `structure`** when a navigation anchor is known.  
  - Must be an object with numeric `x` and `z`. `y` is optional (default 0 when omitted). Invalid or partial `coords`: mc-plugin-manager may warn and treat the region as having no coordinates.  
  - Mc-plugin-manager may warn if `coords` is present on `kind: system` or `kind: water`.  
  - Dimension for generated configs is derived from the region's `world`, not from a field inside `coords`.

- **`activationItem`**  
  - Optional, and only meaningful on `kind: heart`, `nerve`, and `soul`. Must be an object with string `id` and `name`. Omit it when that AMP has no activation item. Invalid or partial objects: mc-plugin-manager may warn and treat the AMP as having no activation item.  
  - This is not the region `items` array (§3.7).

- **`activationStructure`, `locationClue`, and `activationClue`**  
  - Optional, and only meaningful on `kind: heart`, `nerve`, and `soul`. `activationStructure` is the exported structure region id (§3.11), the same string as a `kind: structure` row `id` and the WorldGuard structure key when those entries exist. The reference may be present when the matching `kind: structure` row is absent. The structure row can be absent when structure markers are toggled off or the structure's parent region is disabled.  
  - The reference stays scoped to the file's `world`. Consumers must tolerate an unresolved reference and must not resolve it against another world's regions. Hearts may carry it in an overworld, nether, or end file. Nerve and soul rows exist only in overworld files.  
  - `locationClue` requires `activationStructure`. Omit `locationClue` unless `activationStructure` is exported and the text is non-empty after trimming.  
  - `activationClue` requires `activationItem`. Omit `activationClue` unless an activation item is assigned and the text is non-empty after trimming.  
  - Empty strings and `null` are not valid exports. Omit each field when its condition is not met.

---

## 13. Changelog

The version column is the documentation revision. It is separate from the YAML `format` integer. Every revision in this table, including **3.3**, uses `format: 1`.

| Version | Notes |
|--------|-------|
| 1      | Initial schema: regions, onboarding, spawnCenter, levelledMobs. |
| 1.1    | Added optional `biomes` array on region objects (§3.6): biome breakdown from map scan for `kind: region`. |
| 1.2    | Added optional `category` and `items` on region objects (§3.7): Minecraft category and up to 3 items from VZ price guide. |
| 1.3    | Added optional `theme` on region objects (§3.8): up to 3 theme pairs (A + B) from Storyteller's Automaton table. |
| 1.4    | Added optional `description` on region objects: free-form text for display, quest hooks, or discovery. |
| 1.5    | Added `end_region` and `end_heart` recipeIds for End dimension. End exports omit `biomes` (no biome map support). |
| 1.6    | Region Forge exports optional `y` in `spawnCenter` and `onboarding.teleport` (manual value; default 0). |
| 1.7    | Added `kind: structure`, per-region `structureType`, and root `structureFamilies` (`label`, `counter`). Structure POIs do not count toward main exploration metrics; TAB/AA denominators are derived by counting regions per `structureType` in mc-plugin-manager. `discover.recipeId` is optional; omit in new Region Forge exports (mc-plugin-manager derives when absent). |
| 1.8    | §3.4 `disabled`: clarified that omitting `recipeId` is the preferred new-export shape; explicit `none` remains valid for legacy files. |
| 1.9    | §10 full example and §12 validation notes aligned with shipped Region Forge export: no `recipeId` in `discover`; `structureFamilies` lists only types referenced in the example. §3.4: note that Forge omits `recipeId` for all kinds. §7.1: unknown keys on each structure family object are ignored (aligns with §3.1). |
| 2.0    | Added **`kind: water`** (oceans, seas, lakes): live regions for LM/TAB bands, excluded from main exploration metrics; **`discover.method: passive`** for no CE/AA discovery output; importer derives `recipeId: none`. Extended **`biomes`** to `kind: water`. §6.1: `regionBands` may target water ids. §12: validation notes for unknown kinds and invalid `discover.method`. |
| 2.1    | §3.2: canonical `structureType` includes **`ocean_ruin`** (and **`woodland_mansion`**, **`swamp_hut`**, **`shipwreck`** for parity with Region Forge). §7.1 example: **`ocean_ruins_found`** counter for Ocean Ruins. |
| 2.2    | Added **`kind: nerve`** (e.g. `nerve_of_<region>`): overworld-only; Region Forge and valid exports must not emit nerve rows for `world: nether` or `world: end`. §10 example includes a nerve row next to its paired heart. |
| 2.3    | Added optional **`coords`** on region objects (§3.9): block position `{ x, y?, z }` for navigation anchors. Region Forge should export on `village`, `heart`, `nerve`, and `structure`. World/dimension comes from the region's `world` field. |
| 2.4    | **`kind: nerve`:** document **`discover.method: on_enter`** convention (same as `heart`); §12 validation. **`kind: water`:** overworld-only (Region Forge must not emit water rows for nether/end); §3.6 heading restored; `nerve` added to §3.3 legacy `recipeId` enum. |
| 2.5    | §3.2: canonical `structureType` includes **`ruined_portal`**. Counter **`ruined_portals_found`**. |
| 2.6    | §3.2: canonical `structureType` includes **`ocean_monument`**. Counter **`ocean_monuments_found`**. |
| 2.7    | §7.1: each `structureFamilies` entry includes **`shortLabel`**, a hard-coded compact plural name for eCore (e.g. `Treasures` beside `Buried Treasures`). Older files may omit it. |
| 2.8    | **`kind: water`:** new exports use **`discover.method: on_enter`**. Region Forge exports the row as discoverable and does not calculate `total_discovered`; mc-plugin-manager decides progression contribution, and water regions contribute to `total_discovered` through MCPM and ExplorationCore. **`passive`** remains valid for other kinds; it is no longer the water convention (historically it meant no CE/AA discovery output). Importer may still derive stored `recipeId: none` for water; that recipe is not an exclusion from progression. §10 example updated. |
| 2.9    | Added **`kind: soul`** (e.g. `soul_of_<region>`): overworld-only; Region Forge and valid exports must not emit soul rows for `world: nether` or `world: end`. **`discover.method: on_enter`**. Legacy `recipeId` enum gains `soul` (no `nether_soul` / `end_soul`). §10 example includes a soul row next to its paired nerve. |
| 3.0    | Added optional **`activationItem`** on `kind: heart`, `nerve`, and `soul` (§3.10): one VZ price-guide item (`id`, `name`) for that AMP. Omitted when unassigned. Distinct from region `items`. Format integer stays `1`. |
| 3.1    | Added optional **`activationStructure`**, **`locationClue`**, and **`activationClue`** on `kind: heart`, `nerve`, and `soul` (§3.11). `activationStructure` is a same-world structure id scoped to the file's `world`; the matching structure row may be absent. `locationClue` requires `activationStructure`. `activationClue` requires `activationItem`. Each field is omitted when its condition is not met. Format integer stays `1`. |
| 3.2    | §3.11 and §12: an `activationStructure` reference may be present when the structure metadata row is absent. The reference stays scoped to the file's world. Consumers tolerate unresolved references and do not resolve them across worlds. Export behaviour is unchanged. Format integer stays `1`. |
| 3.3    | **Nether structure support**: Region Forge now exports `kind: structure` rows for nether dimension (previously omitted). Added nether-specific structure types: `nether_fortress`, `bastion`, `nether_ruined_portal`. Updated §3.2 to reflect that all three dimensions (overworld, nether, end) can have structure exports. Format integer stays `1`. |

---

*Schema for mc-plugin-manager. Region Forge should export `regions-meta.yml` conforming to this document.*
