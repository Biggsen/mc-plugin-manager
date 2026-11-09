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
      ceFileVersionsSnapshot: { 'overworld-regions': 31, 'nether-hearts': 4 },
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
    expect(markup).toContain('ConditionalEvents (Overworld regions v31, Nether hearts v4)')
    expect(markup).not.toContain('ConditionalEvents (v30)')
  })

  it('names the ExplorationCore files written by the build', () => {
    const report: BuildReport = {
      buildId: 'build-1',
      timestamp: '2026-10-16T00:00:00.000Z',
      regionCounts,
      generated: {
        aa: false,
        bookgui: false,
        ce: false,
        tab: false,
        lm: false,
        mc: false,
        cw: false,
        explorationcore: true,
      },
      warnings: [],
      errors: [],
      generatorVersionsSnapshot: { explorationcore: 4 },
      ecoreFileVersionsSnapshot: { milestones: 5, config: 2 },
    }
    const server = { generatorVersions: { explorationcore: 4 } } as ServerProfile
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
    expect(markup).toContain('ExplorationCore (Config v2, Milestones v5)')
    expect(markup).not.toContain('ExplorationCore (v4)')
  })

  it('names the CrazyCrates files written by the build', () => {
    const report: BuildReport = {
      buildId: 'build-1',
      timestamp: '2026-10-16T00:00:00.000Z',
      regionCounts,
      generated: {
        aa: false,
        bookgui: false,
        ce: false,
        tab: false,
        lm: false,
        mc: false,
        cw: false,
        crazycrates: true,
      },
      warnings: [],
      errors: [],
      generatorVersionsSnapshot: { crazycrates: 1 },
      crazyCratesFileVersionsSnapshot: { config: 2, 'crate:HeartCrate': 3 },
    }
    const server = { generatorVersions: { crazycrates: 1 } } as ServerProfile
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
    expect(markup).toContain('CrazyCrates (Config v2, Heart crate v3)')
    expect(markup).not.toContain('CrazyCrates (v1)')
  })
})
