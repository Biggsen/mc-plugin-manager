// Shared type definitions for both main and renderer processes

export type ServerId = string

export type PluginType = 'aa' | 'ce' | 'tab' | 'lm' | 'lmcd' | 'mc' | 'cw'

export const PLUGIN_TYPES: PluginType[] = ['aa', 'ce', 'tab', 'lm', 'lmcd', 'mc', 'cw']

export type RegionKind = 'system' | 'region' | 'village' | 'heart' | 'nerve' | 'soul' | 'structure' | 'water'

export type DiscoverMethod = 'disabled' | 'on_enter' | 'first_join' | 'passive'

export type RewardRecipeId =
  | 'region'
  | 'heart'
  | 'nerve'
  | 'soul'
  | 'nether_region'
  | 'nether_heart'
  | 'end_region'
  | 'end_heart'
  | 'none'
  | 'village'

/** Keys stored in `generatorVersions` (plugin YAML emit serial). */
export type GeneratorVersionKey =
  | PluginType
  | 'essentials'
  | 'discordsrv'
  | 'bookgui'
  | 'griefprevention'
  | 'crazycrates'
  | 'luckperms'
  | 'placeholderapi'
  | 'votingplugin'
  | 'explorationcore'

export type BuildTarget = 'next' | 'live'

/** Named output folder saved for one server. */
export interface OutputPathPreset {
  path: string
  /** Shown in the saved paths list instead of the full path. */
  name?: string
  lastUsedAt: string
  /** When omitted, the server's current propagate setting is used. */
  propagateToPluginFolders?: boolean
}

export interface VotingPluginVoteSite {
  /** VoteSites.yml key (internal identifier; no spaces or dots). */
  siteId: string
  serviceSite: string
  voteUrl: string
}

export interface VotingPluginServerConfig {
  voteSites: VotingPluginVoteSite[]
  /** Emit bundled test site (ServiceSite: test) in VoteSites.yml for votifier testing. */
  includeTestSite?: boolean
}

export interface ServerProfile {
  id: ServerId
  /** Display name in this app (e.g. live vs next). */
  name: string
  /**
   * String used in generated plugin configs (`{SERVER_NAME}`, TAB header, etc.).
   * When omitted or empty, `name` is used.
   */
  serverName?: string
  sources: {
    overworld?: ImportedSource
    nether?: ImportedSource
    world?: ImportedSource
    end?: ImportedSource
  }
  regions: RegionRecord[]
  onboarding: OnboardingConfig
  spawnCenter?: {
    world: string
    x: number
    y?: number
    z: number
  }
  regionsMeta?: {
    levelledMobs?: {
      villageBandStrategy?: string
      regionBands?: Record<string, string>
    }
    /** Merged from regions-meta root `structureFamilies`. Keys = structureType. */
    structureFamilies?: Record<string, { label: string; counter: string; shortLabel?: string }>
  }
  build: {
    lastBuildId?: string
    buildTarget?: BuildTarget
    outputDirectory?: string
    /** Folders this server can build into. Absent means the old global list has not been claimed yet. */
    outputPathPresets?: OutputPathPreset[]
    loreBooksOutputDirectory?: string
    propagateToPluginFolders?: boolean
    /** MyCommand Tebex store subdomain (left side of `.tebex.io`). */
    mcTebexSubdomain?: string
  }
  /** Which global drop-table library entries apply to this server (by library entry id). */
  dropTables?: DropTablesServerAssignment
  /** Which global CrazyCrates library entries to emit for this server (by library entry id). Empty = all default bundled crates. */
  crazyCrates?: CrazyCratesServerAssignment
  /** Optional global milestone rewards library preset, applied when writing ExplorationCore milestones.yml. */
  milestoneRewards?: MilestoneRewardsServerAssignment
  /** VotingPlugin vote sites for generated VoteSites.yml. */
  votingPlugin?: VotingPluginServerConfig
  /** Per-plugin successful emit serial (1-based), keyed by plugin id. */
  generatorVersions?: Partial<Record<GeneratorVersionKey, number>>
  /** Per guide-book emit serial. Absent entries fall back to `generatorVersions.bookgui`. */
  guideBookVersions?: Partial<Record<string, number>>
  /** Per ConditionalEvents file emit serial. Absent entries fall back to `generatorVersions.ce`. */
  ceFileVersions?: Partial<Record<string, number>>
  /** Per ExplorationCore file emit serial. Absent entries fall back to `generatorVersions.explorationcore`. */
  ecoreFileVersions?: Partial<Record<string, number>>
  /** Per CrazyCrates file emit serial. Absent entries fall back to `generatorVersions.crazycrates`. */
  crazyCratesFileVersions?: Partial<Record<string, number>>
  /** DiscordSRV build inputs (legacy single-target shape). */
  discordSrv?: DiscordSrvSettings
  /** DiscordSRV build inputs keyed by build target. */
  discordSrvByTarget?: Partial<Record<BuildTarget, DiscordSrvSettings>>
}

