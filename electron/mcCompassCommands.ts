import type { OnboardingConfig, RegionRecord } from './types'
import { Scalar } from 'yaml'
import { formatRegionLabel } from './shared/stringFormatters'

export type CompassTargetKind = 'village' | 'heart' | 'nerve' | 'soul' | 'structure'

const COMPASS_KINDS: readonly CompassTargetKind[] = ['village', 'heart', 'nerve', 'soul', 'structure']

/** Order used when expanding weighted vote_compass runcmd lines. */
const COMPASS_VOTE_KIND_ORDER: readonly CompassTargetKind[] = [
  'structure',
  'village',
  'heart',
  'nerve',
  'soul',
]

export const VILLAGE_COMPASS_NAMES = [
  "Wayfinder's Compass",
  "Traveller's Compass",
  "Pilgrim's Compass",
  "Nomad's Compass",
  "Explorer's Compass",
  'Wandering Compass',
  'Weathered Compass',
] as const

export const HEART_COMPASS_NAMES = [
  'Ancient Compass',
  'Relic Compass',
  'Forgotten Compass',
  'Long-Lost Compass',
  'Unearthed Compass',
  'Timeworn Compass',
  "Explorer's Compass",
] as const

export const NERVE_COMPASS_NAMES = [
  'Restless Compass',
  'Whispering Compass',
  'Strange Compass',
  'Shrouded Compass',
  'Veiled Compass',
  'Faint Compass',
  'Forgotten Compass',
] as const

export const SOUL_COMPASS_NAMES = [
  'Pale Compass',
  'Hollow Compass',
  'Quiet Compass',
  'Drifting Compass',
  'Ashen Compass',
  'Lingering Compass',
  'Dim Compass',
] as const

export const STRUCTURE_COMPASS_NAMES = [
  'Curious Compass',
  'Mysterious Compass',
  'Engraved Compass',
  'Ornate Compass',
  'Gilded Compass',
  'Weathered Compass',
  'Ancient Compass',
  'Strange Compass',
  'Forgotten Compass',
  'Dusty Compass',
  'Cracked Compass',
  'Tarnished Compass',
  'Buried Compass',
  'Hidden Compass',
  'Obscure Compass',
  'Silent Compass',
  'Abandoned Compass',
  'Rusty Compass',
  'Faded Compass',
  'Lost Compass',
] as const

const COMPASS_NAME_POOLS: Record<CompassTargetKind, readonly string[]> = {
  village: VILLAGE_COMPASS_NAMES,
  heart: HEART_COMPASS_NAMES,
  nerve: NERVE_COMPASS_NAMES,
  soul: SOUL_COMPASS_NAMES,
  structure: STRUCTURE_COMPASS_NAMES,
}

/** vote_compass runcmd repeats per kind (structure : village : heart : nerve : soul). */
export const COMPASS_VOTE_WEIGHTS: Record<CompassTargetKind, number> = {
  structure: 4,
  village: 2,
  heart: 1,
  nerve: 1,
  soul: 1,
}

export type StarterCompassKind = 'village' | 'structure' | 'heart'

const STARTER_COMPASS_KINDS: readonly StarterCompassKind[] = ['village', 'structure', 'heart']

/** starter_compass runcmd repeats per kind (village : structure : heart). */
export const STARTER_COMPASS_WEIGHTS: Record<StarterCompassKind, number> = {
  village: 2,
  structure: 2,
  heart: 1,
}

const STARTER_COMPASS_MIN_DISTANCE = 400
const STARTER_COMPASS_MAX_DISTANCE = 1800
const STARTER_COMPASS_EXCLUDED_STRUCTURES = new Set(['ancient_city'])

export const VOTE_REWARD_GIVE_LINES = [
  'minecraft:give $arg1 paper 32',
  'minecraft:give $arg1 redstone 12',
  'minecraft:give $arg1 torch 32',
  'minecraft:give $arg1 iron_ingot 4',
  'minecraft:give $arg1 gold_ingot 1',
  'minecraft:give $arg1 coal 12',
  'minecraft:give $arg1 lantern 4',
  'minecraft:give $arg1 cooked_beef 8',
  'minecraft:give $arg1 white_wool 16',
  'minecraft:give $arg1 oak_log 8',
  'minecraft:give $arg1 leather 8',
  'minecraft:give $arg1 white_banner 3',
  'minecraft:give $arg1 bookshelf 2',
  'minecraft:give $arg1 map 1',
  'minecraft:give $arg1 emerald 1',
  'minecraft:give $arg1 diamond 1',
] as const

function quoteRuncmdLine(line: string): Scalar {
  const scalar = new Scalar(line)
  scalar.type = Scalar.QUOTE_SINGLE
  return scalar
}

function worldToDimension(world: RegionRecord['world']): string {
  switch (world) {
    case 'nether':
      return 'minecraft:the_nether'
    case 'end':
      return 'minecraft:the_end'
    default:
      return 'minecraft:overworld'
  }
}

function escapeSnbtString(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
}

