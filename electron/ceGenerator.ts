const yaml = require('yaml')

import { starterCompassWouldGenerate } from './mcCompassCommands'
import type { StructureFamiliesMap } from './shared/milestoneTiers'
import type { RegionRecord, OnboardingConfig } from './types'
import { formatRegionLabel, formatRegionTitle } from './shared/stringFormatters'
import { YAML_STRINGIFY_OPTIONS } from './utils/yamlOptions'

type CEEvent = {
  type: string
  one_time: boolean
  conditions?: string[]
  actions: {
    default: string[]
  }
}

type CEEventsSection = Record<string, CEEvent>

function tpCommand(tp: OnboardingConfig['teleport']): string {
  const y = tp.y ?? 64
  const base = `console_command: tp %player% ${tp.x} ${y} ${tp.z}`
  if (typeof tp.yaw === 'number' && typeof tp.pitch === 'number') {
    return `${base} ${tp.yaw} ${tp.pitch}`
  }
  return base
}

function formatRegionDisplayName(region: RegionRecord): string {
  return formatRegionLabel(region)
}

const DIFFICULTY_TO_DIFF: Record<string, number> = {
  easy: 1,
  normal: 2,
  hard: 3,
  severe: 4,
  deadly: 5,
}

function difficultyToDiff(difficulty: string | undefined): number {
  if (!difficulty) return 0
  return DIFFICULTY_TO_DIFF[difficulty.toLowerCase()] ?? 0
}

const RECORDABLE_KINDS = new Set(['region', 'village', 'heart', 'nerve', 'soul', 'structure', 'water'])

function encodeExplorationDisplayName(displayName: string): string {
  return Buffer.from(displayName, 'utf8').toString('base64url')
}

function assertRecordIdentity(id: string, displayName: string): void {
  if (!id || /\s/.test(id)) {
    throw new Error(
      `ExplorationCore record command rejected: region id "${id}" is empty or contains whitespace`
    )
  }
  if (!displayName.trim()) {
    throw new Error(`ExplorationCore record command rejected: display name for "${id}" is blank`)
  }
}

function structureTypeToken(region: RegionRecord): string {
  const structureType = region.structureType?.trim() ?? ''
  if (!structureType || /\s/.test(structureType)) {
    throw new Error(
      `ExplorationCore record command rejected: structure type for "${region.id}" is empty or contains whitespace`
    )
  }
  return structureType
}

function isRecordableWorld(world: RegionRecord['world']): world is 'overworld' | 'nether' {
  return world === 'overworld' || world === 'nether'
}

function explorationCoreRecordCommand(
  region: RegionRecord,
  entityType: string,
  displayName: string,
  difficulty: number
): string {
  assertRecordIdentity(region.id, displayName)
  const token = encodeExplorationDisplayName(displayName)
  const command = `console_command: explorationcore record %player% ${region.world} ${entityType} ${region.id} ${token} ${difficulty}`
  if (entityType !== 'structure') return command
  return `${command} ${structureTypeToken(region)}`
}

function prependRecordCommand(
  actions: string[],
  region: RegionRecord,
  entityType: string,
  displayName: string,
  difficulty: number
): string[] {
  if (!isRecordableWorld(region.world)) return actions
  if (region.kind === 'system') return actions
  if (!RECORDABLE_KINDS.has(region.kind)) return actions
  return [explorationCoreRecordCommand(region, entityType, displayName, difficulty), ...actions]
}

