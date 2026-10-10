import { describe, expect, it } from 'vitest'
const yaml = require('yaml')

import { renderExplorationConfigYaml } from './explorationConfig'

describe('renderExplorationConfigYaml', () => {
  it('writes the config name as a plain server-name', () => {
    const text = renderExplorationConfigYaml('Charidh')
    expect(text).toContain('server-name: Charidh\n')
    expect(text).toContain('file: exploration.db\n')
    expect(text).toContain('debug: false\n')
    expect(text).toContain('# Stored with every discovery.')
    expect(text).toContain('# Relative paths are resolved inside plugins/ExplorationCore/.')
    expect(text).toContain('# Logs each recorded discovery and each ignored duplicate.')

    const parsed = yaml.parse(text)
    expect(parsed['server-name']).toBe('Charidh')
    expect(parsed.database.file).toBe('exploration.db')
    expect(parsed.debug).toBe(false)
  })

  it('quotes a name that is not a plain YAML scalar', () => {
    const text = renderExplorationConfigYaml('Charidh: East')
    const parsed = yaml.parse(text)
    expect(parsed['server-name']).toBe('Charidh: East')
  })

  it('refuses a blank server name', () => {
    expect(() => renderExplorationConfigYaml('   ')).toThrow(/blank/)
  })
})
