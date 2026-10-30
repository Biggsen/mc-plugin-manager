const yaml = require('yaml')

import type { RegionRecord } from './types'
import { computeRegionCounts } from './utils/regionStats'

export { computeRegionCounts }

/**
 * Generate header section with server name
 */
function generateHeader(serverName: string): string[] {
  return [
    '<#FFFFFF>&m                                                </#FFFF00>',
    `&3&l${serverName}`,
    '&r&7&l>> %animation:Welcome%&3 &l%player%&7&l! &7&l<<',
    '&r&7Online players: &f%online%',
    '',
  ]
}

/**
 * Generate footer section with top explorers.
 * Discord hint line matches CommandWhitelist: only when DiscordSRV invite URL is set.
 */
function generateFooter(discordInvite: string = ''): string[] {
  const hasInvite = Boolean(discordInvite && String(discordInvite).trim())
  return [
    '',
    '&d%condition:top-explorers-title%',
    '&b%condition:top-explorer-1%',
    '&b%condition:top-explorer-2%',
    '&b%condition:top-explorer-3%',
    '&b%condition:top-explorer-4%',
    '&b%condition:top-explorer-5%',
    '',
    ...(hasInvite ? ['&bDiscord: &7/discord'] : []),
    '<#FFFFFF>&m                                                </#FFFF00>',
  ]
}

const COMPASS_COORDS_LINE = '&2🧭 %player_direction%||&7%player_x% %player_y% %player_z%'
const SCOREBOARD_DIVIDER_LINE = '%animation:MyAnimation1%'
/** Scoreboard lines are left-aligned; the spaces sit this under the divider. */
const EXPLORATION_HINT_LINE = '&7   /exploration'
const REGION_CURRENT_LINE = '&eRegion&7:||%exploration_current_region%'
const VILLAGE_LABEL = '&eVillage&7:'
const STRUCTURE_LABEL = '&eStructure&7:'
const VILLAGE_VALUE = '&f%exploration_current_village%'
const STRUCTURE_VALUE = '&f%exploration_current_structure%'
const LOCATION_SCOREBOARD_DISPLAY_CONDITION =
  '%player-version-id%>=765;%bedrock%=false;%condition:location-worlds%=true'

/** Worlds that show the location scoreboard. OR lives here so the display condition stays AND-only. */
const LOCATION_WORLDS_CONDITION: Record<string, unknown> = {
  conditions: ['%world%=world', '%world%=world_nether'],
  type: 'OR',
  true: 'true',
  false: 'false',
}

/** Empty unless the player is in the overworld and the placeholder is a real name. */
function presentPlaceLine(placeholder: string, line: string): Record<string, unknown> {
  return {
    conditions: ['%world%=world', `${placeholder}!=-`, `${placeholder}!=`],
    type: 'AND',
    true: line,
    false: '',
  }
}

function generateLocationScoreboard(serverName: string): Record<string, unknown> {
  return {
    title: `<#E0B11E>${serverName}</#FF0000>`,
    'display-condition': LOCATION_SCOREBOARD_DISPLAY_CONDITION,
    lines: [
      SCOREBOARD_DIVIDER_LINE,
      REGION_CURRENT_LINE,
      '%condition:village-label%||%condition:village-line%',
      '%condition:structure-label%||%condition:structure-line%',
      ' ',
      COMPASS_COORDS_LINE,
      SCOREBOARD_DIVIDER_LINE,
      EXPLORATION_HINT_LINE,
    ],
  }
}

/**
 * Generate top explorers conditions
 */
function generateTopExplorersConditions(totalCount: number): Record<string, any> {
  const conditions: Record<string, any> = {
    'top-explorers-title': {
      conditions: ["%ajlb_lb_explorationcore_total_discovered_1_alltime_name%!="],
      true: 'TOP EXPLORERS',
      false: '',
    },
    'top-explorer-1': {
      conditions: ["%ajlb_lb_explorationcore_total_discovered_1_alltime_name%!="],
      true: `1. %ajlb_lb_explorationcore_total_discovered_1_alltime_name% - %math_0_round({ajlb_lb_explorationcore_total_discovered_1_alltime_value}/${totalCount}*100,0)%%`,
      false: '',
    },
    'top-explorer-2': {
      conditions: ["%ajlb_lb_explorationcore_total_discovered_2_alltime_name%!=---"],
      true: `2. %ajlb_lb_explorationcore_total_discovered_2_alltime_name% - %math_0_round({ajlb_lb_explorationcore_total_discovered_2_alltime_value}/${totalCount}*100,0)%%`,
      false: '',
    },
    'top-explorer-3': {
      conditions: ["%ajlb_lb_explorationcore_total_discovered_3_alltime_name%!=---"],
      true: `3. %ajlb_lb_explorationcore_total_discovered_3_alltime_name% - %math_0_round({ajlb_lb_explorationcore_total_discovered_3_alltime_value}/${totalCount}*100,0)%%`,
      false: '',
    },
    'top-explorer-4': {
      conditions: ["%ajlb_lb_explorationcore_total_discovered_4_alltime_name%!=---"],
      true: `4. %ajlb_lb_explorationcore_total_discovered_4_alltime_name% - %math_0_round({ajlb_lb_explorationcore_total_discovered_4_alltime_value}/${totalCount}*100,0)%%`,
      false: '',
    },
    'top-explorer-5': {
      conditions: ["%ajlb_lb_explorationcore_total_discovered_5_alltime_name%!=---"],
      true: `5. %ajlb_lb_explorationcore_total_discovered_5_alltime_name% - %math_0_round({ajlb_lb_explorationcore_total_discovered_5_alltime_value}/${totalCount}*100,0)%%`,
      false: '',
    },
  }

  return conditions
}