export interface DiscordSrvSettings {
  botToken?: string
  globalChannelId?: string
  statusChannelId?: string
  consoleChannelId?: string
  discordInviteUrl?: string
}

export interface ImportedSource {
  label: string // "overworld" | "nether" | "end"
  originalFilename: string
  importedAtIso: string
  fileHash: string
  spawnCenter?: {
    world: string
    x: number
    y?: number
    z: number
  }
}

export interface RegionRecord {
  world: 'overworld' | 'nether' | 'end'
  id: string // canonical id (lowercase, snake_case)
  kind: RegionKind
  /** When `kind` is `structure`, which POI family (matches regions-meta `structureFamilies`). */
  structureType?: string
  discover: {
    method: DiscoverMethod
    recipeId: RewardRecipeId
    commandIdOverride?: string
    displayNameOverride?: string
  }
  /** Biome breakdown from map scan. For kind: region and kind: water when a biome map is available. */
  biomes?: Array<{ biome: string; percentage: number }>
  /** Minecraft item category (e.g. ores, stone, wood). VZ price guide. */
  category?: string
  /** Up to 3 items for economy/discovery rewards. VZ price guide. */
  items?: Array<{ id: string; name: string }>
  /** Up to 3 theme pairs (A + B) from Storyteller's Automaton. */
  theme?: Array<{ a: string; b: string }>
  /** Free-form description for display, quest hooks, discovery. */
  description?: string
  /** Lore book page break anchors: phrases (text before each break). Stored separately from imports; survives re-import when anchors still match. */
  loreBookAnchors?: string[]
  /** Lore book description override: editable text for lore books. When set, used instead of description for export. Cleared on re-import. */
  loreBookDescription?: string
  /** Block position from regions-meta `coords` (navigation anchors for villages, hearts, nerves, souls, structures). */
  coords?: RegionCoords
}

export interface RegionCoords {
  x: number
  y?: number
  z: number
}

export interface OnboardingConfig {
  startRegionId: string
  teleport: {
    world: string
    x: number
    y?: number
    z: number
    yaw?: number
    pitch?: number
  }
}

export interface ServerSummary {
  id: string
  name: string
}

export interface ServerSummaryWithStats {
  id: string
  name: string
  regionCount: number
  villageCount: number
  heartCount: number
  nerveCount: number
  soulCount: number
  netherRegionCount: number
  netherHeartCount: number
  structureCount: number
  lastImportIso: string | null
}

export interface RegionsMetaRegionChange {
  id: string
  fields: string[]
}

export interface RegionsMetaProfileChange {
  label: string
  detail: string
}

/** Before/after summary for a regions-meta import. */
export interface RegionsMetaImportReport {
  added: string[]
  removed: string[]
  changed: RegionsMetaRegionChange[]
  unchanged: number
  /** Regions that kept their lore-book page-break anchors. */
  loreBookAnchorsKept: string[]
  /** Regions that stayed, but lost a lore-book description override. */
  loreBookDescriptionsCleared: string[]
  profile: RegionsMetaProfileChange[]
}

export interface ImportResult {
  success: boolean
  regionCount?: number
  error?: string
  report?: RegionsMetaImportReport
}

export type PreviewFileKind = 'new' | 'changed'

/** One output file whose body differs from what a build would write. */
export interface PreviewFileChange {
  /** Path relative to the output directory, using the layout the next build would write. */
  relativePath: string
  /**
   * ConditionalEvents file id or BookGUI filename, when the build screen can select that file.
   */
  fileId?: string
  kind: PreviewFileKind
  /** Unified diff of the header-stripped text. Absent for binaries. */
  unifiedDiff?: string
  /** Copied binary whose bytes differ. No line diff is available. */
  binary?: boolean
}

