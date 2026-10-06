import type { GeneratorVersionKey } from '../../types'

export const OUTPUT_PATH_PRESETS_KEY = 'mcpm.outputPathPresets.v1'

export interface OutputPathPreset {
  path: string
  lastUsedAt: string
  name?: string
}

/** Short label from the path when no custom preset name is set. */
export function derivePresetNameFromPath(path: string): string {
  const normalized = path.trim().replace(/\\/g, '/').replace(/\/+$/, '')
  const segments = normalized.split('/').filter(Boolean)
  if (segments.length === 0) return path.trim()

  const last = segments[segments.length - 1]!.toLowerCase()
  if (last === 'plugins' || last === 'plugins next' || last === 'plugins-next') {
    const parent = segments[segments.length - 2]
    if (parent) return parent
  }
  return segments[segments.length - 1]!
}

export function getOutputPathPresetLabel(preset: OutputPathPreset): string {
  const custom = preset.name?.trim()
  if (custom) return custom
  return derivePresetNameFromPath(preset.path)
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
          typeof item.lastUsedAt === 'string' &&
          (typeof item.name === 'undefined' || typeof item.name === 'string')
      )
      .sort((a, b) => Date.parse(b.lastUsedAt) - Date.parse(a.lastUsedAt))
  } catch {
    return []
  }
}

export function saveOutputPathPresets(presets: OutputPathPreset[]): void {
  window.localStorage.setItem(OUTPUT_PATH_PRESETS_KEY, JSON.stringify(presets))
}

/** Server detail nav sections linked from build plugin dependency hints. */
export type BuildDependencySection =
  | 'import'
  | 'regions'
  | 'onboarding'
  | 'dropTables'
  | 'crates'
  | 'milestoneRewards'

export const BUILD_DEPENDENCY_SECTION_LABELS: Record<BuildDependencySection, string> = {
  import: 'Import Regions',
  regions: 'Regions',
  onboarding: 'Onboarding',
  dropTables: 'Drop Tables',
  crates: 'Crates',
  milestoneRewards: 'Milestone rewards',
}

export const BUILD_PLUGINS = [
  {
    id: 'aa',
    label: 'AdvancedAchievements',
    generateKey: 'generateAA',
    usesSections: ['regions', 'milestoneRewards'] as const,
  },
  {
    id: 'bookgui',
    label: 'BookGUI',
    generateKey: 'generateBookGUI',
    usesSections: ['regions'] as const,
    usesSectionsNote: 'regions with lore',
  },
  { id: 'discordsrv', label: 'DiscordSRV', generateKey: 'generateDiscordSRV', hasBuildConfig: true },
  { id: 'essentials', label: 'EssentialsX', generateKey: 'generateEssentials' },
  { id: 'cw', label: 'CommandWhitelist', generateKey: 'generateCW' },
  {
    id: 'ce',
    label: 'ConditionalEvents',
    generateKey: 'generateCE',
    usesSections: ['regions', 'onboarding'] as const,
  },
  {
    id: 'explorationcore',
    label: 'ExplorationCore',
    generateKey: 'generateExplorationCore',
    usesSections: ['regions'] as const,
  },
  {
    id: 'crazycrates',
    label: 'CrazyCrates',
    generateKey: 'generateCrazyCrates',
    usesSections: ['crates'] as const,
  },
  {
    id: 'lm',
    label: 'LevelledMobs',
    generateKey: 'generateLM',
    usesSections: ['regions'] as const,
  },
  {
    id: 'lmcd',
    label: 'LevelledMobs CustomDrops',
    generateKey: 'generateLMCustomDrops',
    usesSections: ['dropTables', 'regions'] as const,
  },
  { id: 'luckperms', label: 'LuckPerms', generateKey: 'generateLuckPerms' },
  { id: 'mc', label: 'MyCommand', generateKey: 'generateMC', hasBuildConfig: true },
  { id: 'placeholderapi', label: 'PlaceholderAPI', generateKey: 'generatePlaceholderAPI' },
  { id: 'votingplugin', label: 'VotingPlugin', generateKey: 'generateVotingPlugin', hasBuildConfig: true },
  {
    id: 'tab',
    label: 'TAB',
    generateKey: 'generateTAB',
    usesSections: ['regions'] as const,
  },
  { id: 'griefprevention', label: 'GriefPreventionData', generateKey: 'generateGriefPrevention' },
] as const

export type BuildPluginId = (typeof BUILD_PLUGINS)[number]['id']

export const PLUGIN_VERSION_KEY_BY_ID: Record<BuildPluginId, GeneratorVersionKey> = {
  aa: 'aa',
  bookgui: 'bookgui',
  discordsrv: 'discordsrv',
  essentials: 'essentials',
  cw: 'cw',
  ce: 'ce',
  explorationcore: 'explorationcore',
  crazycrates: 'crazycrates',
  lm: 'lm',
  lmcd: 'lmcd',
  luckperms: 'luckperms',
  mc: 'mc',
  placeholderapi: 'placeholderapi',
  votingplugin: 'votingplugin',
  tab: 'tab',
  griefprevention: 'griefprevention',
}

export function getInitialPluginOptions(): Record<BuildPluginId, { generate: boolean }> {
  return BUILD_PLUGINS.reduce(
    (acc, p) => {
      acc[p.id] = { generate: false }
      return acc
    },
    {} as Record<BuildPluginId, { generate: boolean }>
  )
}
