import { MantineProvider } from '@mantine/core'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { BUILD_PLUGINS } from './buildScreenConstants'
import { BuildPluginRow, type BuildPluginRowProps } from './BuildPluginRow'
import { CE_FILES, initialCeFileSelection } from './ceFileCatalog'
import { GUIDE_BOOKS, initialGuideBookSelection } from './guideBookCatalog'

const ce = BUILD_PLUGINS.find((plugin) => plugin.id === 'ce')!
const aa = BUILD_PLUGINS.find((plugin) => plugin.id === 'aa')!
const bookgui = BUILD_PLUGINS.find((plugin) => plugin.id === 'bookgui')!

const base: Omit<BuildPluginRowProps, 'plugin' | 'checked' | 'onCheckedChange'> = {
  lastGeneratedLabel: 'v6',
  expanded: false,
  onToggleExpand: () => {},
  buildTarget: 'next',
  discordSrv: {},
  setDiscordSrv: () => {},
  persistDiscordSrv: async () => {},
  mcTebexSubdomain: '',
  setMcTebexSubdomain: () => {},
  voteSites: [],
  includeTestSite: false,
  onPersistVotingPlugin: async () => {},
  recordExplorationDiscoveries: false,
  onRecordExplorationDiscoveriesChange: () => {},
  guideBookSelection: initialGuideBookSelection(),
  onGuideBookSelectionChange: () => {},
  guideBookVersionLabels: Object.fromEntries(
    GUIDE_BOOKS.map((book) => [book.filename, book.filename === 'guide_structures.yml' ? 'v4' : 'not generated yet'])
  ) as BuildPluginRowProps['guideBookVersionLabels'],
  ceFileSelection: initialCeFileSelection(),
  onCeFileSelectionChange: () => {},
  ceFileVersionLabels: Object.fromEntries(
    CE_FILES.map((file) => [file.id, file.id === 'overworld-regions' ? 'v31' : 'not generated yet'])
  ) as BuildPluginRowProps['ceFileVersionLabels'],
}

function markup(plugin: BuildPluginRowProps['plugin'], checked: boolean): string {
  return renderToStaticMarkup(
    createElement(
      MantineProvider,
      null,
      createElement(BuildPluginRow, {
        ...base,
        plugin,
        checked,
        onCheckedChange: () => {},
      })
    )
  )
}

describe('BuildPluginRow ExplorationCore checkbox', () => {
  it('shows the record-command checkbox only when ConditionalEvents is selected', () => {
    expect(markup(ce, false)).not.toContain('ExplorationCore record commands')
    expect(markup(aa, true)).not.toContain('ExplorationCore record commands')
    expect(markup(ce, true)).toContain('ExplorationCore record commands')
  })
})

describe('BuildPluginRow ConditionalEvents files', () => {
  it('lists file versions only when ConditionalEvents is selected', () => {
    expect(markup(ce, false)).not.toContain('Overworld regions')
    expect(markup(ce, false)).not.toContain('Last generated: v6')
    expect(markup(ce, true)).toContain('Overworld regions')
    expect(markup(ce, true)).toContain('Last generated: v31')
    expect(markup(ce, true)).not.toContain('Last generated: v6')
    expect(markup(ce, true)).toContain('Only checked files are written')
    expect(markup(ce, true)).toContain('ExplorationCore record commands')
  })
})

describe('BuildPluginRow guide books', () => {
  it('lists guide books only when BookGUI is selected', () => {
    expect(markup(bookgui, false)).not.toContain('Structures')
    expect(markup(bookgui, true)).toContain('Structures')
    expect(markup(bookgui, true)).toContain('Last generated: v4')
    expect(markup(bookgui, true)).not.toContain('Last generated: v6')
    expect(markup(bookgui, true)).toContain('Only checked books are written')
  })
})
