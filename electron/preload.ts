import { contextBridge, ipcRenderer } from 'electron'
import type {
  ServerProfile,
  ServerSummaryWithStats,
  ImportResult,
  BuildResult,
  BuildReport,
  PreviewBuildInputs,
  PreviewChangesResult,
  PreviewFileDiffResult,
  BuildListItem,
  OnboardingConfig,
  RegionRecord,
  DiscordSrvSettings,
  BuildTarget,
  PluginFolderCompareResponse,
  ComparePreset,
  ComparePresetMutationResult,
  ComparePresetDeleteResult,
  ItemIndexEntry,
  DropTableLibraryEntry,
  DropTableLibraryDeleteResult,
  DropTableItemOverride,
  DropTableSelectedEntry,
  CrateLibraryEntry,
  CrateLibraryDeleteResult,
  CratePrizeEntry,
  MilestoneRewardsLibraryEntry,
  MilestoneRewardsLibraryDeleteResult,
  AAMilestoneCategoryKey,
  AAMilestoneCategorySlots,
  CeRewardCatalogEntry,
  OutputPathPreset,
} from './types'

// Define the IPC API interface
export interface ElectronAPI {
  // Server profile management
  listServers: () => Promise<ServerSummaryWithStats[]>
  createServer: (name: string, serverName?: string) => Promise<ServerProfile>
  updateServerIdentity: (
    serverId: string,
    partial: { name?: string; serverName?: string }
  ) => Promise<ServerProfile | null>
  getServer: (serverId: string) => Promise<ServerProfile>
  deleteServer: (serverId: string) => Promise<{ success: boolean; error?: string }>
  setDiscordSrvSettings: (
    serverId: string,
    target: BuildTarget,
    partial: DiscordSrvSettings
  ) => Promise<void>
  
  // Region import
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
  
  // Onboarding
  updateOnboarding: (
    serverId: string,
    onboarding: OnboardingConfig
  ) => Promise<ServerProfile>
  updateRegionLoreBook: (
    serverId: string,
    regionId: string,
    updates: { anchors?: string[]; description?: string }
  ) => Promise<ServerProfile | null>
  scanItemIndex: () => Promise<{ items: ItemIndexEntry[]; warnings: string[]; sourcePath: string }>
  scanEnchantData: () => Promise<{
    enchants: import('@shared/types').EnchantIndexEntry[]
    items: Record<string, import('@shared/types').ItemEnchantMeta>
    warnings: string[]
    sourcePath: string
  }>
  listDropTableLibrary: () => Promise<DropTableLibraryEntry[]>
  createDropTable: (input?: { name?: string; description?: string }) => Promise<DropTableLibraryEntry>
  updateDropTable: (input: {
    id: string
    name?: string
    description?: string
    selectedEntries?: DropTableSelectedEntry[]
    selectedItems?: string[]
    itemOverrides?: Record<string, DropTableItemOverride>
  }) => Promise<DropTableLibraryEntry>
  deleteDropTable: (id: string) => Promise<DropTableLibraryDeleteResult>
  updateServerDropTables: (
    serverId: string,
    payload: { libraryTableIds: string[] }
  ) => Promise<ServerProfile | null>
  listCrateLibrary: () => Promise<CrateLibraryEntry[]>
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
    selectedPrizeEntries?: CratePrizeEntry[]
  }) => Promise<CrateLibraryEntry>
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
    selectedPrizeEntries?: CratePrizeEntry[]
  }) => Promise<CrateLibraryEntry>
  deleteCrateLibraryEntry: (id: string) => Promise<CrateLibraryDeleteResult>
  updateServerCrazyCrates: (
    serverId: string,
    payload: { libraryCrateIds: string[] }
  ) => Promise<ServerProfile | null>
  updateServerVotingPlugin: (
    serverId: string,
    payload: { voteSites?: { siteId?: string; serviceSite: string; voteUrl: string }[]; includeTestSite?: boolean }
  ) => Promise<ServerProfile | null>
  listMilestoneRewardsLibrary: () => Promise<MilestoneRewardsLibraryEntry[]>
  listCeRewardCatalog: () => Promise<CeRewardCatalogEntry[]>
  createMilestoneRewardsProfile: (input?: { name?: string }) => Promise<MilestoneRewardsLibraryEntry>
  updateMilestoneRewardsProfile: (input: {
    id: string
    name?: string
    categories?: Partial<Record<AAMilestoneCategoryKey, AAMilestoneCategorySlots>>
  }) => Promise<MilestoneRewardsLibraryEntry>
  deleteMilestoneRewardsProfile: (id: string) => Promise<MilestoneRewardsLibraryDeleteResult>
  updateServerMilestoneRewards: (
    serverId: string,
    payload: { libraryProfileId: string | null }
  ) => Promise<ServerProfile | null>
  updateServerBuildOutput: (
    serverId: string,
    payload: {
      outputDirectory?: string
      propagateToPluginFolders?: boolean
      outputPathPresets?: OutputPathPreset[]
    }
  ) => Promise<ServerProfile | null>

  // Build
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
      buildTarget?: BuildTarget
      discordSrv?: DiscordSrvSettings
      mcTebexSubdomain?: string
      outDir: string
      propagateToPluginFolders?: boolean
      testBuild?: boolean
      regenerate?: boolean
      buildNote?: string
    }
  ) => Promise<BuildResult>
  previewBuildChanges: (serverId: string, inputs: PreviewBuildInputs) => Promise<PreviewChangesResult>
  previewBuildFileDiff: (
    previewId: string,
    relativePath: string,
    ignoreTrailingWhitespace: boolean
  ) => Promise<PreviewFileDiffResult>
  showOutputDialog: () => Promise<string | null>
  showFolderDialog: (title: string, defaultPath?: string) => Promise<string | null>
  openPathInExplorer: (path: string) => Promise<{ success: boolean; error?: string }>
  comparePluginFolders: (leftRoot: string, rightRoot: string) => Promise<PluginFolderCompareResponse>
  listComparePresets: () => Promise<ComparePreset[]>
  saveComparePreset: (input: {
    name: string
    leftPath: string
    rightPath: string
  }) => Promise<ComparePresetMutationResult>
  updateComparePreset: (input: {
    id: string
    name: string
    leftPath: string
    rightPath: string
  }) => Promise<ComparePresetMutationResult>
  deleteComparePreset: (id: string) => Promise<ComparePresetDeleteResult>
  exportLoreBooks: (
    serverId: string,
    inputs: { outDir: string; author?: string }
  ) => Promise<{ success: boolean; count?: number; error?: string }>
  
  // Build reports
  readBuildReport: (serverId: string, buildId: string) => Promise<BuildReport | null>
  listBuilds: (serverId: string) => Promise<BuildListItem[]>
}

