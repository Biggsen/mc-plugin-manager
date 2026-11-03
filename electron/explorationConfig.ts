const yaml = require('yaml')

import { STRUCTURE_DISCOVERY_CLAIM_BLOCKS, STRUCTURE_DISCOVERY_XP } from './shared/structureDiscoveryRewards'
import { YAML_STRINGIFY_OPTIONS } from './utils/yamlOptions'

function renderMessages(): string {
  return `
# Prefix for player-facing exploration chat notifications.
# Leave blank to disable.
messages:
  prefix: "§6⌖ §r"
`
}

function renderStructureDiscoveryRewards(): string {
  const keys = Object.keys(STRUCTURE_DISCOVERY_XP).sort()
  const lines = [
    '',
    '# Experience and claim blocks for a structure the moment it is first recorded.',
    '# Turn this on to pay the xp amounts and run claimblocks-command.',
    '# {player} and {amount} are filled in when the command is dispatched.',
    'rewards:',
    '  enabled: true',
    '  claimblocks-command: "acb {player} {amount}"',
    '',
    '  structures:',
  ]
  for (const key of keys) {
    const xp = STRUCTURE_DISCOVERY_XP[key]
    const claimblocks = STRUCTURE_DISCOVERY_CLAIM_BLOCKS[key]
    if (typeof claimblocks !== 'number') {
      throw new Error(`ExplorationCore config: missing claimblocks for ${key}`)
    }
    lines.push(`    ${key}:`, `      xp: ${xp}`, `      claimblocks: ${claimblocks}`)
  }
  return `${lines.join('\n')}\n`
}

function renderDiscoveryCrates(): string {
  return `
# A crate for a region, village, heart, or nerve the moment it is first recorded.
# Turn this on to run command. {player} and {crate} are filled in when it is dispatched.
# CrazyCrates presents the reward.
discovery-crates:
  enabled: true
  command: "cc give virtual {crate} 1 {player}"

  rewards:
    overworld_region: RegionCrate
    nether_region: RegionCrate
    overworld_village: VillageCrate
    overworld_heart: HeartCrate
    nether_heart: HeartCrate
    overworld_nerve: NerveCrate
`
}

function renderRegionBooks(): string {
  return `
# LuckPerms permission for an overworld region the moment it is first recorded.
# Turn this on to run command. {player} and {region} are filled in when it is dispatched.
# {player} is the name stored on the discovery. {region} is the region id, lowercased.
# The player is not notified.
region-books:
  enabled: true
  command: "lp user {player} permission set bookgui.book.{region} true"
`
}

/**
 * ExplorationCore config.yml. `serverName` is the resolved config name
 * (Charidh, Lowothra), written as a plain YAML scalar when it can be.
 */
export function renderExplorationConfigYaml(serverName: string): string {
  const name = serverName.trim()
  if (!name) {
    throw new Error('ExplorationCore config: server name is blank')
  }
  const scalar = yaml.stringify(name, YAML_STRINGIFY_OPTIONS).trimEnd()
  return `# Stored with every discovery. A blank value refuses new records.
# Changing this later leaves existing rows on their original name.
server-name: ${scalar}

database:
  # Relative paths are resolved inside plugins/ExplorationCore/.
  file: exploration.db

# Logs each recorded discovery and each ignored duplicate.
debug: false
${renderMessages()}${renderStructureDiscoveryRewards()}${renderDiscoveryCrates()}${renderRegionBooks()}`
}
