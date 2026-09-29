import { MantineProvider } from '@mantine/core'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { BUILD_PLUGINS } from './buildScreenConstants'
import { BuildPluginRow, type BuildPluginRowProps } from './BuildPluginRow'

const ce = BUILD_PLUGINS.find((plugin) => plugin.id === 'ce')!
const aa = BUILD_PLUGINS.find((plugin) => plugin.id === 'aa')!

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
