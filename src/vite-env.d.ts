/// <reference types="vite/client" />

// Extend Window interface for electronAPI
interface ElectronAPI {
  listServers: () => Promise<ServerSummaryWithStats[]>
  createServer: (name: string, serverName?: string) => Promise<ServerProfile>
  updateServerIdentity: (
    serverId: string,
    partial: { name?: string; serverName?: string }
  ) => Promise<ServerProfile | null>
  getServer: (serverId: string) => Promise<ServerProfile | null>
  deleteServer: (serverId: string) => Promise<{ success: boolean; error?: string }>
  setDiscordSrvSettings: (
    serverId: string,
    target: import('./types').BuildTarget,
    partial: import('./types').DiscordSrvSettings
  ) => Promise<void>
  importRegions: (
    serverId: string,
    world: 'overworld' | 'nether',
    filePath: string
  ) => Promise<ImportResult>
  importRegionsMeta: (
    serverId: string,
    world: 'overworld' | 'nether' | 'end',
    filePath: string
  ) => Promise<ImportResult>
  showImportDialog: () => Promise<string | null>
  updateOnboarding: (
    serverId: string,
    onboarding: OnboardingConfig
  ) => Promise<ServerProfile | null>
  updateRegionLoreBook: (
    serverId: string,
    regionId: string,
    updates: { anchors?: string[]; description?: string }
  ) => Promise<ServerProfile | null>
  scanItemIndex: () => Promise<{
    items: import('./types').ItemIndexEntry[]
    warnings: string[]
    sourcePath: string
  }>
  scanEnchantData: () => Promise<{
    enchants: import('./types').EnchantIndexEntry[]
    items: Record<string, import('./types').ItemEnchantMeta>
    warnings: string[]
    sourcePath: string
  }>
  listDropTableLibrary: () => Promise<import('./types').DropTableLibraryEntry[]>
  createDropTable: (input?: { name?: string; description?: string }) => Promise<import('./types').DropTableLibraryEntry>
  updateDropTable: (input: {
    id: string
    name?: string
    description?: string
    selectedEntries?: import('./types').DropTableSelectedEntry[]
    selectedItems?: string[]
    itemOverrides?: Record<string, import('./types').DropTableItemOverride>
  }) => Promise<import('./types').DropTableLibraryEntry>
  deleteDropTable: (id: string) => Promise<import('./types').DropTableLibraryDeleteResult>
  updateServerDropTables: (
    serverId: string,
    payload: { libraryTableIds: string[] }
  ) => Promise<ServerProfile | null>
  listCrateLibrary: () => Promise<import('./types').CrateLibraryEntry[]>
  createCrateLibraryEntry: (input?: {
    name?: string
    description?: string
    outputStem?: string
    accentTag?: string
    crateSlot?: number
    guiItem?: string
    loreLine1?: string
    loreLine2?: string
    animationTitle?: string
    selectedPrizeEntries?: import('./types').CratePrizeEntry[]
  }) => Promise<import('./types').CrateLibraryEntry>
  updateCrateLibraryEntry: (input: {
    id: string
    name?: string
    description?: string
    outputStem?: string
    accentTag?: string
    crateSlot?: number
    guiItem?: string
    loreLine1?: string
    loreLine2?: string
    animationTitle?: string
    selectedPrizeEntries?: import('./types').CratePrizeEntry[]
  }) => Promise<import('./types').CrateLibraryEntry>
  deleteCrateLibraryEntry: (id: string) => Promise<import('./types').CrateLibraryDeleteResult>
  getVirtualCrateKeyValues: () => Promise<import('./types').VirtualCrateKeyValues>
  setVirtualCrateKeyValues: (
    values: import('./types').VirtualCrateKeyValues
  ) => Promise<import('./types').VirtualCrateKeyValues>
  updateServerCrazyCrates: (
    serverId: string,
    payload: { libraryCrateIds: string[] }
  ) => Promise<ServerProfile | null>
  updateServerVotingPlugin: (
    serverId: string,
    payload: { voteSites?: import('./types').VotingPluginVoteSite[]; includeTestSite?: boolean }
  ) => Promise<ServerProfile | null>
  listMilestoneRewardsLibrary: () => Promise<import('./types').MilestoneRewardsLibraryEntry[]>
  listCeRewardCatalog: () => Promise<import('./types').CeRewardCatalogEntry[]>
  createMilestoneRewardsProfile: (input?: {
    name?: string
  }) => Promise<import('./types').MilestoneRewardsLibraryEntry>
  updateMilestoneRewardsProfile: (input: {
    id: string
    name?: string
    categories?: Partial<Record<import('./types').AAMilestoneCategoryKey, import('./types').AAMilestoneCategorySlots>>
  }) => Promise<import('./types').MilestoneRewardsLibraryEntry>
  deleteMilestoneRewardsProfile: (id: string) => Promise<import('./types').MilestoneRewardsLibraryDeleteResult>
  updateServerMilestoneRewards: (
    serverId: string,
    payload: { libraryProfileId: string | null }
  ) => Promise<ServerProfile | null>
  updateServerBuildOutput: (
    serverId: string,
    payload: {
      outputDirectory?: string
      propagateToPluginFolders?: boolean
      outputPathPresets?: import('./types').OutputPathPreset[]
    }
  ) => Promise<ServerProfile | null>
  buildConfigs: (
    serverId: string,
    inputs: {
      generateAA?: boolean
      generateBookGUI?: boolean
      guideBooks?: string[]
      generateCE?: boolean
      ceFiles?: string[]
      generateTAB?: boolean
      generateLM?: boolean
      generateLMCustomDrops?: boolean
      generateMC?: boolean
      generateCW?: boolean
      generateDiscordSRV?: boolean
      generateGriefPrevention?: boolean
      generateCrazyCrates?: boolean
      generateLuckPerms?: boolean
      generatePlaceholderAPI?: boolean
      generateVotingPlugin?: boolean
      generateExplorationCore?: boolean
      ecoreFiles?: string[]
      buildTarget?: import('./types').BuildTarget
      discordSrv?: import('./types').DiscordSrvSettings
      mcTebexSubdomain?: string
      outDir: string
      propagateToPluginFolders?: boolean
      testBuild?: boolean
      regenerate?: boolean
      buildNote?: string
    }
  ) => Promise<BuildResult>
  previewBuildChanges: (
    serverId: string,
    inputs: import('./types').PreviewBuildInputs
  ) => Promise<import('./types').PreviewChangesResult>
  previewBuildFileDiff: (
    previewId: string,
    relativePath: string,
    ignoreTrailingWhitespace: boolean
  ) => Promise<import('./types').PreviewFileDiffResult>
  showOutputDialog: () => Promise<string | null>
  showFolderDialog: (title: string, defaultPath?: string) => Promise<string | null>
  openPathInExplorer: (path: string) => Promise<{ success: boolean; error?: string }>
  comparePluginFolders: (
    leftRoot: string,
    rightRoot: string
  ) => Promise<import('./types').PluginFolderCompareResponse>
  listComparePresets: () => Promise<import('./types').ComparePreset[]>
  saveComparePreset: (input: {
    name: string
    leftPath: string
    rightPath: string
  }) => Promise<import('./types').ComparePresetMutationResult>
  updateComparePreset: (input: {
    id: string
    name: string
    leftPath: string
    rightPath: string
  }) => Promise<import('./types').ComparePresetMutationResult>
  deleteComparePreset: (id: string) => Promise<import('./types').ComparePresetDeleteResult>
  exportLoreBooks: (
    serverId: string,
    inputs: { outDir: string; author?: string }
  ) => Promise<{ success: boolean; count?: number; error?: string }>
  readBuildReport: (serverId: string, buildId: string) => Promise<BuildReport | null>
  listBuilds: (serverId: string) => Promise<import('./types').BuildListItem[]>
}

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}

// Re-export types for use in renderer
import type {
  ServerSummary,
  ServerSummaryWithStats,
  ServerProfile,
  ImportResult,
  BuildResult,
  BuildReport,
  OnboardingConfig,
} from './types'

export {}
