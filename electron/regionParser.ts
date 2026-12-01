const yaml = require('yaml')
const { readFileSync, statSync } = require('fs')
const { createHash } = require('crypto')

import type {
  RegionRecord,
  ImportedSource,
  OnboardingConfig,
  RegionKind,
  RewardRecipeId,
  DiscoverMethod,
} from './types'

type RegionForgeExport = {
  regions: {
    [regionId: string]: {
      type?: 'cuboid' | 'poly2d'
      flags?: {
        greeting?: string
        farewell?: string
        [key: string]: any
      }
      parent?: string
      priority?: number
      [key: string]: any
    }
  }
}

type RegionsMetaExport = {
  format: number
  world: string
  regions: Array<{
    id: string
    world: string
    kind: RegionKind
    structureType?: string
    discover: {
      method: DiscoverMethod
      recipeId?: string
      commandIdOverride?: string
      displayNameOverride?: string
    }
    biomes?: Array<{ biome: string; percentage: number }>
    category?: string
    items?: Array<{ id: string; name: string }>
    theme?: Array<{ a: string; b: string }>
    description?: string
    coords?: { x: number; y?: number; z: number }
    activationItem?: unknown
    activationStructure?: unknown
    locationClue?: unknown
    activationClue?: unknown
  }>
  onboarding?: {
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
  spawnCenter?: {
    world: string
    x: number
    y?: number
    z: number
  }
  levelledMobs?: {
    villageBandStrategy?: string
    regionBands?: Record<string, string>
  }
  structureFamilies?: Record<string, { label: string; counter: string; shortLabel?: string }>
}

/**
 * Parse root `structureFamilies`; unknown keys on each entry are ignored.
 */
function parseStructureFamilies(
  raw: unknown
): Record<string, { label: string; counter: string; shortLabel?: string }> | undefined {
  if (raw === undefined || raw === null) return undefined
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    console.warn('structureFamilies: expected object, ignoring')
    return undefined
  }
  const out: Record<string, { label: string; counter: string; shortLabel?: string }> = {}
  for (const [typeKey, entry] of Object.entries(raw as Record<string, unknown>)) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      console.warn(`structureFamilies[${typeKey}]: expected object, skipping`)
      continue
    }
    const e = entry as Record<string, unknown>
    const label = e.label
    const counter = e.counter
    if (typeof label !== 'string' || typeof counter !== 'string' || !label.trim() || !counter.trim()) {
      console.warn(`structureFamilies[${typeKey}]: missing label or counter, skipping`)
      continue
    }
    const family: { label: string; counter: string; shortLabel?: string } = {
      label: label.trim(),
      counter: counter.trim(),
    }
    if (e.shortLabel !== undefined && e.shortLabel !== null) {
      if (typeof e.shortLabel !== 'string' || !e.shortLabel.trim()) {
        console.warn(`structureFamilies[${typeKey}]: shortLabel must be a non-blank string, ignoring`)
      } else {
        family.shortLabel = e.shortLabel.trim()
      }
    }
    out[typeKey] = family
  }
  return Object.keys(out).length > 0 ? out : undefined
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

/**
 * Parse regions-meta `coords`; invalid values are ignored with a warning.
 * Exported for unit tests.
 */
export function parseRegionCoords(
  regionId: string,
  kind: RegionKind,
  raw: unknown
): { x: number; y?: number; z: number } | undefined {
  if (raw === undefined || raw === null) return undefined
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    console.warn(`Region ${regionId}: coords expected object, ignoring`)
    return undefined
  }
  const c = raw as Record<string, unknown>
  if (!isFiniteNumber(c.x) || !isFiniteNumber(c.z)) {
    console.warn(`Region ${regionId}: coords must have numeric x and z, ignoring`)
    return undefined
  }
  if (c.y !== undefined && !isFiniteNumber(c.y)) {
    console.warn(`Region ${regionId}: coords.y must be numeric when present, ignoring`)
    return undefined
  }
  if (kind === 'system' || kind === 'water') {
    console.warn(`Region ${regionId}: coords is unusual for kind ${kind}`)
  }
  const coords: { x: number; y?: number; z: number } = { x: c.x, z: c.z }
  if (c.y !== undefined) coords.y = c.y
  return coords
}

const AMP_KINDS = new Set<RegionKind>(['heart', 'nerve', 'soul'])

function trimmedText(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : undefined
}

/**
 * AMP fields from regions-meta. The structure id is stored as given for this
 * region's world. A missing structure row is left unresolved.
 */
