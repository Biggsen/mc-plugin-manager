import type { AAMilestoneCategorySlots, RegionRecord } from './types'
import type { StructureFamiliesMap } from './shared/milestoneTiers'

function place(
  id: string,
  kind: RegionRecord['kind'],
  world: RegionRecord['world'] = 'overworld',
  structureType?: string
): RegionRecord {
  return {
    world,
    id,
    kind,
    ...(structureType ? { structureType } : {}),
    discover: { method: 'on_enter', recipeId: 'none' },
  }
}

/** Fixed world used to prove coded milestones match the old AA-template render. */
export function parityRegions(): RegionRecord[] {
  const regions: RegionRecord[] = []
  for (let i = 1; i <= 72; i++) regions.push(place(`village_${i}`, 'village'))
  for (let i = 1; i <= 10; i++) regions.push(place(`region_${i}`, 'region'))
  for (let i = 1; i <= 10; i++) regions.push(place(`heart_${i}`, 'heart'))
  for (let i = 1; i <= 10; i++) regions.push(place(`nerve_${i}`, 'nerve'))
  for (let i = 1; i <= 7; i++) regions.push(place(`nether_region_${i}`, 'region', 'nether'))
  for (let i = 1; i <= 7; i++) regions.push(place(`nether_heart_${i}`, 'heart', 'nether'))
  for (let i = 1; i <= 12; i++) regions.push(place(`city_${i}`, 'structure', 'overworld', 'ancient_city'))
  return regions
}

export const PARITY_FAMILIES: StructureFamiliesMap = {
  ancient_city: { label: 'Ancient Cities', counter: 'ancient_cities_found' },
}

export const PARITY_SERVER = 'Parity Isle'

/** Named-slot overlay. The first village tier must show this instead of the fallback. */
export const PARITY_SLOTS: Partial<Record<string, AAMilestoneCategorySlots>> = {
  villages_discovered: {
    first: { experience: 111, items: 'emerald 4' },
  },
}
