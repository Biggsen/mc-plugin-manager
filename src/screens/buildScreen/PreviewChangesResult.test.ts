import { MantineProvider } from '@mantine/core'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { PreviewPluginResult } from '../../types'
import { PreviewChangesResultView, previewPageSummary } from './PreviewChangesResult'

const labels = { aa: 'AdvancedAchievements', ce: 'ConditionalEvents', mc: 'MyCommand' }

function render(plugins: PreviewPluginResult[], ignoreTrailingWhitespace = true): string {
  return renderToStaticMarkup(
    createElement(MantineProvider, null, createElement(PreviewChangesResultView, {
      plugins,
      pluginLabels: labels,
      onSelectChanged: () => {},
      onLoadDiff: async () => ({}),
      ignoreTrailingWhitespace,
      onIgnoreTrailingWhitespaceChange: () => {},
    }))
  )
}

describe('PreviewChangesResultView', () => {
  it('lists changed files and offers to select them', () => {
    const html = render([
      {
        id: 'aa',
        status: 'unchanged',
        files: [],
      },
      {
        id: 'ce',
        status: 'changed',
        files: [
          {
            relativePath: 'ConditionalEvents/events/overworld-regions.yml',
            fileId: 'overworld-regions',
            kind: 'changed',
            unifiedDiff: '@@ -1 +1 @@\n-old\n+new\n',
          },
          {
            relativePath: 'ConditionalEvents/events/nether-regions.yml',
            fileId: 'nether-regions',
            kind: 'new',
            unifiedDiff: '@@ -0,0 +1 @@\n+added\n',
          },
          {
            relativePath: 'LuckPerms/perms.gz',
            kind: 'changed',
            binary: true,
          },
        ],
      },
      {
        id: 'mc',
        status: 'error',
        error: 'MyCommand requires a Tebex subdomain (for https://[subdomain].tebex.io)',
        files: [],
      },
    ])

    expect(html).toContain('These files differ from what a full build would write.')
    expect(html).toContain('Ignore trailing whitespace')
    expect(html).toContain('Trailing spaces and a missing final newline are ignored too.')
    expect(html).toContain('ConditionalEvents')
    expect(html).toContain('ConditionalEvents/events/overworld-regions.yml')
    expect(html).toContain('ConditionalEvents/events/nether-regions.yml')
    expect(html).toContain('new')
    expect(html).toContain('More details')
    expect(html).toContain('binary file differs')
    expect(html).toContain('Select changed and close')
    expect(html).toContain('Could not preview')
    expect(html).toContain('MyCommand')
    expect(html).not.toContain('AdvancedAchievements')
  })

  it('says the folder already matches when nothing differs', () => {
    const html = render([{ id: 'aa', status: 'unchanged', files: [] }])
    expect(html).toContain('The output folder already matches what a full build would write.')
    expect(html).not.toContain('Select changed')
  })

  it('says trailing whitespace counts when the ignore setting is off', () => {
    const html = render([{ id: 'aa', status: 'unchanged', files: [] }], false)
    expect(html).toContain('Trailing spaces and a missing final newline count as changes.')
  })
})

describe('previewPageSummary', () => {
  it('counts changed files and leaves a clean folder as a match', () => {
    expect(
      previewPageSummary([
        {
          id: 'ce',
          status: 'changed',
          files: [
            { relativePath: 'a.yml', kind: 'changed' },
            { relativePath: 'b.yml', kind: 'new' },
          ],
        },
        { id: 'aa', status: 'unchanged', files: [] },
      ]).text
    ).toBe('2 files differ from a full build.')
    expect(previewPageSummary([{ id: 'aa', status: 'unchanged', files: [] }]).text).toBe(
      'The output folder already matches a full build.'
    )
  })
})
