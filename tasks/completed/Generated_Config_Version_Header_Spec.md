# Generated Config Version Header — Specification

**Status: ✅ Completed**

## Purpose

Add a **single-line YAML comment** at the top of each **generated plugin config file** so that:

- Operators can see at a glance that a file was produced by MC Plugin Manager and **which generation** it is (monotonic counter per server profile × plugin).
- Support and parity work can correlate an on-disk file with an app **build report** via **`build-id`**.
- The rolling counter **increments on every successful emit** for that plugin (no checkbox; see [Decision: no “apply version” toggle](#decision-no-apply-version-toggle)).

**Out of scope for this spec (later work):** structured “what changed” summaries, full text diffs, or changelog bullets in the header.

---

## Problem Statement

1. **No on-file provenance**: Deployed YAML looks like any hand-edited config; there is no standard stamp tying it to the tool or a specific build.
2. **No per-artifact generation index**: Users cannot tell whether a file was regenerated once or many times without comparing hashes or trusting external notes.
3. **Build reports exist but are separate**: `BuildReport` already has `buildId` and `timestamp`, but nothing in the emitted config points back to that artifact without opening the app’s build history.

---

## Goals

| Goal | Detail |
|------|--------|
| **Per profile, per plugin** | Each `ServerProfile` maintains independent counters for `aa`, `ce`, `tab`, `lm`, `mc`, `cw` (and additional emit keys; see [Implementation summary](#implementation-summary)). |
| **Auto-increment** | On each **successful** write of that plugin’s output for this build, bump that plugin’s counter by 1 and embed the new value in the header. |
| **Stable, parseable header** | One comment line, fixed prefix, `key=value` segments (see [Header format](#header-format)). |
| **Include `build-id`** | Use the existing build identifier (`build-${Date.now()}` pattern today) so the line matches `saveBuildReport(serverId, buildId, …)`. |
| **Diff validation** | Validators that compare “only owned sections changed” must **ignore** the version header line so it does not cause false failures (see [Diff validation](#diff-validation)). |

---

## Non-goals

- **Semantic “what changed”** in the header or report extensions (separate initiative).
- **User-facing checkbox** to skip or force bump (explicitly rejected; see below).

---

## Decision: no “apply version” toggle

The counter **always increments** when that plugin’s file is **successfully written** in a build where that plugin was selected (except **test builds**; see [Implementation summary](#implementation-summary)). Routine regenerations advance the number; that is acceptable: the counter means **“emit serial”** for that profile × plugin, not “semantic release version.”

---

## Header format

### Line shape

- **Exactly one full-line comment** as **line 1** of the written file.
- Prefix (machine-discoverable): `# mc-plugin-manager:`
- Followed by **semicolon-separated** `key=value` pairs.
- Values must not contain `;` unescaped; use safe tokens only (see keys below).

### Required keys

| Key | Meaning | Example |
|-----|---------|---------|
| `generator-version` | 1-based integer, **zero-padded to 3 digits** through 999; unpadded integer beyond | `007` |
| `generated-at` | ISO 8601 UTC timestamp when the file was written | `2026-03-22T16:30:00.000Z` |
| `profile` | Server profile **id** (stable `ServerId`, not display name) | `charidh-main` |
| `plugin` | Plugin / emit key id | `tab` |

### Optional keys

| Key | Meaning | When omitted |
|-----|---------|--------------|
| `build-id` | Same string as `BuildReport.buildId` for this run | Omitted only when no build id exists (should not happen during IPC build). |
| `build-note` | Sanitized user build note (semicolons → commas, max 200 chars) | When empty or not provided. |
| `emit=test` | Marks a **test build** stamp (counter not persisted) | Normal production emits only. |

### Example

```yaml
# mc-plugin-manager: generator-version=007; generated-at=2026-03-22T16:30:00.000Z; profile=charidh; plugin=tab; build-id=build-1742662200123
header-footer:
  enabled: true
```

### Notes

- **YAML**: A leading `#` line is a comment; TAB and other plugins should ignore it.
- **Padding**: `formatGeneratorVersionDisplay` in `electron/utils/generatorVersionHeader.ts` — 3-digit zero-pad for 1–999; unpadded integer at 1000+.

---

## State: where counters live

### Server profile

`ServerProfile` includes:

```ts
generatorVersions?: Partial<Record<GeneratorVersionKey, number>>
```

`GeneratorVersionKey` extends core `PluginType` with additional emit targets (`essentials`, `discordsrv`, `bookgui`, `griefprevention`, `crazycrates`, `luckperms`, `placeholderapi`, `worldguardregions`, `worldguardregionsnether`, `lmcd`, etc.) — see `src/types/index.ts`.

- **Persistence**: `saveServerProfile(profile)` once at end of a successful build in `buildHandlers.ts`.
- **Test builds**: `persistGeneratorVersion` is a no-op; header may include `emit=test` and reuses current counter for display.

### Counter semantics

- **Initial**: First successful write for plugin P → stored value `1`, header `generator-version=001`.
- **Increment**: `versionForEmit` computes `cur + 1` before write; `persistGeneratorVersion` runs only after successful emit. Failed validation or write does not persist a bump.

---

## When to bump and write the header

### Bump + prepend when **all** are true

1. User selected generation for plugin **P**.
2. Build produced **final string content** for **P** (merge/generate path succeeded).
3. **Diff validation** for **P** passed (for plugins that validate).
4. **File write** succeeded.

### Do **not** bump when

- Plugin not selected.
- Build skipped or failed for that plugin before write.
- Validation failed (no write).
- **Test build** (`inputs.testBuild`): stamp may be written with `emit=test` but counter is not incremented.

### BookGUI

Original v1 note deferred headers on guide YAMLs. **As implemented:** each guide book under `BookGUI/books/` gets the same header line and shares one `bookgui` counter (one bump per successful BookGUI generation batch).

---

## Implementation summary

| Area | Location |
|------|----------|
| Header helper | `electron/utils/generatorVersionHeader.ts` — `prependGeneratorVersionHeader`, `stripGeneratorVersionCommentLines`, `formatGeneratorVersionDisplay`, `sanitizeBuildNoteForHeader` |
| Core plugin pipeline | `electron/build/buildPluginConfig.ts` — `runPluginBuild` prepends header after diff validation, before `writeFileSync`; CE event fragments get the same stamp |
| Counter bump + other plugins | `electron/ipc/handlers/buildHandlers.ts` — `versionForEmit`, `persistGeneratorVersion`, direct `prependGeneratorVersionHeader` for DiscordSRV, Essentials, BookGUI, GriefPrevention, CrazyCrates, PlaceholderAPI, WorldGuard, etc. |
| Diff validation | `electron/diffValidator.ts` — strips `# mc-plugin-manager:` lines before compare |
| Folder compare | `electron/utils/comparePmPluginFolders.ts` — strips headers when diffing outputs |
| Types | `src/types/index.ts` — `generatorVersions`, `generatorVersionsSnapshot` on `BuildReport` |
| UI | `src/screens/BuildScreen.tsx` — per-plugin `vN` labels from profile / report snapshot |

### Plugins with headers (core spec targets)

| Plugin | Output file(s) |
|--------|------------------|
| `aa` | `AdvancedAchievements/config.yml` |
| `ce` | `ConditionalEvents/config.yml` (+ CE event fragment YAMLs) |
| `tab` | `TAB/config.yml` |
| `lm` | `LevelledMobs/rules.yml` |
| `mc` | `MyCommand/commands/commands.yml` |
| `cw` | `CommandWhitelist/config.yml` |

Additional plugins beyond the original table also receive headers (see `buildHandlers.ts`).

---

## Diff validation

For `validateAADiff`, `validateCEDiff`, `validateTABDiff`, `validateLMDiff` (and related paths in `diffValidator.ts`):

- **Strip** leading lines matching `# mc-plugin-manager:` via `stripGeneratorVersionCommentLines` before parsing YAML or deep equality.

`mc` / `cw` do not use these validators today; if added later, same rule applies.

---

## Bundled templates / `copy-templates`

- **Bundled reference files** under `reference/plugin config files/to be bundled/` remain **without** this header.
- `scripts/copy-templates.js` strips legacy `# MC Plugin Manager` style headers from templates; generated output gets the new stamp at **write time** in the app only.

---

## Build report

Implemented:

- `generatorVersionsSnapshot?: Partial<Record<GeneratorVersionKey, number>>` on `BuildReport` after a successful build.

---

## Testing

| Test | Status |
|------|--------|
| Unit: `prependGeneratorVersionHeader`, strip, padding, build note | `electron/utils/generatorVersionHeader.test.ts` |
| Validator: TAB diff passes with header only change | `electron/diffValidator.test.ts` |
| Compare: headers stripped for folder diff | `electron/utils/comparePmPluginFolders.test.ts` |
| Full IPC integration (profile `tab=2` → file `003`) | Not added; covered indirectly by unit + validator tests |

---

## Implementation checklist

- [x] Add `generatorVersions` to `ServerProfile` in `src/types/index.ts` (`GeneratorVersionKey`).
- [x] Implement `prependGeneratorVersionHeader` in `electron/utils/generatorVersionHeader.ts`.
- [x] Integrate into `runPluginBuild` (`buildPluginConfig.ts`) and `buildHandlers.ts` for other emit paths.
- [x] Bump counters in memory per successful plugin write; persist profile once per build.
- [x] Update `diffValidator.ts` to strip the version line for AA, CE, TAB, LM.
- [x] Add unit tests for header helper and validator strip behavior.
- [x] Build screen shows per-plugin version labels (`vN`); no dedicated “line 1 stamp” tooltip.

---

## Resolved during implementation

1. **Counter overflow past 999**: Unpadded integer in comment at 1000+ (`formatGeneratorVersionDisplay`).
2. **Profile save timing**: Single `saveServerProfile` at end of successful build.
3. **Identical rebuild**: Counter still increments — confirmed desired.
4. **Test builds**: `emit=test` in header; no counter bump (`testBuild` in build handler).
5. **BookGUI**: Headers on each guide YAML with shared `bookgui` counter (differs from original v1 deferral).

---

## References

- `electron/ipc/handlers/buildHandlers.ts` — `buildId`, `saveBuildReport`, `saveServerProfile`, `versionForEmit`, `persistGeneratorVersion`
- `electron/build/buildPluginConfig.ts` — `runPluginBuild`, per-plugin writes
- `electron/utils/generatorVersionHeader.ts` — header format and strip
- `electron/diffValidator.ts` — owned-section validation
- `src/types/index.ts` — `ServerProfile`, `BuildReport`, `GeneratorVersionKey`