function generateDiscoverOnceEvent(
  region: RegionRecord,
  regionBands: Record<string, string> | undefined
): CEEvent {
  let actions: string[]

  if (region.kind === 'village') {
    const displayName = formatRegionDisplayName(region)
    actions = [
      `console_message: [EXPMETRIC] server={SERVER_NAME} type=discovery entity=village player=%player% uuid=%player_uuid% region=${displayName} diff=0`,
      'console_message: [EXPMETRIC] server={SERVER_NAME} type=state entity=village player=%player% uuid=%player_uuid% total=%explorationcore_total_discovered% villages=%explorationcore_villages_discovered%',
    ]
    actions = prependRecordCommand(actions, region, 'village', displayName, 0)
  } else if (region.kind === 'region') {
    const diff = difficultyToDiff(regionBands?.[region.id])
    const displayName = formatRegionDisplayName(region)
    actions = [
      `console_message: [EXPMETRIC] server={SERVER_NAME} type=discovery entity=region player=%player% uuid=%player_uuid% region=${displayName} diff=${diff}`,
      'console_message: [EXPMETRIC] server={SERVER_NAME} type=state entity=region player=%player% uuid=%player_uuid% total=%explorationcore_total_discovered% regions=%explorationcore_regions_discovered%',
    ]
    actions = prependRecordCommand(actions, region, 'region', displayName, diff)
  } else if (region.kind === 'nerve') {
    const parentRegionId = region.id.startsWith('nerve_of_') ? region.id.slice(9) : region.id
    const parentDisplayName = formatRegionTitle(parentRegionId)
    const discoveryDisplayName = formatRegionTitle(region.id)
    actions = [
      `console_message: [EXPMETRIC] server={SERVER_NAME} type=discovery entity=nerve player=%player% uuid=%player_uuid% region=${parentDisplayName} diff=0`,
      'console_message: [EXPMETRIC] server={SERVER_NAME} type=state entity=nerve player=%player% uuid=%player_uuid% total=%explorationcore_total_discovered% nerves=%explorationcore_nerves_discovered%',
    ]
    actions = prependRecordCommand(actions, region, 'nerve', discoveryDisplayName, 0)
  } else if (region.kind === 'soul') {
    const parentRegionId = region.id.startsWith('soul_of_') ? region.id.slice(8) : region.id
    const parentDisplayName = formatRegionTitle(parentRegionId)
    const discoveryDisplayName = formatRegionTitle(region.id)
    actions = [
      `console_message: [EXPMETRIC] server={SERVER_NAME} type=discovery entity=soul player=%player% uuid=%player_uuid% region=${parentDisplayName} diff=0`,
      'console_message: [EXPMETRIC] server={SERVER_NAME} type=state entity=soul player=%player% uuid=%player_uuid% total=%explorationcore_total_discovered% souls=%explorationcore_souls_discovered%',
    ]
    actions = prependRecordCommand(actions, region, 'soul', discoveryDisplayName, 0)
  } else if (region.kind === 'water') {
    const diff = difficultyToDiff(regionBands?.[region.id])
    const displayName = formatRegionDisplayName(region)
    actions = [
      `console_message: [EXPMETRIC] server={SERVER_NAME} type=discovery entity=water player=%player% uuid=%player_uuid% region=${displayName} diff=${diff}`,
      'console_message: [EXPMETRIC] server={SERVER_NAME} type=state entity=water player=%player% uuid=%player_uuid% total=%explorationcore_total_discovered% water_regions=%explorationcore_water_regions_discovered%',
    ]
    actions = prependRecordCommand(actions, region, 'water', displayName, diff)
  } else {
    const parentRegionId = region.id.startsWith('heart_of_') ? region.id.slice(9) : region.id
    const parentDisplayName = formatRegionTitle(parentRegionId)
    const discoveryDisplayName = formatRegionTitle(region.id)
    actions = [
      `console_message: [EXPMETRIC] server={SERVER_NAME} type=discovery entity=heart player=%player% uuid=%player_uuid% region=${parentDisplayName} diff=0`,
      'console_message: [EXPMETRIC] server={SERVER_NAME} type=state entity=heart player=%player% uuid=%player_uuid% total=%explorationcore_total_discovered% hearts=%explorationcore_hearts_discovered%',
    ]
    if (region.kind === 'heart') {
      actions = prependRecordCommand(actions, region, 'heart', discoveryDisplayName, 0)
    }
  }

  return {
    type: 'wgevents_region_enter',
    one_time: true,
    conditions: [`%region% == ${region.id}`],
    actions: { default: actions },
  }
}

function generateStructureDiscoverOnceEvent(region: RegionRecord, customCounter: string): CEEvent {
  const displayName = formatRegionDisplayName(region)
  const actions = prependRecordCommand(
    [
      `console_message: [EXPMETRIC] server={SERVER_NAME} type=discovery entity=structure player=%player% uuid=%player_uuid% region=${displayName} diff=0`,
      `console_message: [EXPMETRIC] server={SERVER_NAME} type=state entity=structure player=%player% uuid=%player_uuid% ${customCounter}=%explorationcore_${customCounter}% structures_found=%explorationcore_structures_found%`,
    ],
    region,
    'structure',
    displayName,
    0
  )
  return {
    type: 'wgevents_region_enter',
    one_time: true,
    conditions: [`%region% == ${region.id}`],
    actions: { default: actions },
  }
}

function generateJoinLogEvent(): CEEvent {
  return {
    type: 'player_join',
    one_time: false,
    actions: {
      default: ['console_message: [EXPMETRIC] server={SERVER_NAME} type=join player=%player% uuid=%player_uuid%'],
    },
  }
}