// Expose API to renderer
contextBridge.exposeInMainWorld('electronAPI', {
  listServers: () => ipcRenderer.invoke('list-servers'),
  createServer: (name: string, serverName?: string) =>
    ipcRenderer.invoke('create-server', name, serverName),
  updateServerIdentity: (serverId: string, partial: { name?: string; serverName?: string }) =>
    ipcRenderer.invoke('update-server-identity', serverId, partial),
  getServer: (serverId: string) => ipcRenderer.invoke('get-server', serverId),
  deleteServer: (serverId: string) => ipcRenderer.invoke('delete-server', serverId),
  setDiscordSrvSettings: (serverId: string, target: BuildTarget, partial: DiscordSrvSettings) =>
    ipcRenderer.invoke('set-discordsrv-settings', serverId, target, partial),
  importRegions: (serverId: string, world: 'overworld' | 'nether', filePath: string) =>
    ipcRenderer.invoke('import-regions', serverId, world, filePath),
  importRegionsMeta: (serverId: string, world: 'overworld' | 'nether' | 'end', filePath: string) =>
    ipcRenderer.invoke('import-regions-meta', serverId, world, filePath),
  showImportDialog: () => ipcRenderer.invoke('show-import-dialog'),
  updateOnboarding: (serverId: string, onboarding: OnboardingConfig) =>
    ipcRenderer.invoke('update-onboarding', serverId, onboarding),
  updateRegionLoreBook: (serverId: string, regionId: string, updates: { anchors?: string[]; description?: string }) =>
    ipcRenderer.invoke('update-region-lore-book', serverId, regionId, updates),
  scanItemIndex: () => ipcRenderer.invoke('scan-item-index'),
  scanEnchantData: () => ipcRenderer.invoke('scan-enchant-data'),
  listDropTableLibrary: () => ipcRenderer.invoke('list-drop-table-library'),
  createDropTable: (input?: { name?: string; description?: string }) =>
    ipcRenderer.invoke('create-drop-table', input),
  updateDropTable: (input: {
    id: string
    name?: string
    description?: string
    selectedEntries?: DropTableSelectedEntry[]
    selectedItems?: string[]
    itemOverrides?: Record<string, DropTableItemOverride>
  }) => ipcRenderer.invoke('update-drop-table', input),
  deleteDropTable: (id: string) => ipcRenderer.invoke('delete-drop-table', id),
  updateServerDropTables: (serverId: string, payload: { libraryTableIds: string[] }) =>
    ipcRenderer.invoke('update-server-drop-tables', serverId, payload),
  listCrateLibrary: () => ipcRenderer.invoke('list-crate-library'),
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
    selectedPrizeEntries?: CratePrizeEntry[]
  }) => ipcRenderer.invoke('create-crate-library-entry', input),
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
    selectedPrizeEntries?: CratePrizeEntry[]
  }) => ipcRenderer.invoke('update-crate-library-entry', input),
  deleteCrateLibraryEntry: (id: string) => ipcRenderer.invoke('delete-crate-library-entry', id),
  getVirtualCrateKeyValues: () => ipcRenderer.invoke('get-virtual-crate-key-values'),
  setVirtualCrateKeyValues: (values: import('./types').VirtualCrateKeyValues) =>
    ipcRenderer.invoke('set-virtual-crate-key-values', values),
  updateServerCrazyCrates: (serverId: string, payload: { libraryCrateIds: string[] }) =>
    ipcRenderer.invoke('update-server-crazy-crates', serverId, payload),
  updateServerVotingPlugin: (
    serverId: string,
    payload: { voteSites?: { siteId?: string; serviceSite: string; voteUrl: string }[]; includeTestSite?: boolean }
  ) => ipcRenderer.invoke('update-server-voting-plugin', serverId, payload),
  listMilestoneRewardsLibrary: () => ipcRenderer.invoke('list-milestone-rewards-library'),
  listCeRewardCatalog: () => ipcRenderer.invoke('list-ce-reward-catalog'),
  createMilestoneRewardsProfile: (input?: { name?: string }) =>
    ipcRenderer.invoke('create-milestone-rewards-profile', input),
  updateMilestoneRewardsProfile: (input: {
    id: string
    name?: string
    categories?: Partial<Record<AAMilestoneCategoryKey, AAMilestoneCategorySlots>>
  }) => ipcRenderer.invoke('update-milestone-rewards-profile', input),
  deleteMilestoneRewardsProfile: (id: string) =>
    ipcRenderer.invoke('delete-milestone-rewards-profile', id),
  updateServerMilestoneRewards: (serverId: string, payload: { libraryProfileId: string | null }) =>
    ipcRenderer.invoke('update-server-milestone-rewards', serverId, payload),
  updateServerBuildOutput: (
    serverId: string,
    payload: {
      outputDirectory?: string
      propagateToPluginFolders?: boolean
      outputPathPresets?: OutputPathPreset[]
    }
  ) => ipcRenderer.invoke('update-server-build-output', serverId, payload),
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
      buildTarget?: BuildTarget
      discordSrv?: DiscordSrvSettings
      mcTebexSubdomain?: string
      outDir: string
      propagateToPluginFolders?: boolean
      testBuild?: boolean
      regenerate?: boolean
      buildNote?: string
    }
  ) => ipcRenderer.invoke('build-configs', serverId, inputs),
  previewBuildChanges: (serverId: string, inputs: PreviewBuildInputs) =>
    ipcRenderer.invoke('preview-build-changes', serverId, inputs),
  previewBuildFileDiff: (previewId: string, relativePath: string, ignoreTrailingWhitespace: boolean) =>
    ipcRenderer.invoke('preview-build-file-diff', previewId, relativePath, ignoreTrailingWhitespace),
  showOutputDialog: () => ipcRenderer.invoke('show-output-dialog'),
  showFolderDialog: (title: string, defaultPath?: string) =>
    ipcRenderer.invoke('show-folder-dialog', title, defaultPath),
  openPathInExplorer: (path: string) => ipcRenderer.invoke('open-path-in-explorer', path),
  comparePluginFolders: (leftRoot: string, rightRoot: string) =>
    ipcRenderer.invoke('compare-plugin-folders', leftRoot, rightRoot),
  listComparePresets: () => ipcRenderer.invoke('list-compare-presets'),
  saveComparePreset: (input: { name: string; leftPath: string; rightPath: string }) =>
    ipcRenderer.invoke('save-compare-preset', input),
  updateComparePreset: (input: { id: string; name: string; leftPath: string; rightPath: string }) =>
    ipcRenderer.invoke('update-compare-preset', input),
  deleteComparePreset: (id: string) => ipcRenderer.invoke('delete-compare-preset', id),
  exportLoreBooks: (serverId: string, inputs: { outDir: string; author?: string }) =>
    ipcRenderer.invoke('export-lore-books', serverId, inputs),
  readBuildReport: (serverId: string, buildId: string) =>
    ipcRenderer.invoke('read-build-report', serverId, buildId),
  listBuilds: (serverId: string) => ipcRenderer.invoke('list-builds', serverId),
} as ElectronAPI)

// Extend Window interface for TypeScript
declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}