/**
 * Generate owned TAB config sections
 */
export function generateOwnedTABSections(
  regions: RegionRecord[],
  serverName: string,
  discordInvite: string = ''
): {
  headerFooter: { header: string[]; footer: string[] }
  scoreboards: Record<string, any>
  topExplorersConditions: Record<string, any>
} {
  const counts = computeRegionCounts(regions)

  return {
    headerFooter: {
      header: generateHeader(serverName),
      footer: generateFooter(discordInvite),
    },
    scoreboards: {
      main: generateLocationScoreboard(serverName),
    },
    topExplorersConditions: {
      ...generateTopExplorersConditions(counts.total),
      'location-worlds': LOCATION_WORLDS_CONDITION,
      'village-label': presentPlaceLine('%exploration_current_village%', VILLAGE_LABEL),
      'village-line': presentPlaceLine('%exploration_current_village%', VILLAGE_VALUE),
      'structure-label': presentPlaceLine('%exploration_current_structure%', STRUCTURE_LABEL),
      'structure-line': presentPlaceLine('%exploration_current_structure%', STRUCTURE_VALUE),
    },
  }
}

/**
 * Location conditions replaced by Expansion-ExplorationLocations placeholders.
 * Strip them from a previous TAB config so they are not preserved.
 */
function isRetiredLocationConditionKey(key: string): boolean {
  return (
    key === 'region-name' ||
    key === 'village-name' ||
    key === 'nerve-region' ||
    key === 'heart-region' ||
    key === 'structure-name' ||
    key === 'region-name-easy' ||
    key === 'region-name-normal' ||
    key === 'region-name-hard' ||
    key === 'region-name-severe' ||
    key === 'region-name-deadly'
  )
}

/**
 * Check if a condition key is owned (generated)
 */
function isOwnedConditionKey(key: string): boolean {
  return (
    key === 'top-explorers-title' ||
    key === 'top-explorer-1' ||
    key === 'top-explorer-2' ||
    key === 'top-explorer-3' ||
    key === 'top-explorer-4' ||
    key === 'top-explorer-5' ||
    key === 'location-worlds' ||
    key === 'village-label' ||
    key === 'village-line' ||
    key === 'structure-label' ||
    key === 'structure-line' ||
    isRetiredLocationConditionKey(key)
  )
}

/**
 * Merge owned TAB sections into existing TAB config
 */
export function mergeTABConfig(
  existingConfigPath: string,
  ownedSections: {
    headerFooter: { header: string[]; footer: string[] }
    scoreboards: Record<string, any>
    topExplorersConditions: Record<string, any>
  }
): string {
  const fs = require('fs')
  const content = fs.readFileSync(existingConfigPath, 'utf-8')
  const config = yaml.parse(content) || {}

  // Merge header-footer (TAB 5.x: designs.default.header / footer)
  if (!config['header-footer']) {
    config['header-footer'] = { enabled: true }
  }
  const headerFooter = config['header-footer'] as Record<string, unknown>
  delete headerFooter.header
  delete headerFooter.footer
  delete headerFooter['disable-condition']
  delete headerFooter['per-world']
  delete headerFooter['per-server']
  if (!headerFooter.designs || typeof headerFooter.designs !== 'object') {
    headerFooter.designs = {}
  }
  const designs = headerFooter.designs as Record<string, unknown>
  if (!designs.default || typeof designs.default !== 'object') {
    designs.default = { 'display-condition': '%world%!=disabledworld' }
  }
  const defaultDesign = designs.default as Record<string, unknown>
  if (!defaultDesign['display-condition']) {
    defaultDesign['display-condition'] = '%world%!=disabledworld'
  }
  defaultDesign.header = ownedSections.headerFooter.header
  defaultDesign.footer = ownedSections.headerFooter.footer

  // Merge scoreboards
  if (!config.scoreboard) {
    config.scoreboard = {
      enabled: true,
      'toggle-command': '/sb',
      'remember-toggle-choice': false,
      'hidden-by-default': false,
      'delay-on-join-milliseconds': 0,
      scoreboards: {},
    }
  } else {
    config.scoreboard.enabled = true
  }
  const scoreboardRoot = config.scoreboard as Record<string, unknown>
  delete scoreboardRoot['use-numbers']
  delete scoreboardRoot['static-number']
  if (!config.scoreboard.scoreboards) {
    config.scoreboard.scoreboards = {}
  }

  // Replace scoreboards entirely with only generated ones (remove all non-owned scoreboards)
  const mergedScoreboards: Record<string, any> = {}
  const ownedKeys = Object.keys(ownedSections.scoreboards).sort()
  for (const key of ownedKeys) {
    mergedScoreboards[key] = ownedSections.scoreboards[key]
  }
  config.scoreboard.scoreboards = mergedScoreboards

  // Merge conditions
  if (!config.conditions) {
    config.conditions = {}
  }

  // Remove owned conditions first
  const preservedConditions: Record<string, any> = {}
  for (const [key, value] of Object.entries(config.conditions)) {
    if (!isOwnedConditionKey(key)) {
      preservedConditions[key] = value
    }
  }

  const mergedConditions: Record<string, any> = { ...preservedConditions }
  const ownedConditionKeys = Object.keys(ownedSections.topExplorersConditions).sort()
  for (const key of ownedConditionKeys) {
    mergedConditions[key] = ownedSections.topExplorersConditions[key]
  }

  config.conditions = mergedConditions

  // Stringify with proper formatting (2-space indentation)
  const { YAML_STRINGIFY_OPTIONS } = require('./utils/yamlOptions')
  return yaml.stringify(config, YAML_STRINGIFY_OPTIONS)
}

module.exports = {
  computeRegionCounts,
  generateOwnedTABSections,
  mergeTABConfig,
}
