const yaml = require('yaml')

import type { RegionRecord } from './types'
import { YAML_STRINGIFY_OPTIONS } from './utils/yamlOptions'

/** Vanilla item written on every heart, nerve, and soul row. Operators can change a copied file. */
export const ACTIVATION_ITEM = 'AMETHYST_SHARD'

export interface ActivationSite {
  id: string
  type: 'heart' | 'nerve' | 'soul'
  world: 'overworld' | 'nether'
  item: typeof ACTIVATION_ITEM
}

const ACTIVATION_SITES_HEADER = `# Vanilla item that activates a discovered Heart, Nerve, or Soul.
# Copied once. An existing file is left as it is.
# worlds maps a Bukkit world folder to an exploration world.
# This version acts on type heart, type nerve, and type soul.
# A Heart, Nerve, or Soul with no row can be inspected and cannot be activated.
`

/**
 * Overworld and nether hearts, nerves, and souls. End rows are left out.
 * A heart, nerve, or soul with no row can be inspected and cannot be activated.
 */
export function buildActivationSites(regions: RegionRecord[]): ActivationSite[] {
  const sites: ActivationSite[] = []

  for (const region of regions) {
    if (region.kind !== 'heart' && region.kind !== 'nerve' && region.kind !== 'soul') continue
    if (region.world !== 'overworld' && region.world !== 'nether') continue

    sites.push({
      id: region.id,
      type: region.kind,
      world: region.world,
      item: ACTIVATION_ITEM,
    })
  }

  sites.sort((a, b) => a.id.localeCompare(b.id) || a.world.localeCompare(b.world))
  return sites
}

export function renderActivationSitesYaml(sites: ActivationSite[]): string {
  const body = yaml.stringify(
    {
      worlds: {
        world: 'overworld',
        world_nether: 'nether',
      },
      sites,
    },
    YAML_STRINGIFY_OPTIONS
  )
  const separated = body.replace(/\n(?=sites:)/, '\n\n')
  const text = `${ACTIVATION_SITES_HEADER}\n${separated}`
  return text.endsWith('\n') ? text : `${text}\n`
}