function parseAmpAssignment(
  regionId: string,
  kind: RegionKind,
  raw: {
    activationItem?: unknown
    activationStructure?: unknown
    locationClue?: unknown
    activationClue?: unknown
  }
): Pick<RegionRecord, 'activationItem' | 'activationStructure' | 'locationClue' | 'activationClue'> {
  const present =
    raw.activationItem !== undefined ||
    raw.activationStructure !== undefined ||
    raw.locationClue !== undefined ||
    raw.activationClue !== undefined
  if (!present) return {}
  if (!AMP_KINDS.has(kind)) {
    console.warn(`Region ${regionId}: activation fields are only valid on heart, nerve, and soul, ignoring`)
    return {}
  }

  const assignment: Pick<
    RegionRecord,
    'activationItem' | 'activationStructure' | 'locationClue' | 'activationClue'
  > = {}

  if (raw.activationItem !== undefined) {
    const item = raw.activationItem
    const record = item && typeof item === 'object' && !Array.isArray(item) ? (item as Record<string, unknown>) : null
    const id = record ? trimmedText(record.id) : undefined
    const name = record ? trimmedText(record.name) : undefined
    if (id && name) assignment.activationItem = { id, name }
    else console.warn(`Region ${regionId}: activationItem must have string id and name, ignoring`)
  }

  if (raw.activationStructure !== undefined) {
    const structureId = trimmedText(raw.activationStructure)
    if (structureId) assignment.activationStructure = canonicalizeId(structureId)
    else console.warn(`Region ${regionId}: activationStructure must be a non-empty string, ignoring`)
  }

  if (raw.locationClue !== undefined) {
    const clue = trimmedText(raw.locationClue)
    if (!clue) console.warn(`Region ${regionId}: locationClue must be a non-empty string, ignoring`)
    else if (!assignment.activationStructure) {
      console.warn(`Region ${regionId}: locationClue requires activationStructure, ignoring`)
    } else assignment.locationClue = clue
  }

  if (raw.activationClue !== undefined) {
    const clue = trimmedText(raw.activationClue)
    if (!clue) console.warn(`Region ${regionId}: activationClue must be a non-empty string, ignoring`)
    else if (!assignment.activationItem) {
      console.warn(`Region ${regionId}: activationClue requires activationItem, ignoring`)
    } else assignment.activationClue = clue
  }

  return assignment
}

/**
 * Canonicalize region ID: lowercase, preserve snake_case structure
 */
function canonicalizeId(id: string): string {
  return id.toLowerCase()
}

/**
 * Calculate file hash for tracking imports
 */
function calculateFileHash(filePath: string): string {
  const content = readFileSync(filePath)
  return createHash('sha256').update(content).digest('hex').substring(0, 16)
}

/**
 * Parse Region Forge YAML file
 */
function parseRegionFile(filePath: string): RegionForgeExport {
  try {
    const content = readFileSync(filePath, 'utf-8')
    const parsed = yaml.parse(content)
    
    if (!parsed || !parsed.regions) {
      throw new Error('Invalid Region Forge format: missing "regions" key')
    }
    
    return parsed as RegionForgeExport
  } catch (error: any) {
    throw new Error(`Failed to parse YAML file: ${error.message}`)
  }
}

/**
 * Classify a single region based on the classification rules
 * Exported for unit testing.
 */
