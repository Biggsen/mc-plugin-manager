import { readFileSync } from 'fs'
import path from 'path'
import { describe, expect, it } from 'vitest'
import { renderMilestonesDocument } from './milestonesYaml'
import { PARITY_FAMILIES, PARITY_SERVER, PARITY_SLOTS, parityRegions } from './milestonesParityFixture'

const expectedPath = path.join(process.cwd(), 'electron', 'milestonesParity.expected.yml')

describe('milestone parity', () => {
  it('matches the document previously rendered from the Advanced Achievements template', () => {
    const rendered = renderMilestonesDocument({
      regions: parityRegions(),
      structureFamilies: PARITY_FAMILIES,
      serverName: PARITY_SERVER,
      slotsByCategory: PARITY_SLOTS,
    })
    expect(rendered.yaml).toBe(readFileSync(expectedPath, 'utf8'))
  })
})