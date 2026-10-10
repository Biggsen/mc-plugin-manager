const yaml = require('yaml')

import { YAML_STRINGIFY_OPTIONS } from './utils/yamlOptions'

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
`
}
