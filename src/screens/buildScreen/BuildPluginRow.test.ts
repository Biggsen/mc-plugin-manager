import { MantineProvider } from '@mantine/core'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { BUILD_PLUGINS } from './buildScreenConstants'
import { BuildPluginRow, type BuildPluginRowProps } from './BuildPluginRow'
import { CE_FILES, initialCeFileSelection } from './ceFileCatalog'
import { crazyCratesCrateFileId } from '@shared/crazyCratesFileCatalog'
import { ECORE_FILES, initialEcoreFileSelection } from './ecoreFileCatalog'
import { GUIDE_BOOKS, initialGuideBookSelection } from './guideBookCatalog'

const ce = BUILD_PLUGINS.find((plugin) => plugin.id === 'ce')!
const bookgui = BUILD_PLUGINS.find((plugin) => plugin.id === 'bookgui')!
const explorationcore = BUILD_PLUGINS.find((plugin) => plugin.id === 'explorationcore')!
const crazycrates = BUILD_PLUGINS.find((plugin) => plugin.id === 'crazycrates')!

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
  ecoreFileSelection: initialEcoreFileSelection(),
  onEcoreFileSelectionChange: () => {},
  ecoreFileVersionLabels: Object.fromEntries(
    ECORE_FILES.map((file) => [file.id, file.id === 'milestones' ? 'v8' : 'not generated yet'])
  ) as BuildPluginRowProps['ecoreFileVersionLabels'],
  crazyCratesFiles: [
    { id: 'config', label: 'Config' },
    { id: crazyCratesCrateFileId('HeartCrate'), label: 'Heart crate' },
  ],
  crazyCratesFileSelection: {},
  onCrazyCratesFileSelectionChange: () => {},
  crazyCratesFileVersionLabels: {
    config: 'v2',
    [crazyCratesCrateFileId('HeartCrate')]: 'v1',
  },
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

describe('BuildPluginRow ConditionalEvents files', () => {
  it('lists file versions only when ConditionalEvents is selected', () => {
    expect(markup(ce, false)).not.toContain('Overworld regions')
    expect(markup(ce, false)).not.toContain('Last generated: v6')
    expect(markup(ce, true)).toContain('Overworld regions')
    expect(markup(ce, true)).toContain('Last generated: v31')
    expect(markup(ce, true)).not.toContain('Last generated: v6')
    expect(markup(ce, true)).toContain('Only checked files are written')
    expect(markup(ce, true)).not.toContain('ExplorationCore record commands')
  })
})

describe('BuildPluginRow ExplorationCore files', () => {
  it('lists file versions only when ExplorationCore is selected', () => {
    expect(markup(explorationcore, false)).not.toContain('Location index')
    expect(markup(explorationcore, false)).not.toContain('Last generated: v6')
    expect(markup(explorationcore, true)).toContain('Location index')
    expect(markup(explorationcore, true)).toContain('Milestones')
    expect(markup(explorationcore, true)).toContain('Last generated: v8')
    expect(markup(explorationcore, true)).not.toContain('Last generated: v6')
    expect(markup(explorationcore, true)).toContain('Only checked files are written')
  })
})

describe('BuildPluginRow CrazyCrates files', () => {
  it('lists config and crates only when CrazyCrates is selected', () => {
    expect(markup(crazycrates, false)).not.toContain('Heart crate')
    expect(markup(crazycrates, false)).not.toContain('Last generated: v6')
    expect(markup(crazycrates, true)).toContain('Heart crate')
    expect(markup(crazycrates, true)).toContain('Config')
    expect(markup(crazycrates, true)).toContain('Last generated: v2')
    expect(markup(crazycrates, true)).not.toContain('Last generated: v6')
    expect(markup(crazycrates, true)).toContain('Only checked files are written')
    expect(markup(crazycrates, true)).toContain('Crates')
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