export function classifyRegion(
  regionId: string,
  regionData: RegionForgeExport['regions'][string],
  world: 'overworld' | 'nether',
  onboarding: OnboardingConfig
): RegionRecord {
  const canonicalId = canonicalizeId(regionId)
  
  // 1. System regions
  if (canonicalId === 'spawn') {
    return {
      world,
      id: canonicalId,
      kind: 'system',
      discover: {
        method: 'disabled',
        recipeId: 'none',
      },
    }
  }
  
  // 2. Hearts
  if (canonicalId.startsWith('heart_of_')) {
    return {
      world,
      id: canonicalId,
      kind: 'heart',
      discover: {
        method: 'on_enter',
        recipeId: world === 'overworld' ? 'heart' : 'nether_heart',
      },
    }
  }

  // 3. Nerves (overworld only)
  if (canonicalId.startsWith('nerve_of_') && world === 'overworld') {
    return {
      world,
      id: canonicalId,
      kind: 'nerve',
      discover: {
        method: 'on_enter',
        recipeId: 'nerve',
      },
    }
  }

  // 4. Souls (overworld only)
  if (canonicalId.startsWith('soul_of_') && world === 'overworld') {
    return {
      world,
      id: canonicalId,
      kind: 'soul',
      discover: {
        method: 'on_enter',
        recipeId: 'soul',
      },
    }
  }
  
  // 5. First-join region
  const isFirstJoin = onboarding.startRegionId && canonicalId === canonicalizeId(onboarding.startRegionId)
  if (isFirstJoin) {
    return {
      world,
      id: canonicalId,
      kind: 'region', // First-join regions are regular regions, not system
      discover: {
        method: 'first_join',
        recipeId: world === 'overworld' ? 'region' : 'nether_region',
      },
    }
  }
  
  // 6. Regular regions (check for village)
  const greeting = regionData.flags?.greeting || ''
  const isVillage = greeting.toLowerCase().includes('village')
  
  return {
    world,
    id: canonicalId,
    kind: isVillage ? 'village' : 'region',
    discover: {
      method: 'on_enter',
      recipeId: world === 'overworld' ? 'region' : 'nether_region',
    },
  }
}

/**
 * Import regions from a Region Forge export file
 */
export function importRegions(
  filePath: string,
  world: 'overworld' | 'nether',
  existingRegions: RegionRecord[],
  onboarding: OnboardingConfig
): {
  regions: RegionRecord[]
  source: ImportedSource
} {
  // Parse the file
  const regionData = parseRegionFile(filePath)
  
  // Get file metadata
  const stats = statSync(filePath)
  const fileHash = calculateFileHash(filePath)
  const importedAt = new Date().toISOString()
  const filename = require('path').basename(filePath)
  
  // Calculate spawn center if spawn region exists
  let spawnCenter: { world: string; x: number; z: number } | undefined
  const spawnRegion = regionData.regions['spawn']
  if (spawnRegion && spawnRegion.type === 'cuboid' && spawnRegion.min && spawnRegion.max) {
    const min = spawnRegion.min
    const max = spawnRegion.max
    const x = Math.floor((min.x + max.x) / 2)
    const z = Math.floor((min.z + max.z) / 2)
    
    // Extract world name from path or default to "world"
    // Path format: .../worlds/{worldName}/regions.yml
    const pathParts = filePath.split(/[/\\]/)
    const worldsIndex = pathParts.findIndex((part: string) => part === 'worlds')
    const worldName = worldsIndex >= 0 && worldsIndex < pathParts.length - 1 
      ? pathParts[worldsIndex + 1] 
      : 'world'
    
    spawnCenter = { world: worldName, x, z }
  }
  
  // Remove existing regions from this world
  const otherWorldRegions = existingRegions.filter((r) => r.world !== world)
  
  // Process each region
  const newRegions: RegionRecord[] = []
  for (const [regionId, regionInfo] of Object.entries(regionData.regions)) {
    const classified = classifyRegion(regionId, regionInfo, world, onboarding)
    newRegions.push(classified)
  }
  
  // Combine: other worlds + new regions (last import wins for duplicates)
  const regionMap = new Map<string, RegionRecord>()
  
  // Add existing regions from other worlds
  for (const region of otherWorldRegions) {
    regionMap.set(`${region.world}:${region.id}`, region)
  }
  
  // Add/overwrite with new regions (this handles de-duplication)
  for (const region of newRegions) {
    regionMap.set(`${region.world}:${region.id}`, region)
  }
  
  const allRegions = Array.from(regionMap.values())
  
  return {
    regions: allRegions,
    source: {
      label: world,
      originalFilename: filename,
      importedAtIso: importedAt,
      fileHash,
      spawnCenter,
    },
  }
}

/**
 * Map world string to canonical world type
 */
function mapWorld(world: string): 'overworld' | 'nether' | 'end' {
  const lower = world.toLowerCase()
  if (lower === 'nether' || lower === 'world_nether') {
    return 'nether'
  }
  if (lower === 'end' || lower === 'world_the_end') {
    return 'end'
  }
  return 'overworld'
}

/**
 * When regions-meta omits `discover.recipeId`, derive a stored value from `kind` + `world`.
 * Generators use `kind` + `world`, not `recipeId`; this keeps profiles backward-compatible.
 */
