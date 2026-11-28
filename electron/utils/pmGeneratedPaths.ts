/**
 * Relative paths (from plugins / output root) for every file Plugin Manager can emit
 * when "propagate to plugin folders" is enabled — used for folder-to-folder compare.
 */
const path = require('path')
import type { PluginType } from '../types'
import { PLUGIN_TYPES } from '../types'
import { PLUGIN_OUTPUT_RELATIVE, getCEEventFragmentPropagatedRelativePath } from './configPathResolver'
import { CE_EVENT_FRAGMENT_BASENAMES } from '../ceGenerator'
import { listPlaceholderApiBundledRelativePaths } from './placeholderApiBundledDir'
import { loadCrateLibrary } from '../crateLibrary'
import { CRAZY_CRATES_BUNDLED_CRATE_STEMS } from './crazyCratesBundledConfig'

export interface PmGeneratedEntry {
  id: string
  label: string
  relativePath: string
}

const PLUGIN_LABELS: Record<PluginType, string> = {
  aa: 'AdvancedAchievements',
  ce: 'ConditionalEvents',
  tab: 'TAB',
  lm: 'LevelledMobs',
  lmcd: 'LevelledMobs CustomDrops',
  mc: 'MyCommand',
  cw: 'CommandWhitelist',
}

/**
 * Ordered list of PM-generated files to compare between two plugin trees.
 */
export function getPmGeneratedEntries(): {
  entries: PmGeneratedEntry[]
  placeholderApiWarning?: string
} {
  const entries: PmGeneratedEntry[] = []

  for (const id of PLUGIN_TYPES) {
    entries.push({
      id,
      label: PLUGIN_LABELS[id],
      relativePath: PLUGIN_OUTPUT_RELATIVE[id],
    })
    if (id === 'ce') {
      for (const basename of CE_EVENT_FRAGMENT_BASENAMES) {
        entries.push({
          id: `ce-events-${basename}`,
          label: `ConditionalEvents (events/${basename}.yml)`,
          relativePath: getCEEventFragmentPropagatedRelativePath(basename),
        })
      }
    }
  }

  entries.push(
    {
      id: 'discordsrv-config',
      label: 'DiscordSRV (config.yml)',
      relativePath: 'DiscordSRV/config.yml',
    },
    {
      id: 'discordsrv-messages',
      label: 'DiscordSRV (messages.yml)',
      relativePath: 'DiscordSRV/messages.yml',
    },
    {
      id: 'griefprevention',
      label: 'GriefPreventionData (config.yml)',
      relativePath: 'GriefPreventionData/config.yml',
    },
    {
      id: 'crazycrates-config',
      label: 'CrazyCrates (config.yml)',
      relativePath: path.join('CrazyCrates', 'config.yml'),
    },
    ...(() => {
      const crateStems = new Set<string>()
      for (const stem of CRAZY_CRATES_BUNDLED_CRATE_STEMS) {
        crateStems.add(stem)
      }
      try {
        for (const e of loadCrateLibrary()) {
          const s = e.outputStem.trim()
          if (s.length > 0) crateStems.add(s)
        }
      } catch {
        /* Electron app unavailable (e.g. vitest) — bundled stems only */
      }
      return [...crateStems].sort((a, b) => a.localeCompare(b)).map((stem) => ({
        id: `crazycrates-crate-${stem}`,
        label: `CrazyCrates (crates/${stem}.yml)`,
        relativePath: path.join('CrazyCrates', 'crates', `${stem}.yml`),
      }))
    })(),
    {
      id: 'luckperms-exploration-gz',
      label: 'LuckPerms (perms-exploration.json.gz)',
      relativePath: path.join('LuckPerms', 'perms-exploration.json.gz'),
    },
    {
      id: 'essentials-config',
      label: 'EssentialsX (config.yml)',
      relativePath: path.join('essentials', 'config.yml'),
    },
    {
      id: 'essentials-rules',
      label: 'EssentialsX (rules.txt)',
      relativePath: path.join('essentials', 'rules.txt'),
    },
    {
      id: 'votingplugin-config',
      label: 'VotingPlugin (Config.yml)',
      relativePath: path.join('VotingPlugin', 'Config.yml'),
    },
    {
      id: 'votingplugin-votesites',
      label: 'VotingPlugin (VoteSites.yml)',
      relativePath: path.join('VotingPlugin', 'VoteSites.yml'),
    },
    {
      id: 'explorationcore-config',
      label: 'ExplorationCore (config.yml)',
      relativePath: path.join('ExplorationCore', 'config.yml'),
    },
    {
      id: 'explorationcore-guides',
      label: 'ExplorationCore (guides.yml)',
      relativePath: path.join('ExplorationCore', 'guides.yml'),
    },
    {
      id: 'explorationcore-totals',
      label: 'ExplorationCore (totals.yml)',
      relativePath: path.join('ExplorationCore', 'totals.yml'),
    },
    {
      id: 'explorationcore-location-index',
      label: 'ExplorationCore (location/index.yml)',
      relativePath: path.join('ExplorationCore', 'location', 'index.yml'),
    },
    {
      id: 'explorationcore-structure-counters',
      label: 'ExplorationCore (structure-counters.yml)',
      relativePath: path.join('ExplorationCore', 'structure-counters.yml'),
    },
    {
      id: 'explorationcore-milestones',
      label: 'ExplorationCore (milestones.yml)',
      relativePath: path.join('ExplorationCore', 'milestones.yml'),
    },
    {
      id: 'explorationcore-detection-sites',
      label: 'ExplorationCore (detection-sites.yml)',
      relativePath: path.join('ExplorationCore', 'detection-sites.yml'),
    },
    {
      id: 'explorationcore-activation-sites',
      label: 'ExplorationCore (activation-sites.yml)',
      relativePath: path.join('ExplorationCore', 'activation-sites.yml'),
    }
  )

  let placeholderApiWarning: string | undefined
  try {
    const rels = listPlaceholderApiBundledRelativePaths()
    for (const rel of rels) {
      const displayRel = rel.replace(/\\/g, '/')
      const safeId = displayRel.replace(/\//g, '-')
      entries.push({
        id: `placeholderapi:${safeId}`,
        label: `PlaceholderAPI (${displayRel})`,
        relativePath: path.join('PlaceholderAPI', rel),
      })
    }
  } catch {
    placeholderApiWarning =
      'PlaceholderAPI bundled templates could not be listed (assets missing). PlaceholderAPI files are skipped from this compare.'
  }

  return { entries, placeholderApiWarning }
}
