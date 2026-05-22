import type {
  DropTableLibraryEntry,
  ItemIndexEntry,
  MilestoneRewardsLibraryEntry,
} from '../types'
import { loadBundledItemIndex } from '../itemIndex'
import { loadDropTableLibrary } from '../dropTableLibrary'
import { loadMilestoneRewardsLibrary } from '../milestoneRewardsLibrary'

/** Bundled data and user libraries loaded once per `build-configs` run. */
export interface BuildSession {
  itemIndex: ItemIndexEntry[]
  itemIndexWarnings: string[]
  dropTableLibrary: DropTableLibraryEntry[]
  milestoneLibrary: MilestoneRewardsLibraryEntry[]
}

export function createBuildSession(): BuildSession {
  const { items, warnings } = loadBundledItemIndex()
  return {
    itemIndex: items,
    itemIndexWarnings: warnings,
    dropTableLibrary: loadDropTableLibrary(),
    milestoneLibrary: loadMilestoneRewardsLibrary(),
  }
}