export interface PreviewPluginResult {
  id: string
  status: 'unchanged' | 'changed' | 'error'
  error?: string
  files: PreviewFileChange[]
}

export interface PreviewBuildInputs {
  outDir: string
  propagateToPluginFolders?: boolean
  buildTarget?: BuildTarget
  discordSrv?: DiscordSrvSettings
  mcTebexSubdomain?: string
  voteSites?: VotingPluginVoteSite[]
  includeTestSite?: boolean
  /**
   * When false, trailing spaces and a missing final newline count as preview changes.
   * Omitted means they are ignored.
   */
  ignoreTrailingWhitespace?: boolean
}

export interface PreviewChangesResult {
  success: boolean
  error?: string
  /**
   * Identifies the cached generated bodies for this preview.
   * File diffs are loaded separately with this id.
   */
  previewId?: string
  plugins?: PreviewPluginResult[]
}

export interface PreviewFileDiffResult {
  success: boolean
  error?: string
  unifiedDiff?: string
}

export interface BuildResult {
  success: boolean
  buildId?: string
  error?: string
  configSources?: {
    aa?: { path: string; isDefault: boolean }
    bookgui?: { path: string; isDefault: boolean }
    ce?: { path: string; isDefault: boolean }
    tab?: { path: string; isDefault: boolean }
    lm?: { path: string; isDefault: boolean }
    lmcd?: { path: string; isDefault: boolean }
    mc?: { path: string; isDefault: boolean }
    cw?: { path: string; isDefault: boolean }
    essentials?: { path: string; isDefault: boolean }
    discordsrv?: { path: string; isDefault: boolean }
    griefprevention?: { path: string; isDefault: boolean }
    crazycrates?: { path: string; isDefault: boolean }
    luckperms?: { path: string; isDefault: boolean }
    placeholderapi?: { path: string; isDefault: boolean }
    votingplugin?: { path: string; isDefault: boolean }
    explorationcore?: { path: string; isDefault: boolean }
  }
}

export interface BuildReport {
  buildId: string
  timestamp: string
  buildTarget?: BuildTarget
  regionCounts: {
    overworld: number
    nether: number
    hearts: number
    villages: number
    regions: number
    system: number
    structures: number
    water: number
  }
  computedCounts?: {
    overworldRegions: number
    overworldHearts: number
    overworldNerves: number
    overworldSouls: number
    netherRegions: number
    netherHearts: number
    villages: number
    total: number
  }
  generated: {
    aa: boolean
    bookgui: boolean
    ce: boolean
    tab: boolean
    lm: boolean
    lmcd?: boolean
    mc: boolean
    cw: boolean
    essentials?: boolean
    /** Present from builds that include DiscordSRV support; treat absent as false. */
    discordsrv?: boolean
    /** Bundled GriefPreventionData/config.yml copy; treat absent as false. */
    griefprevention?: boolean
    /** Bundled CrazyCrates config + crate YAML copies; treat absent as false. */
    crazycrates?: boolean
    /** Bundled LuckPerms .gz export (binary copy); treat absent as false. */
    luckperms?: boolean
    /** Bundled PlaceholderAPI tree (YAML + binaries); treat absent as false. */
    placeholderapi?: boolean
    /** VotingPlugin Config.yml + generated VoteSites.yml; treat absent as false. */
    votingplugin?: boolean
    /** ExplorationCore files; treat absent as false. */
    explorationcore?: boolean
  }
  configSources?: {
    aa?: { path: string; isDefault: boolean }
    bookgui?: { path: string; isDefault: boolean }
    ce?: { path: string; isDefault: boolean }
    tab?: { path: string; isDefault: boolean }
    lm?: { path: string; isDefault: boolean }
    lmcd?: { path: string; isDefault: boolean }
    mc?: { path: string; isDefault: boolean }
    cw?: { path: string; isDefault: boolean }
    essentials?: { path: string; isDefault: boolean }
    discordsrv?: { path: string; isDefault: boolean }
    griefprevention?: { path: string; isDefault: boolean }
    crazycrates?: { path: string; isDefault: boolean }
    luckperms?: { path: string; isDefault: boolean }
    placeholderapi?: { path: string; isDefault: boolean }
    votingplugin?: { path: string; isDefault: boolean }
    explorationcore?: { path: string; isDefault: boolean }
  }
  warnings: string[]
  errors: string[]
  /** Counter values persisted on the profile after this build (plugins that were emitted). */
  generatorVersionsSnapshot?: Partial<Record<GeneratorVersionKey, number>>
  /** Guide books written by this build, with the serial stamped on each file. */
  guideBookVersionsSnapshot?: Record<string, number>
  /** ConditionalEvents files written by this build, with the serial stamped on each file. */
  ceFileVersionsSnapshot?: Record<string, number>
  /** ExplorationCore files written by this build, with the serial stamped on each file. */
  ecoreFileVersionsSnapshot?: Record<string, number>
  /** CrazyCrates files written by this build, with the serial stamped on each file. */
  crazyCratesFileVersionsSnapshot?: Record<string, number>
  /** Short note; required for normal builds, optional for test builds. */
  buildNote?: string
  /** When true, generator versions were not bumped (test / iterative emit). */
  testBuild?: boolean
  /** When true, stored serials were reprinted with a normal header and were not bumped. */
  regenerate?: boolean
}