function generateLeaveLogEvent(): CEEvent {
  return {
    type: 'player_leave',
    one_time: false,
    actions: {
      default: ['console_message: [EXPMETRIC] server={SERVER_NAME} type=leave player=%player% uuid=%player_uuid%'],
    },
  }
}

function generateRegionHeartDiscoverOnce(): CEEvent {
  // Match existing server style (lodestone tip).
  return {
    type: 'wgevents_region_enter',
    one_time: true,
    conditions: ['%region% startsWith heart'],
    actions: {
      default: [
        'wait: 13',
        'message: &6⌖ &fRegion hearts have an unbreakable lodestone',
        'message: &6⌖ &fBind a compass to it to always find this region again',
      ],
    },
  }
}

function generateRegionNerveDiscoverOnce(): CEEvent {
  return {
    type: 'wgevents_region_enter',
    one_time: true,
    conditions: ['%region% startsWith nerve'],
    actions: {
      default: [
        'wait: 13',
        'message: &6⌖ &fRegion nerves have an unbreakable lodestone',
        'message: &6⌖ &fBind a compass to it to be able to find it again',
      ],
    },
  }
}

function generateRegionSoulDiscoverOnce(): CEEvent {
  return {
    type: 'wgevents_region_enter',
    one_time: true,
    conditions: ['%region% startsWith soul'],
    actions: {
      default: [
        'wait: 13',
        'message: &6⌖ &fRegion souls have an unbreakable lodestone',
        'message: &6⌖ &fBind a compass to it to be able to find it again',
      ],
    },
  }
}

function generateFirstJoinEvent(
  onboarding: OnboardingConfig,
  regions: RegionRecord[],
  regionBands: Record<string, string> | undefined,
  includeStarterCompass: boolean
): CEEvent {
  const tp = tpCommand(onboarding.teleport)
  const startRegion =
    regions.find((r) => r.id === onboarding.startRegionId && r.world === 'overworld') ||
    regions.find((r) => r.id === onboarding.startRegionId)
  if (!startRegion) {
    throw new Error(
      `ExplorationCore record command rejected: start region "${onboarding.startRegionId}" was not found`
    )
  }
  const hasStartRegionWithDescription =
    Boolean(startRegion.description?.trim()) &&
    startRegion.kind !== 'village' &&
    startRegion.kind !== 'heart' &&
    startRegion.kind !== 'nerve' &&
    startRegion.kind !== 'soul'

  const startRegionId = startRegion.id
  const startDisplayName = formatRegionDisplayName(startRegion)
  const startDiff = difficultyToDiff(regionBands?.[startRegionId])
  const recorded = prependRecordCommand([], startRegion, 'region', startDisplayName, startDiff)
  const actions: string[] = [
    tp,
    'wait: 1',
    'title: 20;100;20;Welcome to {SERVER_NAME};Where the journey matters',
    'wait: 10',
  ]
  if (recorded[0]) {
    actions.push(`${recorded[0]} nocrate`)
  }
  actions.push(
    `console_message: [EXPMETRIC] server={SERVER_NAME} type=discovery entity=region player=%player% uuid=%player_uuid% region=${startDisplayName} diff=${startDiff}`,
    'console_message: [EXPMETRIC] server={SERVER_NAME} type=state entity=region player=%player% uuid=%player_uuid% total=%explorationcore_total_discovered% regions=%explorationcore_regions_discovered%',
    'message: &6⌖ &fYour journey has only just begun, Roamer %player%. There is much more to discover...',
    'wait: 5',
    'console_command: exploration book %player%',
    'message: &6⌖ &fEvery great journey has a story. Your Exploration Journal will tell yours.',
  )

  if (includeStarterCompass) {
    actions.push(
      'wait: 10',
      'message: §6⌖ §rAmong your belongings, you find a mysterious compass... Where might it lead?',
      'console_command: starter_compass %player%',
      'wait: 20'
    )
  } else {
    actions.push('wait: 10')
  }

  actions.push(
    'title: 20;100;20;Your first reward!;Open crates with /cc',
    'console_command: cc give virtual RegionCrate 1 %player%',
    'message: §6⌖ §rDiscovering new places earns you crate rewards! Open yours with /cc'
  )

  actions.push(
    'wait: 30',
    'console_command: guides book %player%',
    'message: §6⌖ §rYour Exploration Field Guide offers guidance for the journey ahead.'
  )

  if (hasStartRegionWithDescription) {
    actions.push('wait: 30', `message: §6⌖ §rCurious about ${startDisplayName}? /lore ${startRegion.id}`)
  }

  actions.push(
    'wait: 30',
    'json_message: {"text":"","extra":[{"text":"⌖ ","color":"gold"},{"text":"{SERVER_NAME} is an ExplorationMC server, where discovering the world is a way to progress. Learn more at ","color":"white"},{"text":"explorationmc.com","underlined":true,"color":"white","clickEvent":{"action":"open_url","value":"https://explorationmc.com"}}]}'
  )

  return {
    type: 'player_join',
    one_time: true,
    actions: { default: actions },
  }
}

