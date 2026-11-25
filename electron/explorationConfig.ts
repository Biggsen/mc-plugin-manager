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

function renderFirstDiscoverer(): string {
  return `
# UUIDs left out of the first-discoverer line. Their discoveries still record.
first-discoverer:
  excluded-players:
    #verzion
    - "f7d0c52a-f9cd-49f4-9f21-16e988fdf4fc"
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
# A crate for a region, village, heart, nerve, or soul the moment it is first recorded.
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
    overworld_soul: SoulCrate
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

function renderDetection(): string {
  return `
# Short grass placed near a Heart can become a flower.
# Redstone ore mined near a Nerve can drop coal.
# A soul section is required for detection to load. It sets the candle radius only.
# The chance is highest at the site and falls to zero at the edge of its ellipsoid.
# Horizontal radius is X and Z. Vertical radius is Y. Both are in blocks.
# worlds.overworld is the Bukkit world folder.
# Sites are read from plugins/ExplorationCore/detection-sites.yml.
# A missing or bad site file leaves the grass and the ore alone.
detection:
  enabled: true
  max-probability: 0.9
  falloff: 1.5

  worlds:
    overworld: world

  heart:
    horizontal-radius: 256
    vertical-radius: 64
    place: SHORT_GRASS
    become: POPPY

  nerve:
    horizontal-radius: 256
    vertical-radius: 32
    ores:
      - REDSTONE_ORE
      - DEEPSLATE_REDSTONE_ORE
    drop: COAL

  soul:
    horizontal-radius: 256
    vertical-radius: 128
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
${renderMessages()}${renderFirstDiscoverer()}${renderStructureDiscoveryRewards()}${renderDiscoveryCrates()}${renderRegionBooks()}${renderDetection()}`
}