export interface DropTableItemOverride {
  chance?: number
  amount?: string
  minLevel?: number
  maxLevel?: number
}

export interface DropTableSelectedEntry {
  /** Stable row id so duplicate item selections can coexist. */
  entryId: string
  itemId: string
  override?: DropTableItemOverride
}

/** Per-server: references into the global drop table library. */
export interface DropTablesServerAssignment {
  libraryTableIds: string[]
}

/** One row in the global library (editable in Drop Table Library screen). */
export interface DropTableLibraryEntry {
  id: string
  /** LevelledMobs `drop-table` key in customdrops.yml (unique in library). */
  name: string
  description?: string
  /** Preferred v2 shape: ordered per-instance entries; supports duplicate item ids. */
  selectedEntries?: DropTableSelectedEntry[]
  /** Legacy shape retained for compatibility/migration. */
  selectedItems: string[]
  /** Legacy shape retained for compatibility/migration. */
  itemOverrides?: Record<string, DropTableItemOverride>
  createdAt: string
  updatedAt: string
}

/** Bundled `all.json` row for search / economy (normalized item id). */
export interface ItemIndexEntry {
  id: string
  rawKey: string
  name: string
  category?: string
  stack?: number | string
  unitBuy?: number
}

/** Resolved for LM / LMCD emit (main process build). */
export interface ResolvedDropTable {
  tableName: string
  libraryEntryId: string
  selectedEntries?: DropTableSelectedEntry[]
  selectedItems: string[]
  itemOverrides?: Record<string, DropTableItemOverride>
  itemValues: Record<string, number | undefined>
}

export interface DropTableLibraryDeleteResult {
  ok: boolean
  error?: string
  /** Servers that had this table id removed from their assignment lists. */
  removedFromServers?: { id: string; name: string }[]
}

/** Legacy fallback crate stems when a server has no library crate assignments. */
export type CrazyCratesBundledCrateStem = 'HeartCrate' | 'RegionCrate' | 'VillageCrate'

/** Per-server: references into the global CrazyCrates crate library. */
export interface CrazyCratesServerAssignment {
  libraryCrateIds: string[]
}

export type CratePrizeKind = 'item' | 'virtual_key'

export type CrateVirtualKeyId = 'heart' | 'region' | 'village' | 'nerve'

/** Global editor-only $ values per virtual key type (all crates). */
export type VirtualCrateKeyValues = Partial<Record<CrateVirtualKeyId, number>>

export interface CratePrizeOverride {
  weight?: number
  amount?: string
  displayName?: string
  /** Enchant id (snake_case) → level for CrazyCrates item string. */
  enchantments?: Record<string, number>
}

export interface EnchantIndexEntry {
  id: string
  name: string
  maxLevel: number
  category: string
  exclude: string[]
}

export interface ItemEnchantMeta {
  enchantable: boolean
  categories: string[]
}

export interface CratePrizeEntry {
  entryId: string
  /** Catalog item id, or sentinel id for virtual keys. */
  itemId: string
  prizeKind?: CratePrizeKind
  keyId?: CrateVirtualKeyId
  override?: CratePrizeOverride
}