function deriveRecipeIdFromKindWorld(kind: RegionKind, world: 'overworld' | 'nether' | 'end'): RewardRecipeId {
  switch (kind) {
    case 'system':
      return 'none'
    case 'village':
      return 'village'
    case 'heart':
      if (world === 'nether') return 'nether_heart'
      if (world === 'end') return 'end_heart'
      return 'heart'
    case 'nerve':
      return 'nerve'
    case 'soul':
      return 'soul'
    case 'region':
      if (world === 'nether') return 'nether_region'
      if (world === 'end') return 'end_region'
      return 'region'
    case 'structure':
      return 'none'
    case 'water':
      return 'none'
  }
}

const VALID_DISCOVER_METHODS: DiscoverMethod[] = ['disabled', 'on_enter', 'first_join', 'passive']

function parseDiscoverMethod(raw: string | undefined): DiscoverMethod | null {
  if (!raw || typeof raw !== 'string') return null
  const m = raw.trim() as DiscoverMethod
  return VALID_DISCOVER_METHODS.includes(m) ? m : null
}

/**
 * Validate and map recipeId to allowed value
 */
function validateRecipeId(
  recipeId: string,
  world: 'overworld' | 'nether' | 'end'
): RewardRecipeId {
  const allowed = [
    'none',
    'region',
    'nether_region',
    'end_region',
    'heart',
    'nerve',
    'soul',
    'nether_heart',
    'end_heart',
    'village',
  ]
  if (allowed.includes(recipeId)) {
    return recipeId as RewardRecipeId
  }

  console.warn(`Invalid recipeId: ${recipeId}, defaulting based on world`)
  if (world === 'nether') {
    return 'nether_region'
  }
  if (world === 'end') {
    return 'end_region'
  }
  return 'region'
}

/**
 * Import regions from a regions-meta.yml file
 */
