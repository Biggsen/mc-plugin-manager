import type { BuildTarget, DiscordSrvSettings } from '../types'
import type { BuildInputs } from './buildPluginConfig'

/** IPC `build-configs` inputs (extends generator plugin inputs with copy/bundle plugins). */
export interface BuildHandlerInputs extends BuildInputs {
  generateAA?: boolean
  generateBookGUI?: boolean
  /** When set, only these bundled guide yml filenames are written. */
  guideBooks?: string[]
  generateCE?: boolean
  /** When set, only these ConditionalEvents file ids are written (`config` and event fragment basenames). */
  ceFiles?: string[]
  generateTAB?: boolean
  generateLM?: boolean
  generateLMCustomDrops?: boolean
  generateMC?: boolean
  generateCW?: boolean
  generateEssentials?: boolean
  generateDiscordSRV?: boolean
  generateGriefPrevention?: boolean
  generateCrazyCrates?: boolean
  /** When set, only these CrazyCrates file ids are written (`config` and `crate:<outputStem>`). */
  crazyCratesFiles?: string[]
  generateLuckPerms?: boolean
  generatePlaceholderAPI?: boolean
  generateVotingPlugin?: boolean
  generateExplorationCore?: boolean
  /** When set, only these ExplorationCore file ids are written (`config`, `totals`, `location-index`, `structure-counters`, `milestones`, `detection-sites`). */
  ecoreFiles?: string[]
  buildTarget?: BuildTarget
  discordSrv?: DiscordSrvSettings
  testBuild?: boolean
  /** Reprint stored serials with a normal header. Ignored when `testBuild` is set. */
  regenerate?: boolean
  buildNote?: string
}