/** One row in the global CrazyCrates crate library. */
export interface CrateLibraryEntry {
  id: string
  /** Display name in generated YAML (GUI title, broadcast, etc.). */
  name: string
  description?: string
  /** Output file basename without `.yml` under `CrazyCrates/crates/` (unique in library). */
  outputStem: string
  /** MiniMessage colour token without angle brackets, e.g. dark_purple. */
  accentTag?: string
  /** /crates GUI slot index. */
  crateSlot?: number
  /** Material id for the crate icon in the GUI. */
  guiItem?: string
  loreLine1?: string
  loreLine2?: string
  animationTitle?: string
  selectedPrizeEntries: CratePrizeEntry[]
  createdAt: string
  updatedAt: string
}

export interface CrateLibraryDeleteResult {
  ok: boolean
  error?: string
  removedFromServers?: { id: string; name: string }[]
}

/** Reward payload for one named milestone slot. */
export interface AAMilestoneReward {
  experience?: number
  /** Written at build time as `acb PLAYER +N` and `Display: N claimblocks`. */
  claimblocks?: number
  /** Item lines such as `"diamond 8"` or `["diamond 8", "emerald 16"]`. */
  items?: string | string[]
  command?: { execute: string[]; display?: string }
}

export interface AAMilestoneCategorySlots {
  first?: AAMilestoneReward
  half?: AAMilestoneReward
  all?: AAMilestoneReward
  quarter?: AAMilestoneReward
  threeQuarter?: AAMilestoneReward
}

export type AAMilestoneCategoryKey =
  | 'villages_discovered'
  | 'regions_discovered'
  | 'hearts_discovered'
  | 'nerves_discovered'
  | 'souls_discovered'
  | 'nether_regions_discovered'
  | 'nether_hearts_discovered'
  | 'structures_found'

/** Per-server: one global milestone rewards library preset (or bundled-only when null). */
export interface MilestoneRewardsServerAssignment {
  libraryProfileId: string | null
}

export interface MilestoneRewardsLibraryEntry {
  id: string
  name: string
  categories: Partial<Record<AAMilestoneCategoryKey, AAMilestoneCategorySlots>>
  createdAt: string
  updatedAt: string
}

export interface MilestoneRewardsLibraryDeleteResult {
  ok: boolean
  error?: string
  removedFromServers?: { id: string; name: string }[]
}

/** Resolved milestone reward slots applied when writing ExplorationCore milestones.yml. */
export interface ResolvedMilestoneRewards {
  profileId: string
  categories: Partial<Record<AAMilestoneCategoryKey, AAMilestoneCategorySlots>>
}

/** Resolved crate row for build emit (main process). */
export interface ResolvedCrazyCratesCrate {
  /** Present when emit came from a library assignment. */
  libraryEntryId?: string
  /** Denormalized for build (theme + overrides). */
  libraryEntry?: CrateLibraryEntry
  outputStem: string
  /** Legacy default trio only (no library row). */
  legacyStem?: CrazyCratesBundledCrateStem
}

/** Row for build history list (from saved report.json). */
export interface BuildListItem {
  buildId: string
  testBuild?: boolean
  regenerate?: boolean
  buildNote?: string
}

/** Single PM-generated path when comparing two plugin folder trees. */
export type PluginFolderCompareStatus =
  | 'identical'
  | 'different'
  | 'missing_left'
  | 'missing_right'
  | 'missing_both'
  | 'read_error'

export interface PluginFolderCompareFileResult {
  id: string
  label: string
  relativePath: string
  status: PluginFolderCompareStatus
  /** Unified diff when status is `different` */
  unifiedDiff?: string
  error?: string
}

export interface PluginFolderCompareResult {
  leftRoot: string
  rightRoot: string
  /** Set when bundled guide books could not be listed — BookGUI rows are omitted. */
  bookGuiWarning?: string
  /** Set when bundled PlaceholderAPI templates could not be listed — those rows are omitted. */
  placeholderApiWarning?: string
  files: PluginFolderCompareFileResult[]
  summary: {
    identical: number
    different: number
    missingLeft: number
    missingRight: number
    missingBoth: number
    readErrors: number
  }
}

export type PluginFolderCompareResponse =
  | { ok: true; result: PluginFolderCompareResult }
  | { ok: false; error: string }

/** Saved left/right plugins roots for the folder compare tool. */
export interface ComparePreset {
  id: string
  name: string
  leftPath: string
  rightPath: string
  updatedAt: string
}

export type ComparePresetMutationResult =
  | { ok: true; preset: ComparePreset }
  | { ok: false; error: string }

export type ComparePresetDeleteResult = { ok: true } | { ok: false; error: string }
