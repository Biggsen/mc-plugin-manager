const yaml = require('yaml')

import { STRUCTURE_DISCOVERY_CLAIM_BLOCKS, STRUCTURE_DISCOVERY_XP } from './aaCommands'
import { YAML_STRINGIFY_OPTIONS } from './utils/yamlOptions'

function renderStructureDiscoveryRewards(): string {
  const keys = Object.keys(STRUCTURE_DISCOVERY_XP).sort()
  const lines = [
    '',
    '# Experience for a structure the moment it is first recorded.',
    '# Turn this on to pay the xp amounts. Claim blocks are listed for later and are not granted.',
    'rewards:',
    '  enabled: true',
    '  claimblocks-command: "acb {player} {amount}"',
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
${renderStructureDiscoveryRewards()}`
}
