const yaml = require('yaml')

import { MILESTONE_CATEGORY_ORDER } from './shared/milestoneTiers'
import { YAML_STRINGIFY_OPTIONS } from './utils/yamlOptions'

const MILESTONE_CATEGORY_KEYS = new Set<string>(MILESTONE_CATEGORY_ORDER)

function isMilestoneCategory(key: string): boolean {
  return MILESTONE_CATEGORY_KEYS.has(key) || key.endsWith('_found')
}

/**
 * Clear Commands and drop milestone categories from Custom.
 * `votes` and every other non-milestone category stay.
 */
export function mergeAAConfig(existingConfigPath: string): string {
  const fs = require('fs')
  const content = fs.readFileSync(existingConfigPath, 'utf-8')
  const config = yaml.parse(content)

  config.Commands = {}

  if (config.Custom && typeof config.Custom === 'object' && !Array.isArray(config.Custom)) {
    for (const category of Object.keys(config.Custom)) {
      if (isMilestoneCategory(category)) delete config.Custom[category]
    }
  }

  return yaml.stringify(config, YAML_STRINGIFY_OPTIONS)
}
