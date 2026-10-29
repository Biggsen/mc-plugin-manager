import type { RegionRecord } from './types'
import { snakeToTitleCase, splitRegionIdWords } from './shared/stringFormatters'
import { appendLegendAlertExecute } from './aaMerge'
import { structureTypeToSingularTitle } from './aaCustomStructures'

export interface AACommand {
  Goal: string
  Message: string
  Name: string
  DisplayName: string
  Type: string
  Reward?: {
    Experience?: number
    Command?: {
      Execute: string[]
      Display: string
    }
  }
}

export type AACommandsSection = {
  [commandId: string]: AACommand
}

export const STRUCTURE_DISCOVERY_XP: Record<string, number> = {
  pillager_outpost: 80,
  shipwreck: 80,
  desert_pyramid: 100,
  desert_well: 110,
  buried_treasure: 130,
  jungle_temple: 150,
  ocean_ruin: 80,
  igloo: 180,
  trail_ruins: 200,
  swamp_hut: 130,
  woodland_mansion: 350,
  ancient_city: 500,
  ruined_portal: 80,
}

/** Per-structure claimblocks (AdvancedAchievements Reward.Command); PLAYER is substituted by AA */
export const STRUCTURE_DISCOVERY_CLAIM_BLOCKS: Record<string, number> = {
  pillager_outpost: 10,
  shipwreck: 10,
  desert_pyramid: 12,
  desert_well: 13,
  buried_treasure: 15,
  jungle_temple: 18,
  ocean_ruin: 10,
  igloo: 22,
  trail_ruins: 25,
  swamp_hut: 15,
  woodland_mansion: 35,
  ancient_city: 50,
  ruined_portal: 10,
}

function regionIdToSnakeCaseName(regionId: string): string {
  return 'discover_' + regionId.toLowerCase().replace(/-/g, '_')
}

function getRegionName(regionId: string, kind: string): string {
  let name = regionId

  if (kind === 'heart' && regionId.startsWith('heart_of_')) {
    name = regionId.replace(/^heart_of_/, '')
  }
  if (kind === 'nerve' && regionId.startsWith('nerve_of_')) {
    name = regionId.replace(/^nerve_of_/, '')
  }

  return snakeToTitleCase(name)
}

/**
 * Generate AA Command ID from region ID
 * Pattern: discover + PascalCase(regionId)
 */
export function generateCommandId(regionId: string): string {
  const parts = splitRegionIdWords(regionId)

  const capitalizeOfInId = regionId.startsWith('heart_of_') || regionId.startsWith('nerve_of_')

  const convertedParts = parts.map((part, index) => {
    if (!capitalizeOfInId && index > 0 && part.toLowerCase() === 'of') {
      return 'of'
    }
    return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase()
  })

  const pascalCase = convertedParts.join('')
  return 'discover' + pascalCase
}

export function generateDisplayName(regionId: string): string {
  return snakeToTitleCase(regionId)
}

/**
 * Generate AA Commands section from region records
 */
export function generateAACommands(regions: RegionRecord[]): AACommandsSection {
  const commands: AACommandsSection = {}

  const activeRegions = regions.filter(
    (r) =>
      r.discover.method !== 'disabled' &&
      r.discover.method !== 'passive' &&
      r.kind !== 'water'
  )

  const sortedRegions = [...activeRegions].sort((a, b) => {
    const idA = a.discover.commandIdOverride || generateCommandId(a.id)
    const idB = b.discover.commandIdOverride || generateCommandId(b.id)
    return idA.localeCompare(idB)
  })

  for (const region of sortedRegions) {
    const commandId = region.discover.commandIdOverride || generateCommandId(region.id)
    const regionName = getRegionName(region.id, region.kind)
    const nameSnakeCase = regionIdToSnakeCaseName(region.id)

    let goal: string
    let message: string
    let displayName: string

    if (region.kind === 'structure') {
      const idTitle = snakeToTitleCase(region.id)
      goal = `Discover ${idTitle}`
      message = `You found ${idTitle}`
      const st = region.structureType ?? ''
      displayName = `${structureTypeToSingularTitle(st)} Found`
    } else if (region.kind === 'heart') {
      goal = `Discover the Heart of ${regionName}`
      message = `You discovered the Heart of ${regionName}`
      displayName = region.world === 'nether' ? 'Nether Heart Discovery' : 'Heart Discovery'
    } else if (region.kind === 'nerve') {
      goal = `Discover the Nerve of ${regionName}`
      message = `You discovered the Nerve of ${regionName}`
      displayName = 'Nerve Discovery'
    } else if (region.kind === 'village') {
      goal = `Discover ${regionName} Village`
      message = `You discovered the village of ${regionName}`
      displayName = 'Village Discovery'
    } else {
      if (region.world === 'nether') {
        goal = `Discover ${regionName} Nether Region`
        message = `You discovered the nether region of ${regionName}`
        displayName = 'Nether Region Discovery'
      } else {
        goal = `Discover ${regionName} Region`
        message = `You discovered the region of ${regionName}`
        displayName = 'Region Discovery'
      }
    }

    if (region.discover.displayNameOverride) {
      displayName = region.discover.displayNameOverride
    }

    const entry: AACommand = {
      Goal: goal,
      Message: message,
      Name: nameSnakeCase,
      DisplayName: displayName,
      Type: 'normal',
    }
    if (region.kind === 'structure' && region.structureType) {
      const xp = STRUCTURE_DISCOVERY_XP[region.structureType]
      const claimBlocks = STRUCTURE_DISCOVERY_CLAIM_BLOCKS[region.structureType]
      if (typeof xp === 'number') {
        entry.Reward = { Experience: xp }
        if (typeof claimBlocks === 'number') {
          entry.Reward.Command = {
            Execute: [`acb PLAYER +${claimBlocks}`],
            Display: `${claimBlocks} claimblocks`,
          }
        }
      }
    }
    appendLegendAlertExecute(entry)
    commands[commandId] = entry
  }

  return commands
}