/** Generator-owned splits under `plugins/ConditionalEvents/events/<name>.yml`. */
export const CE_OWNED_FRAGMENT_BASENAMES = [
  'server-core',
  'overworld-regions',
  'overworld-villages',
  'overworld-hearts',
  'overworld-nerves',
  'overworld-souls',
  'overworld-structures',
  'nether-regions',
  'nether-hearts',
  'nether-structures',
] as const

export type CEOwnedFragmentBasename = (typeof CE_OWNED_FRAGMENT_BASENAMES)[number]

/** Event fragment files written on CE build. */
export const CE_EVENT_FRAGMENT_BASENAMES = CE_OWNED_FRAGMENT_BASENAMES

export type CEEventFragmentBasename = (typeof CE_EVENT_FRAGMENT_BASENAMES)[number]

export function isServerCoreRelocatedEventKey(key: string): boolean {
  return key === 'world_change' || key === 'store_reminder_on_join'
}

function sortEventsKeys(events: CEEventsSection): CEEventsSection {
  const sorted: CEEventsSection = {}
  for (const k of Object.keys(events).sort()) {
    sorted[k] = events[k]
  }
  return sorted
}

function discoverOnceRegionIdFromKey(key: string): string | null {
  const suffix = '_discover_once'
  if (!key.endsWith(suffix)) return null
  return key.slice(0, -suffix.length)
}

function classifyOwnedEventFragment(key: string, regions: RegionRecord[]): CEOwnedFragmentBasename {
  if (key === 'first_join' || key === 'join_log' || key === 'leave_log') {
    return 'server-core'
  }
  if (
    key === 'region_heart_discover_once' ||
    key === 'region_nerve_discover_once' ||
    key === 'region_soul_discover_once'
  ) {
    return 'overworld-regions'
  }

  const rid = discoverOnceRegionIdFromKey(key)
  if (!rid) {
    return 'overworld-regions'
  }

  const region = regions.find((r) => r.id === rid)
  if (!region) {
    return 'overworld-regions'
  }

  if (region.kind === 'structure') {
    return region.world === 'nether' ? 'nether-structures' : 'overworld-structures'
  }
  if (region.kind === 'village') {
    return region.world === 'nether' ? 'nether-regions' : 'overworld-villages'
  }
  if (region.kind === 'heart') {
    return region.world === 'nether' ? 'nether-hearts' : 'overworld-hearts'
  }
  if (region.kind === 'nerve') {
    return 'overworld-nerves'
  }
  if (region.kind === 'soul') {
    return 'overworld-souls'
  }

  return region.world === 'nether' ? 'nether-regions' : 'overworld-regions'
}

/** Splits generator-owned events into `events/*.yml` buckets. */
export function partitionOwnedCEEventsForFragments(
  owned: CEEventsSection,
  regions: RegionRecord[]
): Record<CEOwnedFragmentBasename, CEEventsSection> {
  const buckets = Object.fromEntries(
    CE_OWNED_FRAGMENT_BASENAMES.map((b) => [b, {} as CEEventsSection])
  ) as Record<CEOwnedFragmentBasename, CEEventsSection>

  for (const key of Object.keys(owned).sort()) {
    const fragment = classifyOwnedEventFragment(key, regions)
    buckets[fragment][key] = owned[key]!
  }

  return buckets
}

