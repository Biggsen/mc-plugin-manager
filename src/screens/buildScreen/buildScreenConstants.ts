import { sanitizeServerName } from '@shared/stringFormatters'
import type { GeneratorVersionKey, OutputPathPreset } from '../../types'

export type { OutputPathPreset }

export const OUTPUT_PATH_PRESETS_KEY = 'mcpm.outputPathPresets.v1'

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
          (typeof item.name === 'undefined' || typeof item.name === 'string') &&
          (typeof item.propagateToPluginFolders === 'undefined' ||
            typeof item.propagateToPluginFolders === 'boolean')
      )
      .sort((a, b) => Date.parse(b.lastUsedAt) - Date.parse(a.lastUsedAt))
  } catch {
    return []
  }
}

export function saveOutputPathPresets(presets: OutputPathPreset[]): void {
  window.localStorage.setItem(OUTPUT_PATH_PRESETS_KEY, JSON.stringify(presets))
}

function presetMatchesServer(preset: OutputPathPreset, serverName: string): boolean {
  const haystack = `${preset.name ?? ''} ${preset.path}`.toLowerCase()
  const name = serverName.trim().toLowerCase()
  if (name.length >= 3 && haystack.includes(name)) return true
  const slug = sanitizeServerName(serverName)
  if (slug.length >= 3 && haystack.includes(slug)) return true
  const token = name.split(/\s+/)[0] ?? ''
  if (token.length >= 4 && haystack.includes(token)) return true
  return false
}

/** Pull this server's folders out of the old global preset list. */
export function claimOutputPathPresets(
  serverName: string,
  currentOutputDirectory: string | undefined,
  globalPresets: OutputPathPreset[]
): { claimed: OutputPathPreset[]; remaining: OutputPathPreset[] } {
  const current = currentOutputDirectory?.trim() ?? ''
  const claimed: OutputPathPreset[] = []
  const remaining: OutputPathPreset[] = []
  for (const preset of globalPresets) {
    if (preset.path === current || presetMatchesServer(preset, serverName)) {
      claimed.push(preset)
    } else {
      remaining.push(preset)
    }
  }
  if (current && !claimed.some((preset) => preset.path === current)) {
    claimed.push({ path: current, lastUsedAt: new Date().toISOString() })
  }
  claimed.sort((a, b) => Date.parse(b.lastUsedAt) - Date.parse(a.lastUsedAt))
  return { claimed, remaining }
}

/** Claim matching presets and drop them from the global localStorage list. */
export function takeClaimedOutputPathPresets(
  serverName: string,
  currentOutputDirectory: string | undefined
): { claimed: OutputPathPreset[]; previousGlobal: OutputPathPreset[] } {
  const previousGlobal = loadOutputPathPresets()
  const { claimed, remaining } = claimOutputPathPresets(
    serverName,
    currentOutputDirectory,
    previousGlobal
  )
  saveOutputPathPresets(remaining)
  return { claimed, previousGlobal }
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
