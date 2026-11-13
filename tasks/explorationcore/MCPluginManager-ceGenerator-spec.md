# MC Plugin Manager --- ExplorationCore record commands

This specification is for `electron/ceGenerator.ts` in the MC Plugin
Manager.

ExplorationCore v1 is already installed and proven on Lowothra. The
command contract lives in `ExplorationCore-v1-spec.md`. This document
says where that command is generated, from which fields, and which
existing ConditionalEvents behaviour stays untouched.

ConditionalEvents detects. ExplorationCore remembers. The generator
connects them.

------------------------------------------------------------------------

## 1. What changes

`generateDiscoverOnceEvent`, `generateStructureDiscoverOnceEvent`, and
`generateFirstJoinEvent` each gain one `console_command` action:

``` text
console_command: explorationcore record %player% <world> <entity-type> <entity-id> <display-name> <difficulty>
```

`generateStructureDiscoverOnceEvent` appends one more token,
`region.structureType`:

``` text
console_command: explorationcore record %player% overworld structure ocean_ruin_37 <encoded-display-name> 0 ocean_ruin
```

That token is the catalogue key the TAB build groups on. It is not the
family label, not the AdvancedAchievements counter name, and not
`region.id`. The plugin trims it and stores it lowercased as
`structure_type`. `generateDiscoverOnceEvent` and
`generateFirstJoinEvent` stay at six arguments. A seventh token on a
region, village, heart, or nerve makes ExplorationCore 1.0.1 reject
the command and write nothing.

`%player%` stays literal in the YAML. ConditionalEvents expands it when
the event runs. The plugin resolves that online player to a UUID.

`<display-name>` is UTF-8 base64url with the `=` padding removed, the
same encoding ExplorationCore already accepts. `Sakonotur` is
`U2Frb25vdHVy`. `Inner Core` is `SW5uZXIgQ29yZQ`.

Every other argument is one token. The generated string contains no
quoted display name.

The server name is not an argument. ExplorationCore reads it from its
own config.

Recording is off unless the server opts in.
`ServerProfile.build.recordExplorationDiscoveries` absent or false
means these three functions emit today's actions and do not validate
discovery identity. The build screen shows that checkbox on the
ConditionalEvents row, and it starts unchecked. A server without
ExplorationCore installed leaves it off. Unknown `explorationcore`
console commands must not ship inside a `one_time` event.

------------------------------------------------------------------------

## 2. Where the action sits

The record command is the first entry of `actions.default`.

Discovery-once events already have their condition
(`%region% == <id>`) before any action runs. `first_join` has no
conditions; the join event itself is the discovery of the start region.

The command goes in front of every `wait`, achievement, crate, book
permission, message, title, teleport, and EXPMETRIC line. Existing
actions keep their current order after it.

Hearts and nerves currently start at `aach give`. Villages, regions,
and structures currently start at `wait: 3`. `first_join` currently
starts at the teleport. In all of those events the record command is
still index 0. Do not insert a wait in front of the `first_join`
command.

------------------------------------------------------------------------

## 3. Which events get a command

One record command per individual discovery:

| Generator function | Event key | Entity type |
| --- | --- | --- |
| `generateDiscoverOnceEvent` | `<id>_discover_once` | `region`, `village`, `heart`, or `nerve` |
| `generateStructureDiscoverOnceEvent` | `<id>_discover_once` | `structure` |
| `generateFirstJoinEvent` | `first_join` | `region` |

`first_join` records the start region only. That region is omitted from
the on-enter list today, so this is the only event that can persist it.

`first_join` always uses entity type `region`, even when the start
record's kind is a village, heart, nerve, or structure. Do not read
`region.kind` for that event. The join event already hardcodes
`entity=region`.

------------------------------------------------------------------------

## 4. Which events stay without one

Do not add a record command to:

-   `join_log`
-   `leave_log`
-   `region_heart_discover_once`
-   `region_nerve_discover_once`
-   enchantment call events
-   potion call events
-   `world_change`
-   `store_reminder_on_join`

`region_heart_discover_once` and `region_nerve_discover_once` are shared
lodestone tips. They are not one entity. The per-id
`<id>_discover_once` event is the discovery.

Do not emit a record command for:

-   `kind: system`
-   `discover.method` other than `on_enter`, except the start region
    inside `first_join`
-   structures that are already skipped because they have no family
    counter
-   `world: end`

`world: end` exists on `RegionRecord`. ExplorationCore v1 accepts only
`overworld` and `nether`. Emitting `end` would make the plugin reject
the write. Do not rewrite `end` as `overworld`.

`kind: system` must not fall through the heart branch into a record
command. The current `else` branch treats anything that is not a
village, region, nerve, or water as a heart. The record command uses
`kind` directly and only emits the six supported types.

------------------------------------------------------------------------

## 5. Field mapping

Build the command from the region record and the same helpers the
discovery actions already use. Do not parse an EXPMETRIC string to
recover these fields.

### Entity id

`region.id`.

This is not the AdvancedAchievements command id, not
`discover.commandIdOverride`, and not the display name.

### World

`region.world`, when it is `overworld` or `nether`.

For `first_join`, use the start region's `world`. The generator already
prefers the overworld record when the same id exists in more than one
world.

### Entity type

`region.kind`, when it is `region`, `village`, `heart`, `nerve`,
`structure`, or `water`.

`first_join` is the exception. Its entity type is `region`, not
`region.kind`. Its display string is `formatRegionLabel` of the start
record, not `formatRegionTitle` of a heart, nerve, or soul id. Its
difficulty is `difficultyToDiff` of that record's band.

### Display name

Use the display string that event already computes, then encode it.

