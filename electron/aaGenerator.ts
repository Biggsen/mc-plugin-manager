/**
 * Advanced Achievements config generation — public facade.
 * Implementation split across aaCommands, aaCustomExploration, aaCustomStructures, aaMerge.
 */
export { generateAACommands, generateCommandId, generateDisplayName } from './aaCommands'
export type { AACommand, AACommandsSection } from './aaCommands'

export {
  generateAACustom,
  generateTotalDiscoveredCustom,
  calculateTiers,
  VILLAGES_TEMPLATE,
  REGIONS_TEMPLATE,
  HEARTS_TEMPLATE,
  NETHER_REGIONS_TEMPLATE,
  NETHER_HEARTS_TEMPLATE,
} from './aaCustomExploration'
export type { TierTemplate, TierCalculationOptions } from './aaCustomExploration'

export {
  structureTypeToSingularTitle,
  structuresFoundTierSpecs,
  structuresFoundTenDisplayNames,
  type StructureFamiliesMap,
} from './aaCustomStructures'

export {
  mergeAAConfig,
  aaRewardFromSlot,
  applyMilestoneRewardToEntry,
} from './aaMerge'

export { rewardDisplayFromCeExecuteLine } from './shared/ceRewardTokens'
