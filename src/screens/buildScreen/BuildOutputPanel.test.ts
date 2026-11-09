import { MantineProvider } from '@mantine/core'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { ServerProfile } from '../../types'
import { getInitialPluginOptions } from './buildScreenConstants'
import { initialCeFileSelection } from './ceFileCatalog'
import { initialEcoreFileSelection } from './ecoreFileCatalog'
import { initialGuideBookSelection } from './guideBookCatalog'
import { BuildOutputPanel } from './BuildOutputPanel'

function markup(mode: { testBuild?: boolean; regenerate?: boolean; buildNote?: string }) {
  return renderToStaticMarkup(
    createElement(
      MantineProvider,
      null,
      createElement(BuildOutputPanel, {
        server: { id: 'srv-1' } as ServerProfile,
        buildTarget: 'next',
        discordSrv: {
          botToken: '',
          globalChannelId: '',
          statusChannelId: '',
          consoleChannelId: '',
          discordInviteUrl: '',
        },
        mcTebexSubdomain: '',
        voteSites: [],
        includeTestSite: false,
        pluginOptions: getInitialPluginOptions(),
        setPluginOptions: () => {},
        ceFileSelection: initialCeFileSelection(),
        setCeFileSelection: () => {},
        guideBookSelection: initialGuideBookSelection(),
        setGuideBookSelection: () => {},
        ecoreFileSelection: initialEcoreFileSelection(),
        setEcoreFileSelection: () => {},
        crazyCratesFiles: [{ id: 'config', label: 'Config' }],
        crazyCratesFileSelection: {},
        setCrazyCratesFileSelection: () => {},
        outDir: 'C:/out',
        handleOpenOutputFolder: async () => {},
        openFolderError: null,
        setOpenFolderError: () => {},
        savedOutputPaths: [],
        selectOutputDirectory: async () => {},
        propagateToPluginFolders: false,
        outputPresetsReady: true,
        buildNote: mode.buildNote ?? '',
        setBuildNote: () => {},
        testBuild: Boolean(mode.testBuild),
        setTestBuild: () => {},
        regenerate: Boolean(mode.regenerate),
        setRegenerate: () => {},
        validationError: null,
        setValidationError: () => {},
        isBuilding: false,
        handleBuild: async () => {},
        buildResult: null,
      })
    )
  )
}

describe('BuildOutputPanel build action', () => {
  it('names the button for a new build, a regenerate, and a test build', () => {
    expect(markup({})).toContain('Build New Configs')
    expect(markup({ regenerate: true, buildNote: 'reprint v6' })).toContain('Regenerate Configs')
    expect(markup({ testBuild: true })).toContain('Build Test Configs')
  })

  it('shows a Regenerate checkbox beside the test build option', () => {
    const html = markup({})
    expect(html).toContain('Regenerate')
    expect(html).toContain('Test build (no version bump)')
  })
})