| Kind | Display string, before encoding |
| --- | --- |
| `region`, `village`, `structure`, `water`, and the `first_join` start region | `formatRegionLabel(region)` |
| `heart` | `formatRegionTitle` of the full id, prefix included |
| `nerve` | `formatRegionTitle` of the full id, prefix included |
| `soul` | `formatRegionTitle` of the full id, prefix included |

Hearts, nerves, and souls record that discovery title. A
`displayNameOverride` on the discovery does not change it.
`heart_of_sakonotur` encodes as `Heart of Sakonotur`. The EXPMETRIC
`region=` value stays the parent title: `formatRegionTitle` of the id
with the `heart_of_`, `nerve_of_`, or `soul_of_` prefix removed.

`formatRegionLabel` still honours `discover.displayNameOverride` for
regions, villages, structures, and the start region.

### Difficulty

| Kind | Value |
| --- | --- |
| `region`, `water`, including the `first_join` start region | `difficultyToDiff(regionBands?.[region.id])` |
| `village`, `heart`, `nerve`, `structure` | `0` |

`difficultyToDiff` already maps `easy` through `deadly` to `1` through
`5`, and anything missing to `0`.

### Structure type

Only a structure record command gets this seventh token. The value is
`region.structureType`, one word with no spaces. Regenerating
ConditionalEvents does not fill rows already in `exploration.db`. A
repeat of a known discovery is ignored, including a row whose
`structure_type` is empty. Only a structure the player has not recorded
yet receives the token.

------------------------------------------------------------------------

## 6. What stays the same

Do not change:

-   event type, `one_time`, or conditions
-   achievement grants and counter increments
-   waits and their order
-   crate rewards, book permissions, titles, teleports, and player
    messages
-   EXPMETRIC `type=discovery`, `type=state`, `type=join`, and
    `type=leave` lines, including their text
-   fragment file names and which event keys land in which file
-   the parent region stored on a structure definition

Parent region is catalogue data. It is not an argument of the record
command.

A structure's family counter remains an achievement counter. The record
command stores `region.id`, so two ocean ruins stay two rows. The
appended token names the family; it does not replace the id.

Event keys stay `${id}_discover_once`. The same id in two worlds still
shares one key, and the start-id filter still omits every region with
that id. The record command does not add a world qualifier to the key.

------------------------------------------------------------------------

## 7. Bad ids

These checks run only when recording is on, and only for a discovery
that would emit a command. Recording off keeps today's output, including
the `first_join` fallback that uses the raw start id as a display
string when no region record matches.

Throw an `Error` whose message names the id when:

-   the id is empty or contains whitespace
-   the display string that would be encoded trims to empty
-   `first_join` has no matching start-region record
-   a structure that would be recorded has a `structureType` that is
    empty or contains whitespace

A structure already skipped because it has no family counter still gets
no record command, and that skip does not fail the build.

Do not change `formatRegionLabel`. An empty `displayNameOverride` stays
empty, and that blank string fails the build.

`world: end`, `kind: system`, and the other events in
section 4 do not throw. They emit as they do today, without a record
command. Do not rewrite `end` as `overworld`. `kind: water` with
`discover.method: on_enter` emits a record command whose entity type is
`water`.

`runPluginBuild` turns that throw into a failed ConditionalEvents emit
and does not write ConditionalEvents files.

------------------------------------------------------------------------

## 8. Generated examples

Region, difficulty from bands, display name `Sakonotur`:

``` text
console_command: explorationcore record %player% overworld region sakonotur U2Frb25vdHVy 2
```

Heart. The stored display name is `Heart of Sakonotur`. The EXPMETRIC `region=` value stays `Sakonotur`:

``` text
console_command: explorationcore record %player% overworld heart heart_of_sakonotur SGVhcnQgb2YgU2Frb25vdHVy 0
```

Structure whose label is `Inner Core`:

``` text
console_command: explorationcore record %player% overworld structure inner_core SW5uZXIgQ29yZQ 0 ancient_city
```

The last token is `structureType`, not `Ancient Cities` and not
`ancient_cities_found`.

Nether region. World is `nether` on the command. Do not copy the
overworld achievement placeholder from the EXPMETRIC state line:

``` text
console_command: explorationcore record %player% nether region <id> <encoded-label> <diff>
```

------------------------------------------------------------------------

## 9. Check the YAML before installing it

Generate Lowothra and read one event in each of:

-   `overworld-regions`
-   `overworld-villages`
-   `overworld-hearts`
-   `overworld-nerves`
-   `overworld-structures`
-   `nether-regions`, including a village or structure event in that
    file when one exists
-   `nether-hearts`
-   `server-core` `first_join`

For each discovery event, the record command is the first action. The
following actions are the ones that file used to start with.

Confirm:

-   `%player%` is still the placeholder
-   world is the region's world
-   entity type is the region's kind, except `first_join`, which is
    `region`
-   entity id is `region.id`
-   the decoded display name matches section 5
-   difficulty matches section 5
-   `join_log`, `leave_log`, and the two lodestone tip events have no
    record command
-   an EXPMETRIC line in the same event is unchanged

Lowothra already has three console test rows for `verzion`: overworld
region `sakonotur`, heart `heart_of_sakonotur`, and structure
`inner_core`. Discover an entity whose `one_time` event has not yet
fired. That write is the proof the generated command works. Re-entering
an already recorded entity proves plugin idempotency only when that
discover event still runs. If ConditionalEvents has already consumed
the event, the command never runs, and an unchanged row count proves
nothing.

`first_join` records before the teleport. Stage 2 must show the joined
player resolves on that first action. A refused start-region write is
a failed rollout. There is no retry, and no wait is inserted to paper
over it.

------------------------------------------------------------------------

## 10. Design rule

The generator already has the discovery in its hands.

> Emit the record command from that discovery. Do not rebuild it from
> the log line.
