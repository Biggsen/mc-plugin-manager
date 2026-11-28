Add a `## YYYY-MM-DD` heading and a `-` line when something in the app changes. The server list shows these notes newest first.

## 2026-11-28

- Add nerves to ExplorationCore activation sites, so a build lists the same vanilla item for a Nerve as for a Heart and a Soul.

## 2026-11-27

- Add overworld souls to ExplorationCore activation sites, so a build lists the same vanilla item for a Soul as for a Heart.

## 2026-11-25

- Generate ExplorationCore activation sites for every heart, so a build lists the vanilla item that activates each discovered Heart.
- Show Activation sites as Never until the first build, so that file starts at v1 instead of the old shared ExplorationCore number.

## 2026-11-14

- Generate the exploration guide as an ExplorationCore file, so the build drops BookGUI guide books and the old guide commands.

## 2026-11-13

- Record hearts, nerves, and souls under their own discovery titles, so ExplorationCore stores Heart of Sakonotur and the discovery metric still names the parent region.

## 2026-11-09

- Rewrite the first-join welcome, so a new player gets the journal and compass before the crate and a clickable link to explorationmc.com.
- Remove the `/exploration` line from the TAB scoreboard, so the board only shows the current location.
- Count land and water regions together for the regions discovered milestone, so half and all use the combined total.
- Record overworld soul regions in ExplorationCore, so a soul counts toward the discovery total and pays SoulCrate.
- Add the soul candle radius and soul detection sites, so detection can load and find souls.
- Add soul compasses and soul counts, and give souls the same LevelledMobs rules as hearts and nerves.
- Let each CrazyCrates file be built on its own, so config and each crate keep separate versions.

## 2026-11-08

- Add a Souls discovered milestone category, so overworld soul regions can pay first, half, and all rewards.
- Let a crate copy another crate's prizes, so a new reward list can start from an existing one.
- Generate ExplorationCore detection sites from overworld heart and nerve coordinates, so a build supplies the site list and keeps the detection settings.

## 2026-11-06

- Drop ConditionalEvents enchantment and potion call rewards, so milestone rewards no longer depend on those generated call events.
- Record on-enter water regions in ExplorationCore, so seas and lakes count toward the discovery total.

## 2026-11-03

- Remove leftover Advanced Achievements discovery events from the ConditionalEvents template.
- Generate structure counters and the chat prefix, and pass Region Forge short labels through to ExplorationCore totals.

## 2026-11-01

- Register ocean monuments in the schema and reward tables, so a first find pays a modest amount and set completion uses a matching difficulty.

## 2026-10-31

- Stop generating Advanced Achievements exploration milestones and discover commands, now that ExplorationCore owns both.

## 2026-10-30

- Read discovery counts from ExplorationCore, so generated events and TAB no longer depend on Advanced Achievements placeholders.
- Stop ConditionalEvents from repeating ExplorationCore discovery rewards.
- Add discovery crates and region-book grants to the ExplorationCore config, so a first recording can pay a crate and unlock the region guide.
- Let each ExplorationCore file be built on its own, so config, totals, the location index, and milestones keep separate versions.

## 2026-10-29

- Emit ExplorationCore milestones from the shared tier rows, so the file does not depend on the Advanced Achievements document.
- List bundled milestone books and potions as catalog items, so ExplorationCore can grant them.

## 2026-10-25

- Stop bundling the ExplorationLocations expansion with PlaceholderAPI, now that ExplorationCore owns location lookup.
- Move the location index into ExplorationCore, so the generated region list sits with the other exploration files.

## 2026-10-21

- Add a Regenerate build, so lost output can be reprinted at the stored serials without bumping versions.

## 2026-10-20

- Give milestone rewards a claimblocks amount, so the build writes the acb command and its display.
- Store build output folders on each server, so one server's presets are not offered when building another.
- Show build preview diffs in a modal, so the Build Config page does not render every patch up front.

## 2026-10-19

- Refresh bundled CrazyCrates and TAB defaults so they match the current plugin config versions.
- Recognize ruined portals, so discovery rewards match other common structures and the schema stays aligned with Region Forge.
- Always record ExplorationCore discoveries, so ConditionalEvents builds no longer depend on a Build Config toggle.

## 2026-10-16

- Update bundled plugin defaults, and keep build previews from flagging whitespace-only resaves.
- Add a build preview that compares generated configs to the output folder and shows the diff for each changed file.
- Give each ConditionalEvents file its own emit serial, so a build can rewrite only the files that were selected.

## 2026-10-15

- Show what a regions-meta reimport changed, instead of only a region count.
- Bundle the ExplorationLocations expansion so PlaceholderAPI builds ship the location placeholders.
- Hide Village and Structure on the scoreboard unless the player is standing in one.
- Generate a location index so the scoreboard can show the current place without listing every region id.

## 2026-10-13

- Give the nether scoreboard the same gap between region and compass as the overworld.
- Let BookGUI builds write and version individual guide books.

## 2026-10-10

- Slim TAB scoreboards to location info, now that /exploration lists discoveries.
- Generate ExplorationCore config.yml, so each server gets a name and database path beside totals.yml.

## 2026-10-09

- Whitelist the exploration command so default players can open it.

## 2026-10-06

- Add an ExplorationCore build option, so totals.yml can be exported from imported world meta on its own.

## 2026-09-29

- Add opt-in ExplorationCore record commands, so discovery events can persist what each player has found.

## 2026-06-26

- Add custom names for saved build output path presets.
- Add a starter compass for first-join onboarding rewards.

## 2026-06-25

- Add a VotingPlugin build with configurable vote sites and test site support.
- Rebuild the Build page around inline plugin config and simpler build inputs.
- Add a vote_reward MyCommand block, and whitelist /vote instead of vote_compass.
- Generate vote compass MyCommand blocks from imported region coords.

## 2026-06-24

- Accept optional coords on regions-meta, and align the schema with Region Forge exports.

## 2026-06-02

- Update bundled Essentials rules for nerves and claim wording.
- Update the bundled BookGUI guide book copy.
