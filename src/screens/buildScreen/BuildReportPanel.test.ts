import { MantineProvider } from '@mantine/core'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { BuildReport, ServerProfile } from '../../types'
import { BuildReportPanel } from './BuildReportPanel'

const regionCounts: BuildReport['regionCounts'] = {
  overworld: 0,
  nether: 0,
  hearts: 0,
  villages: 0,
  regions: 0,
  system: 0,
  structures: 0,
  water: 0,
}

describe('BuildReportPanel ConditionalEvents versions', () => {
  it('names the ConditionalEvents files written by the build', () => {
    const report: BuildReport = {
      buildId: 'build-1',
      timestamp: '2026-10-16T00:00:00.000Z',
      regionCounts,
      generated: {
        aa: false,
        bookgui: false,
        ce: true,
        tab: false,
        lm: false,
        mc: false,
        cw: false,
      },
      warnings: [],
      errors: [],
      generatorVersionsSnapshot: { ce: 30 },
      ceFileVersionsSnapshot: { 'overworld-regions': 31, potions: 4 },
    }
    const server = { generatorVersions: { ce: 30 } } as ServerProfile
    const markup = renderToStaticMarkup(
      createElement(
        MantineProvider,
        null,
        createElement(BuildReportPanel, {
          server,
          buildReport: report,
          pastBuilds: [],
          loadBuildReport: async () => {},
        })
      )
    )
    expect(markup).toContain('ConditionalEvents (Overworld regions v31, Potions v4)')
    expect(markup).not.toContain('ConditionalEvents (v30)')
  })
})
