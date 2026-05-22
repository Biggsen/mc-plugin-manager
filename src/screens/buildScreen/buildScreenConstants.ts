import type { GeneratorVersionKey } from '../../types'

export const OUTPUT_PATH_PRESETS_KEY = 'mcpm.outputPathPresets.v1'

export interface OutputPathPreset {
  path: string
  lastUsedAt: string
}

export function loadOutputPathPresets(): OutputPathPreset[] {
  try {
    const raw = window.localStorage.getItem(OUTPUT_PATH_PRESETS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter(
        (item): item is OutputPathPreset =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof item.path === 'string' &&
          item.path.trim().length > 0 &&
          typeof item.lastUsedAt === 'string'
      )
      .sort((a, b) => Date.parse(b.lastUsedAt) - Date.parse(a.lastUsedAt))
  } catch {
    return []
  }
}

export function saveOutputPathPresets(presets: OutputPathPreset[]): void {
  window.localStorage.setItem(OUTPUT_PATH_PRESETS_KEY, JSON.stringify(presets))
}

export const BUILD_PLUGINS = [
  { id: 'aa', label: 'AdvancedAchievements', overrideLabel: 'AdvancedAchievements config.yml (optional override)', dialogTitle: 'Select AdvancedAchievements config.yml', generateKey: 'generateAA', pathKey: 'aaPath' },
  { id: 'bookgui', label: 'BookGUI', generateKey: 'generateBookGUI', overrideLabel: undefined, dialogTitle: undefined, pathKey: undefined },
  { id: 'discordsrv', label: 'DiscordSRV', generateKey: 'generateDiscordSRV', overrideLabel: undefined, dialogTitle: undefined, pathKey: undefined },
  { id: 'essentials', label: 'EssentialsX', generateKey: 'generateEssentials', overrideLabel: undefined, dialogTitle: undefined, pathKey: undefined },
  { id: 'cw', label: 'CommandWhitelist', overrideLabel: 'CommandWhitelist config.yml (optional override)', dialogTitle: 'Select CommandWhitelist config.yml', generateKey: 'generateCW', pathKey: 'cwPath' },
  { id: 'ce', label: 'ConditionalEvents', overrideLabel: 'ConditionalEvents config.yml (optional override)', dialogTitle: 'Select ConditionalEvents config.yml', generateKey: 'generateCE', pathKey: 'cePath' },
  { id: 'crazycrates', label: 'CrazyCrates', generateKey: 'generateCrazyCrates', overrideLabel: undefined, dialogTitle: undefined, pathKey: undefined },
  { id: 'lm', label: 'LevelledMobs', overrideLabel: 'LevelledMobs rules.yml (optional override)', dialogTitle: 'Select LevelledMobs rules.yml', generateKey: 'generateLM', pathKey: 'lmPath' },
  { id: 'lmcd', label: 'LevelledMobs CustomDrops', overrideLabel: 'LevelledMobs customdrops.yml (optional override)', dialogTitle: 'Select LevelledMobs customdrops.yml', generateKey: 'generateLMCustomDrops', pathKey: 'lmCustomDropsPath' },
  { id: 'luckperms', label: 'LuckPerms', generateKey: 'generateLuckPerms', overrideLabel: undefined, dialogTitle: undefined, pathKey: undefined },
  { id: 'mc', label: 'MyCommand', overrideLabel: 'MyCommand commands.yml (optional override)', dialogTitle: 'Select MyCommand commands.yml', generateKey: 'generateMC', pathKey: 'mcPath' },
  { id: 'placeholderapi', label: 'PlaceholderAPI', generateKey: 'generatePlaceholderAPI', overrideLabel: undefined, dialogTitle: undefined, pathKey: undefined },
  { id: 'tab', label: 'TAB', overrideLabel: 'TAB config.yml (optional override)', dialogTitle: 'Select TAB config.yml', generateKey: 'generateTAB', pathKey: 'tabPath' },
  { id: 'griefprevention', label: 'GriefPreventionData', generateKey: 'generateGriefPrevention', overrideLabel: undefined, dialogTitle: undefined, pathKey: undefined },
  {
    id: 'worldguardregions',
    label: 'WorldGuard regions.yml (overworld)',
    overrideLabel: 'Overworld regions.yml (Region Forge export)',
    dialogTitle: 'Select overworld WorldGuard regions.yml',
    generateKey: 'generateWorldGuardRegions',
    pathKey: 'worldGuardRegionsPath',
  },
  {
    id: 'worldguardregionsnether',
    label: 'WorldGuard regions.yml (nether)',
    overrideLabel: 'Nether regions.yml (Region Forge export)',
    dialogTitle: 'Select nether WorldGuard regions.yml',
    generateKey: 'generateWorldGuardRegionsNether',
    pathKey: 'worldGuardRegionsNetherPath',
  },
] as const

export type BuildPluginId = (typeof BUILD_PLUGINS)[number]['id']

export const PLUGIN_VERSION_KEY_BY_ID: Record<BuildPluginId, GeneratorVersionKey> = {
  aa: 'aa',
  bookgui: 'bookgui',
  discordsrv: 'discordsrv',
  essentials: 'essentials',
  cw: 'cw',
  ce: 'ce',
  crazycrates: 'crazycrates',
  lm: 'lm',
  lmcd: 'lmcd',
  luckperms: 'luckperms',
  mc: 'mc',
  placeholderapi: 'placeholderapi',
  tab: 'tab',
  griefprevention: 'griefprevention',
  worldguardregions: 'worldguardregions',
  worldguardregionsnether: 'worldguardregionsnether',
}

export function getInitialPluginOptions(): Record<BuildPluginId, { generate: boolean; path: string }> {
  return BUILD_PLUGINS.reduce(
    (acc, p) => {
      acc[p.id] = { generate: false, path: '' }
      return acc
    },
    {} as Record<BuildPluginId, { generate: boolean; path: string }>
  )
}