export function assignCompassFlavourNames(
  regions: RegionRecord[],
  namePool: readonly string[]
): Map<string, string> {
  const sorted = [...regions].sort((a, b) => a.id.localeCompare(b.id))
  const names = new Map<string, string>()
  for (let i = 0; i < sorted.length; i += 1) {
    names.set(sorted[i].id, namePool[i % namePool.length])
  }
  return names
}

export function buildCompassCustomData(region: RegionRecord, rewardSource: string): string {
  const targetName = formatRegionLabel(region)
  return `{target_type:"${region.kind}",target_id:"${escapeSnbtString(region.id)}",target_name:"${escapeSnbtString(targetName)}",reward_source:"${escapeSnbtString(rewardSource)}"}`
}

export function buildCompassGiveLine(
  region: RegionRecord,
  flavourName: string,
  rewardSource: string
): string {
  const coords = region.coords
  if (!coords) {
    throw new Error(`Region ${region.id} is missing coords`)
  }
  const y = coords.y ?? 0
  const dimension = worldToDimension(region.world)
  const customName = JSON.stringify({ text: flavourName, color: 'gold', italic: false })
  const customData = buildCompassCustomData(region, rewardSource)
  return `minecraft:give $arg1 minecraft:compass[lodestone_tracker={target:{pos:[I;${coords.x},${y},${coords.z}],dimension:"${dimension}"},tracked:false},custom_name=${customName},custom_data=${customData}]`
}

function randomCompassCommandKey(kind: CompassTargetKind): string {
  return `random_${kind}_compass`
}

function randomNearSpawnCompassCommandKey(kind: StarterCompassKind): string {
  return `random_${kind}_compass_near_spawn`
}

export function resolveStarterCompassSpawn(
  spawnCenter?: { x: number; z: number },
  teleport?: OnboardingConfig['teleport']
): { x: number; z: number } | undefined {
  if (spawnCenter) {
    return { x: spawnCenter.x, z: spawnCenter.z }
  }
  if (teleport) {
    return { x: teleport.x, z: teleport.z }
  }
  return undefined
}

export function horizontalDistanceFromSpawn(
  region: RegionRecord,
  spawn: { x: number; z: number }
): number | undefined {
  const coords = region.coords
  if (!coords) return undefined
  const dx = coords.x - spawn.x
  const dz = coords.z - spawn.z
  return Math.sqrt(dx * dx + dz * dz)
}

export function isEligibleStarterCompassRegion(
  region: RegionRecord,
  spawn: { x: number; z: number },
  startRegionId: string
): boolean {
  if (!region.coords) return false
  if (region.world !== 'overworld') return false
  if (region.id === startRegionId) return false
  if (!STARTER_COMPASS_KINDS.includes(region.kind as StarterCompassKind)) return false
  if (
    region.kind === 'structure' &&
    region.structureType &&
    STARTER_COMPASS_EXCLUDED_STRUCTURES.has(region.structureType)
  ) {
    return false
  }
  const distance = horizontalDistanceFromSpawn(region, spawn)
  if (distance === undefined) return false
  return distance >= STARTER_COMPASS_MIN_DISTANCE && distance <= STARTER_COMPASS_MAX_DISTANCE
}

export function filterRegionsForStarterCompass(
  regions: RegionRecord[],
  spawn: { x: number; z: number },
  startRegionId: string
): RegionRecord[] {
  return regions.filter((r) => isEligibleStarterCompassRegion(r, spawn, startRegionId))
}

export function starterCompassWouldGenerate(
  regions: RegionRecord[],
  spawnCenter: { x: number; z: number } | undefined,
  onboarding: OnboardingConfig
): boolean {
  const spawn = resolveStarterCompassSpawn(spawnCenter, onboarding.teleport)
  if (!spawn) return false
  return filterRegionsForStarterCompass(regions, spawn, onboarding.startRegionId).length > 0
}

export function buildStarterCompassRuncmd(presentKinds: ReadonlySet<StarterCompassKind>): Scalar[] {
  const runcmd: Scalar[] = []
  for (const kind of STARTER_COMPASS_KINDS) {
    const weight = STARTER_COMPASS_WEIGHTS[kind]
    if (!presentKinds.has(kind)) continue
    const line = `${randomNearSpawnCompassCommandKey(kind)} $arg1`
    for (let i = 0; i < weight; i += 1) {
      runcmd.push(quoteRuncmdLine(line))
    }
  }
  return runcmd
}

export function buildVoteCompassRuncmd(presentKinds: ReadonlySet<CompassTargetKind>): Scalar[] {
  const runcmd: Scalar[] = []
  for (const kind of COMPASS_VOTE_KIND_ORDER) {
    const weight = COMPASS_VOTE_WEIGHTS[kind]
    if (!presentKinds.has(kind)) continue
    const line = `${randomCompassCommandKey(kind)} $arg1`
    for (let i = 0; i < weight; i += 1) {
      runcmd.push(quoteRuncmdLine(line))
    }
  }
  return runcmd
}