export function generateOwnedCEEvents(
  regions: RegionRecord[],
  onboarding: OnboardingConfig,
  regionBands?: Record<string, string>,
  structureFamilies?: StructureFamiliesMap,
  spawnCenter?: { x: number; z: number }
): CEEventsSection {
  const owned: CEEventsSection = {}

  const includeStarterCompass = starterCompassWouldGenerate(regions, spawnCenter, onboarding)
  owned.first_join = generateFirstJoinEvent(
    onboarding,
    regions,
    regionBands,
    includeStarterCompass
  )
  owned.join_log = generateJoinLogEvent()
  owned.leave_log = generateLeaveLogEvent()
  owned.region_heart_discover_once = generateRegionHeartDiscoverOnce()
  owned.region_nerve_discover_once = generateRegionNerveDiscoverOnce()
  owned.region_soul_discover_once = generateRegionSoulDiscoverOnce()

  // on-enter discoveries (skip start region — it's discovered in first_join, not on enter)
  const startId = onboarding.startRegionId
  const discoverOnceRegions = regions.filter(
    (r) =>
      r.discover.method === 'on_enter' &&
      r.id !== startId &&
      r.kind !== 'structure'
  )

  const structureDiscoverRegions = regions.filter(
    (r) =>
      r.kind === 'structure' &&
      r.discover.method === 'on_enter' &&
      r.id !== startId &&
      Boolean(r.structureType && structureFamilies?.[r.structureType]?.counter)
  )

  type DiscoverEntry =
    | { key: string; region: RegionRecord; variant: 'main' }
    | { key: string; region: RegionRecord; variant: 'structure'; counter: string }

  const discoverEntries: DiscoverEntry[] = [
    ...discoverOnceRegions.map((r) => ({ key: `${r.id}_discover_once`, region: r, variant: 'main' as const })),
    ...structureDiscoverRegions.map((r) => ({
      key: `${r.id}_discover_once`,
      region: r,
      variant: 'structure' as const,
      counter: structureFamilies![r.structureType!].counter,
    })),
  ].sort((a, b) => a.key.localeCompare(b.key))

  for (const entry of discoverEntries) {
    if (entry.variant === 'structure') {
      owned[entry.key] = generateStructureDiscoverOnceEvent(entry.region, entry.counter)
    } else {
      owned[entry.key] = generateDiscoverOnceEvent(entry.region, regionBands)
    }
  }

  return owned
}

export function isOwnedEventKey(key: string): boolean {
  return (
    key === 'first_join' ||
    key === 'join_log' ||
    key === 'leave_log' ||
    key === 'region_heart_discover_once' ||
    key === 'region_nerve_discover_once' ||
    key === 'region_soul_discover_once' ||
    key.endsWith('_discover_once')
  )
}

export interface CEConfigBundle {
  /** Main `config.yml` body: Config, Messages, Events (preserved only — no owned/relocated keys). */
  mainYaml: string
  /** `events/<basename>.yml` bodies, each with a top-level `Events` map. */
  eventFragmentYamls: Record<CEEventFragmentBasename, string>
}

/**
 * Merge template with generator-owned events split across `ConditionalEvents/events/*.yml`;
 * main file keeps only preserved non-fragment events.
 */
export function buildCEConfigBundle(
  existingConfigPath: string,
  ownedEvents: CEEventsSection,
  regions: RegionRecord[]
): CEConfigBundle {
  const fs = require('fs')
  const content = fs.readFileSync(existingConfigPath, 'utf-8')
  const config = yaml.parse(content) || {}

  const ownedByFragment = partitionOwnedCEEventsForFragments(ownedEvents, regions)

  const existingEvents = (config.Events || {}) as Record<string, unknown>
  const preservedMain: Record<string, unknown> = {}

  for (const key of Object.keys(existingEvents).sort()) {
    if (isOwnedEventKey(key)) {
      continue
    }
    if (isServerCoreRelocatedEventKey(key)) {
      ownedByFragment['server-core'][key] = existingEvents[key] as CEEvent
      continue
    }
    preservedMain[key] = existingEvents[key]
  }

  const mainYaml =
    templateBeforeEvents(content) + yaml.stringify({ Events: preservedMain }, YAML_STRINGIFY_OPTIONS)

  const eventFragmentYamls = {} as Record<CEEventFragmentBasename, string>
  for (const basename of CE_EVENT_FRAGMENT_BASENAMES) {
    eventFragmentYamls[basename] = yaml.stringify(
      { Events: sortEventsKeys(ownedByFragment[basename]) },
      YAML_STRINGIFY_OPTIONS
    )
  }

  return { mainYaml, eventFragmentYamls }
}

/** Config and Messages stay as written. Stringifying them rewrites quotes and list layout. */
function templateBeforeEvents(content: string): string {
  const match = /^Events:[^\n]*\n?/m.exec(content)
  if (!match || match.index === undefined) {
    throw new Error('ConditionalEvents template is missing an Events section')
  }
  const head = content.slice(0, match.index)
  return head.endsWith('\n') ? head : `${head}\n`
}

module.exports = {
  generateOwnedCEEvents,
  buildCEConfigBundle,
  partitionOwnedCEEventsForFragments,
  CE_EVENT_FRAGMENT_BASENAMES,
  CE_OWNED_FRAGMENT_BASENAMES,
  isServerCoreRelocatedEventKey,
  isOwnedEventKey,
}

