const yaml = require('yaml')

import type { RegionRecord } from './types'
import { YAML_STRINGIFY_OPTIONS } from './utils/yamlOptions'

export interface DetectionSite {
  id: string
  type: 'heart' | 'nerve' | 'soul'
  world: 'overworld'
  x: number
  y: number
  z: number
}

export interface DetectionSitesDocument {
  sites: DetectionSite[]
  warnings: string[]
}

function wholeBlock(value: number): boolean {
  return Number.isInteger(value)
}

/**
 * Overworld hearts, nerves, and souls that already have whole block coordinates.
 * A missing or fractional coordinate is skipped. Nether and End rows are left out.
 */
export function buildDetectionSites(regions: RegionRecord[]): DetectionSitesDocument {
  const sites: DetectionSite[] = []
  const warnings: string[] = []

  for (const region of regions) {
    if (region.kind !== 'heart' && region.kind !== 'nerve' && region.kind !== 'soul') continue
    if (region.world !== 'overworld') continue

    const coords = region.coords
    if (!coords || coords.y === undefined) {
      warnings.push(`Detection site ${region.id}: missing coordinates, skipping`)
      continue
    }
    if (!wholeBlock(coords.x) || !wholeBlock(coords.y) || !wholeBlock(coords.z)) {
      warnings.push(`Detection site ${region.id}: coordinates must be whole numbers, skipping`)
      continue
    }

    sites.push({
      id: region.id,
      type: region.kind,
      world: 'overworld',
      x: coords.x,
      y: coords.y,
      z: coords.z,
    })
  }

  sites.sort((a, b) => a.type.localeCompare(b.type) || a.id.localeCompare(b.id))
  return { sites, warnings }
}

export function renderDetectionSitesYaml(sites: DetectionSite[]): string {
  const text = yaml.stringify({ sites }, YAML_STRINGIFY_OPTIONS)
  return text.endsWith('\n') ? text : `${text}\n`
}
