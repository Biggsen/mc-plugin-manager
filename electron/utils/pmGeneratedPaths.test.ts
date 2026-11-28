import { describe, it, expect } from 'vitest'
import { getPmGeneratedEntries } from './pmGeneratedPaths'

describe('getPmGeneratedEntries', () => {
  it('includes EssentialsX propagated config and rules files', () => {
    const { entries } = getPmGeneratedEntries()
    const byId = Object.fromEntries(
      entries.map((e) => [e.id, e.relativePath.replace(/\\/g, '/')])
    )

    expect(byId['essentials-config']).toBe('essentials/config.yml')
    expect(byId['essentials-rules']).toBe('essentials/rules.txt')
    expect(byId['explorationcore-config']).toBe('ExplorationCore/config.yml')
    expect(byId['explorationcore-guides']).toBe('ExplorationCore/guides.yml')
    expect(byId['explorationcore-totals']).toBe('ExplorationCore/totals.yml')
    expect(byId['explorationcore-location-index']).toBe('ExplorationCore/location/index.yml')
    expect(byId['explorationcore-structure-counters']).toBe('ExplorationCore/structure-counters.yml')
    expect(byId['explorationcore-milestones']).toBe('ExplorationCore/milestones.yml')
    expect(byId['explorationcore-detection-sites']).toBe('ExplorationCore/detection-sites.yml')
    expect(byId['explorationcore-activation-sites']).toBe('ExplorationCore/activation-sites.yml')
  })
})
