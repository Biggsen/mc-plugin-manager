import { describe, expect, it } from 'vitest'
import type { PreviewPluginResult } from '../../types'
import { applyPreviewToSelection, type PreviewSelectionState } from './previewSelection'

const current: PreviewSelectionState = {
  plugins: {
    aa: { generate: false },
    ce: { generate: true },
    tab: { generate: true },
    mc: { generate: true },
    bookgui: { generate: false },
    explorationcore: { generate: false },
    crazycrates: { generate: false },
  },
  ceFiles: { config: true, 'overworld-regions': true, 'nether-hearts': true },
  guideBooks: { 'guide_regions.yml': true, 'guide_lore.yml': true },
  ecoreFiles: { config: true, totals: true, milestones: true },
  crazyCratesFiles: { config: true, 'crate:HeartCrate': true },
}

function plugin(
  id: string,
  status: PreviewPluginResult['status'],
  files: PreviewPluginResult['files'] = []
): PreviewPluginResult {
  return { id, status, files }
}

describe('applyPreviewToSelection', () => {
  it('checks changed plugins, unchecks matches, and leaves preview errors alone', () => {
    const next = applyPreviewToSelection(
      current,
      [
        plugin('aa', 'changed', [{ relativePath: 'aa.yml', kind: 'changed' }]),
        plugin('tab', 'unchanged'),
        plugin('mc', 'error', []),
        plugin('ce', 'changed', [
          { relativePath: 'ConditionalEvents/events/overworld-regions.yml', fileId: 'overworld-regions', kind: 'changed' },
        ]),
        plugin('bookgui', 'unchanged'),
      ],
      ['config', 'overworld-regions', 'nether-hearts'],
      ['guide_regions.yml', 'guide_lore.yml'],
      ['config', 'totals', 'milestones'],
      ['config', 'crate:HeartCrate']
    )

    expect(next.plugins.aa.generate).toBe(true)
    expect(next.plugins.tab.generate).toBe(false)
    expect(next.plugins.mc.generate).toBe(true)
    expect(next.plugins.ce.generate).toBe(true)
    expect(next.plugins.bookgui.generate).toBe(false)
    expect(next.ceFiles).toEqual({ config: false, 'overworld-regions': true, 'nether-hearts': false })
    expect(next.guideBooks).toEqual(current.guideBooks)
    expect(next.ecoreFiles).toEqual(current.ecoreFiles)
    expect(next.crazyCratesFiles).toEqual(current.crazyCratesFiles)
  })

  it('narrows guide books to the files that differ', () => {
    const next = applyPreviewToSelection(
      current,
      [
        plugin('bookgui', 'changed', [
          { relativePath: 'BookGUI/books/guide_lore.yml', fileId: 'guide_lore.yml', kind: 'new' },
        ]),
      ],
      ['config'],
      ['guide_regions.yml', 'guide_lore.yml'],
      ['config', 'totals'],
      ['config', 'crate:HeartCrate']
    )

    expect(next.plugins.bookgui.generate).toBe(true)
    expect(next.guideBooks).toEqual({ 'guide_regions.yml': false, 'guide_lore.yml': true })
    expect(next.ceFiles).toEqual(current.ceFiles)
    expect(next.ecoreFiles).toEqual(current.ecoreFiles)
    expect(next.crazyCratesFiles).toEqual(current.crazyCratesFiles)
  })

  it('narrows ExplorationCore files to the files that differ', () => {
    const next = applyPreviewToSelection(
      current,
      [
        plugin('explorationcore', 'changed', [
          { relativePath: 'ExplorationCore/milestones.yml', fileId: 'milestones', kind: 'changed' },
        ]),
      ],
      ['config'],
      ['guide_regions.yml'],
      ['config', 'totals', 'milestones'],
      ['config', 'crate:HeartCrate']
    )

    expect(next.plugins.explorationcore.generate).toBe(true)
    expect(next.ecoreFiles).toEqual({ config: false, totals: false, milestones: true })
    expect(next.ceFiles).toEqual(current.ceFiles)
    expect(next.guideBooks).toEqual(current.guideBooks)
    expect(next.crazyCratesFiles).toEqual(current.crazyCratesFiles)
  })

  it('narrows CrazyCrates files to the files that differ', () => {
    const next = applyPreviewToSelection(
      current,
      [
        plugin('crazycrates', 'changed', [
          { relativePath: 'CrazyCrates/crates/HeartCrate.yml', fileId: 'crate:HeartCrate', kind: 'changed' },
        ]),
      ],
      ['config'],
      ['guide_regions.yml'],
      ['config'],
      ['config', 'crate:HeartCrate']
    )

    expect(next.plugins.crazycrates).toEqual({ generate: true })
    expect(next.crazyCratesFiles).toEqual({ config: false, 'crate:HeartCrate': true })
    expect(next.ecoreFiles).toEqual(current.ecoreFiles)
  })
})