export function importRegionsMeta(
  filePath: string,
  world: 'overworld' | 'nether' | 'end'
): {
  regions: RegionRecord[]
  world: 'overworld' | 'nether' | 'end'
  source: ImportedSource
  onboarding?: OnboardingConfig
  spawnCenter?: { world: string; x: number; y?: number; z: number }
  levelledMobs?: { villageBandStrategy?: string; regionBands?: Record<string, string> }
  structureFamilies?: Record<string, { label: string; counter: string; shortLabel?: string }>
} {
  // Read and parse YAML
  let parsed: RegionsMetaExport
  try {
    const content = readFileSync(filePath, 'utf-8')
    parsed = yaml.parse(content)
    if (!parsed) {
      throw new Error('Failed to parse YAML: file is empty or invalid')
    }
  } catch (error: any) {
    throw new Error(`Failed to parse YAML file: ${error.message}`)
  }

  // Validate format
  if (parsed.format !== 1) {
    throw new Error(`Unsupported regions-meta format: expected 1, got ${parsed.format}`)
  }

  // Validate root world
  if (!parsed.world) {
    throw new Error('Missing required field: world')
  }

  // Map root world
  const mappedWorld = mapWorld(parsed.world)
  if (world !== mappedWorld) {
    throw new Error(`World mismatch: file contains world "${parsed.world}" (mapped to "${mappedWorld}") but import requested "${world}"`)
  }

  // Validate regions
  if (!Array.isArray(parsed.regions)) {
    throw new Error('Missing or invalid "regions" field: must be an array')
  }

  const structureFamilies = parseStructureFamilies(parsed.structureFamilies)

  const VALID_REGION_KINDS: readonly RegionKind[] = [
    'system',
    'region',
    'village',
    'heart',
    'nerve',
    'soul',
    'structure',
    'water',
  ]

  // Process regions
  const regions: RegionRecord[] = []
  for (const region of parsed.regions) {
    // Validate required fields
    if (!region.id || !region.world || !region.kind || !region.discover) {
      console.warn(`Skipping region with missing required fields: ${JSON.stringify(region)}`)
      continue
    }

    if (!VALID_REGION_KINDS.includes(region.kind as RegionKind)) {
      console.warn(`Skipping region ${region.id}: unknown kind "${region.kind}"`)
      continue
    }

    const discoverMethod = parseDiscoverMethod(region.discover.method)
    if (!discoverMethod) {
      console.warn(`Skipping region ${region.id}: invalid discover.method "${region.discover.method}"`)
      continue
    }

    if (region.kind === 'structure') {
      const st = region.structureType
      if (!st || typeof st !== 'string' || !st.trim()) {
        console.warn(`Skipping structure region with missing structureType: ${region.id}`)
        continue
      }
      if (!structureFamilies || !(st in structureFamilies)) {
        console.warn(
          `Skipping structure region ${region.id}: structureType "${st}" not in structureFamilies`
        )
        continue
      }
      if (discoverMethod !== 'on_enter') {
        console.warn(
          `Structure region ${region.id}: discover.method is ${discoverMethod} (generators only emit CE for on_enter)`
        )
      }
    }

    if (region.kind === 'water' && (discoverMethod === 'disabled' || discoverMethod === 'passive')) {
      console.warn(
        `Water region ${region.id}: discover.method ${discoverMethod} is discouraged; use on_enter`
      )
    }

    if (region.kind === 'nerve' && mappedWorld !== 'overworld') {
      console.warn(
        `Skipping region ${region.id}: kind nerve is only valid when file world is overworld`
      )
      continue
    }

    if (region.kind === 'soul' && mappedWorld !== 'overworld') {
      console.warn(
        `Skipping region ${region.id}: kind soul is only valid when file world is overworld`
      )
      continue
    }

    // Validate region.world matches root world (warn if not)
    const regionWorldMapped = mapWorld(region.world)
    if (regionWorldMapped !== mappedWorld) {
      console.warn(`Region ${region.id} has world ${region.world} (mapped to ${regionWorldMapped}) but file root world is ${parsed.world} (mapped to ${mappedWorld})`)
    }

    // Map region
    const canonicalId = canonicalizeId(region.id)
    const rawRecipeId = region.discover.recipeId
    const recipeId =
      rawRecipeId !== undefined && rawRecipeId !== ''
        ? validateRecipeId(String(rawRecipeId), mappedWorld)
        : deriveRecipeIdFromKindWorld(region.kind, mappedWorld)

    const record: RegionRecord = {
      world: mappedWorld,
      id: canonicalId,
      kind: region.kind as RegionKind,
      discover: {
        method: discoverMethod,
        recipeId,
        commandIdOverride: region.discover.commandIdOverride,
        displayNameOverride: region.discover.displayNameOverride,
      },
    }
    if (region.structureType) record.structureType = region.structureType
    if (region.biomes?.length) record.biomes = region.biomes
    if (region.category) record.category = region.category
    if (region.items?.length) record.items = region.items
    if (region.theme?.length) record.theme = region.theme
    if (region.description) record.description = region.description
    const coords = parseRegionCoords(canonicalId, region.kind as RegionKind, region.coords)
    if (coords) record.coords = coords
    const amp = parseAmpAssignment(canonicalId, region.kind as RegionKind, region)
    if (amp.activationItem) record.activationItem = amp.activationItem
    if (amp.activationStructure) record.activationStructure = amp.activationStructure
    if (amp.locationClue) record.locationClue = amp.locationClue
    if (amp.activationClue) record.activationClue = amp.activationClue

    regions.push(record)
  }

  // Build source
  const fileHash = calculateFileHash(filePath)
  const importedAt = new Date().toISOString()
  const filename = require('path').basename(filePath)

  const source: ImportedSource = {
    label: mappedWorld,
    originalFilename: filename,
    importedAtIso: importedAt,
    fileHash,
    spawnCenter: parsed.spawnCenter,
  }

  // Extract optional sections
  const result: {
    regions: RegionRecord[]
    world: 'overworld' | 'nether' | 'end'
    source: ImportedSource
    onboarding?: OnboardingConfig
    spawnCenter?: { world: string; x: number; y?: number; z: number }
    levelledMobs?: { villageBandStrategy?: string; regionBands?: Record<string, string> }
    structureFamilies?: Record<string, { label: string; counter: string; shortLabel?: string }>
  } = {
    regions,
    world: mappedWorld,
    source,
  }

  if (parsed.onboarding) {
    result.onboarding = {
      startRegionId: parsed.onboarding.startRegionId,
      teleport: {
        world: parsed.onboarding.teleport.world,
        x: parsed.onboarding.teleport.x,
        y: parsed.onboarding.teleport.y,
        z: parsed.onboarding.teleport.z,
        yaw: parsed.onboarding.teleport.yaw,
        pitch: parsed.onboarding.teleport.pitch,
      },
    }
  }

  if (parsed.spawnCenter) {
    result.spawnCenter = parsed.spawnCenter
  }

  if (parsed.levelledMobs) {
    result.levelledMobs = parsed.levelledMobs
  }

  if (structureFamilies) {
    result.structureFamilies = structureFamilies
  }

  return result
}

module.exports = { importRegions, importRegionsMeta, classifyRegion, parseRegionCoords }
