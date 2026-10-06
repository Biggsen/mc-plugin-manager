import type { BuildTarget, DiscordSrvSettings } from '../types'
import type { BuildInputs } from './buildPluginConfig'

/** IPC `build-configs` inputs (extends generator plugin inputs with copy/bundle plugins). */
export interface BuildHandlerInputs extends BuildInputs {
  generateAA?: boolean
  generateBookGUI?: boolean
  generateCE?: boolean
  generateTAB?: boolean
  generateLM?: boolean
  generateLMCustomDrops?: boolean
  generateMC?: boolean
  generateCW?: boolean
  generateEssentials?: boolean
  generateDiscordSRV?: boolean
  generateGriefPrevention?: boolean
  generateCrazyCrates?: boolean
  generateLuckPerms?: boolean
  generatePlaceholderAPI?: boolean
  generateVotingPlugin?: boolean
  generateExplorationCore?: boolean
  buildTarget?: BuildTarget
  discordSrv?: DiscordSrvSettings
  testBuild?: boolean
  buildNote?: string
}
