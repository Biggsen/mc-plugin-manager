import { describe, it, expect, vi, beforeEach } from 'vitest'

const loadBundledItemIndex = vi.fn()
const loadDropTableLibrary = vi.fn()
const loadMilestoneRewardsLibrary = vi.fn()

vi.mock('../itemIndex', () => ({
  loadBundledItemIndex: () => loadBundledItemIndex(),
}))

vi.mock('../dropTableLibrary', () => ({
  loadDropTableLibrary: () => loadDropTableLibrary(),
}))

vi.mock('../milestoneRewardsLibrary', () => ({
  loadMilestoneRewardsLibrary: () => loadMilestoneRewardsLibrary(),
}))

import { createBuildSession } from './buildSession'

describe('createBuildSession', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    loadBundledItemIndex.mockReturnValue({
      items: [{ id: 'diamond', rawKey: 'DIAMOND', name: 'Diamond' }],
      warnings: ['index-warn'],
      sourcePath: '/data/all.json',
    })
    loadDropTableLibrary.mockReturnValue([{ id: 't1', name: 'Table', selectedItems: [] }])
    loadMilestoneRewardsLibrary.mockReturnValue([{ id: 'p1', name: 'Preset', categories: {} }])
  })

  it('loads bundled data and libraries once', () => {
    const session = createBuildSession()
    expect(loadBundledItemIndex).toHaveBeenCalledTimes(1)
    expect(loadDropTableLibrary).toHaveBeenCalledTimes(1)
    expect(loadMilestoneRewardsLibrary).toHaveBeenCalledTimes(1)
    expect(session.itemIndex).toHaveLength(1)
    expect(session.itemIndexWarnings).toEqual(['index-warn'])
    expect(session.dropTableLibrary).toHaveLength(1)
    expect(session.milestoneLibrary).toHaveLength(1)
  })
})