export function generateVoteRewardCommand(): Record<string, unknown> {
  return {
    vote_reward: {
      command: '/vote_reward',
      type: 'RUN_CONSOLE_RANDOM',
      'permission-required': false,
      register: true,
      required_args: 1,
      runcmd: VOTE_REWARD_GIVE_LINES.map((line) => quoteRuncmdLine(line)),
    },
  }
}

function buildKindCompassCommand(
  kind: CompassTargetKind,
  regions: RegionRecord[],
  rewardSource: string,
  commandKey = randomCompassCommandKey(kind)
): Record<string, unknown> {
  const flavourById = assignCompassFlavourNames(regions, COMPASS_NAME_POOLS[kind])
  const sorted = [...regions].sort((a, b) => a.id.localeCompare(b.id))
  const runcmd = sorted.map((region) =>
    quoteRuncmdLine(buildCompassGiveLine(region, flavourById.get(region.id)!, rewardSource))
  )
  return {
    command: `/${commandKey}`,
    type: 'RUN_CONSOLE_RANDOM',
    'permission-required': false,
    register: true,
    required_args: 1,
    runcmd,
  }
}

/**
 * Build vote_compass and random_*_compass MyCommand blocks from regions with coords.
 * Returns undefined when no village/heart/nerve/soul/structure has coords.
 */
export function generateCompassCommands(
  regions: RegionRecord[],
  rewardSource = 'vote'
): Record<string, unknown> | undefined {
  const byKind = new Map<CompassTargetKind, RegionRecord[]>()
  for (const kind of COMPASS_KINDS) {
    const withCoords = regions.filter((r) => r.kind === kind && r.coords)
    if (withCoords.length > 0) {
      byKind.set(kind, withCoords)
    }
  }
  if (byKind.size === 0) return undefined

  const voteRuncmd: Scalar[] = []
  const innerCommands: Record<string, unknown> = {}
  const presentKinds = new Set<CompassTargetKind>()

  for (const kind of COMPASS_KINDS) {
    const list = byKind.get(kind)
    if (!list) continue
    presentKinds.add(kind)
    const key = randomCompassCommandKey(kind)
    innerCommands[key] = buildKindCompassCommand(kind, list, rewardSource)
  }

  voteRuncmd.push(...buildVoteCompassRuncmd(presentKinds))

  return {
    vote_compass: {
      command: '/vote_compass',
      type: 'RUN_CONSOLE_RANDOM',
      'permission-required': false,
      register: true,
      required_args: 1,
      runcmd: voteRuncmd,
    },
    ...innerCommands,
  }
}

/**
 * Build starter_compass and random_*_compass_near_spawn MyCommand blocks from overworld
 * village/heart/structure regions within 400–1800 blocks of spawn (horizontal).
 * Returns undefined when spawn is unknown or no eligible regions exist.
 */
export function generateStarterCompassCommands(
  regions: RegionRecord[],
  spawnCenter: { x: number; z: number } | undefined,
  onboarding: OnboardingConfig
): Record<string, unknown> | undefined {
  const spawn = resolveStarterCompassSpawn(spawnCenter, onboarding.teleport)
  if (!spawn) return undefined

  const eligible = filterRegionsForStarterCompass(regions, spawn, onboarding.startRegionId)
  const byKind = new Map<StarterCompassKind, RegionRecord[]>()
  for (const kind of STARTER_COMPASS_KINDS) {
    const list = eligible.filter((r) => r.kind === kind)
    if (list.length > 0) {
      byKind.set(kind, list)
    }
  }
  if (byKind.size === 0) return undefined

  const innerCommands: Record<string, unknown> = {}
  const presentKinds = new Set<StarterCompassKind>()

  for (const kind of STARTER_COMPASS_KINDS) {
    const list = byKind.get(kind)
    if (!list) continue
    presentKinds.add(kind)
    innerCommands[randomNearSpawnCompassCommandKey(kind)] = buildKindCompassCommand(
      kind,
      list,
      'starter',
      randomNearSpawnCompassCommandKey(kind)
    )
  }

  return {
    starter_compass: {
      command: '/starter_compass',
      type: 'RUN_CONSOLE_RANDOM',
      'permission-required': false,
      register: true,
      required_args: 1,
      runcmd: buildStarterCompassRuncmd(presentKinds),
    },
    ...innerCommands,
  }
}

module.exports = {
  generateVoteRewardCommand,
  generateCompassCommands,
  generateStarterCompassCommands,
  starterCompassWouldGenerate,
  resolveStarterCompassSpawn,
  filterRegionsForStarterCompass,
  isEligibleStarterCompassRegion,
  horizontalDistanceFromSpawn,
  buildStarterCompassRuncmd,
  assignCompassFlavourNames,
  buildCompassCustomData,
  buildCompassGiveLine,
  VILLAGE_COMPASS_NAMES,
  HEART_COMPASS_NAMES,
  NERVE_COMPASS_NAMES,
  STRUCTURE_COMPASS_NAMES,
  COMPASS_VOTE_WEIGHTS,
  STARTER_COMPASS_WEIGHTS,
}
