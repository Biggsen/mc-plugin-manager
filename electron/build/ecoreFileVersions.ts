import { ECORE_FILE_IDS, ecoreInheritsSharedSerial, type EcoreFileId } from '../shared/ecoreFileCatalog'
import { prependGeneratorVersionHeader } from '../utils/generatorVersionHeader'
import type { ServerProfile } from '../types'
import { writeTextDual } from './dualWrite'
import { nextSplitVersion } from './splitVersion'

const path = require('path')

export { ECORE_FILE_IDS, type EcoreFileId } from '../shared/ecoreFileCatalog'

const ECORE_OUTPUT: Record<EcoreFileId, { flatSuffix: string; propagatedRelativePath: string }> = {
  config: {
    flatSuffix: 'explorationcore-config.yml',
    propagatedRelativePath: path.join('ExplorationCore', 'config.yml'),
  },
  guides: {
    flatSuffix: 'explorationcore-guides.yml',
    propagatedRelativePath: path.join('ExplorationCore', 'guides.yml'),
  },
  totals: {
    flatSuffix: 'explorationcore-totals.yml',
    propagatedRelativePath: path.join('ExplorationCore', 'totals.yml'),
  },
  'location-index': {
    flatSuffix: 'explorationcore-location-index.yml',
    propagatedRelativePath: path.join('ExplorationCore', 'location', 'index.yml'),
  },
  'structure-counters': {
    flatSuffix: 'explorationcore-structure-counters.yml',
    propagatedRelativePath: path.join('ExplorationCore', 'structure-counters.yml'),
  },
  milestones: {
    flatSuffix: 'explorationcore-milestones.yml',
    propagatedRelativePath: path.join('ExplorationCore', 'milestones.yml'),
  },
  'detection-sites': {
    flatSuffix: 'explorationcore-detection-sites.yml',
    propagatedRelativePath: path.join('ExplorationCore', 'detection-sites.yml'),
  },
  'activation-sites': {
    flatSuffix: 'explorationcore-activation-sites.yml',
    propagatedRelativePath: path.join('ExplorationCore', 'activation-sites.yml'),
  },
}

export function ecoreFlatName(serverNameSanitized: string, id: EcoreFileId): string {
  return `${serverNameSanitized}-${ECORE_OUTPUT[id].flatSuffix}`
}

export function ecorePropagatedRelativePath(id: EcoreFileId): string {
  return ECORE_OUTPUT[id].propagatedRelativePath
}

/**
 * Which ExplorationCore files to write.
 * `requested` omitted means every file. Unknown ids are ignored.
 */
export function ecoreFilesToWrite(requested: string[] | undefined): EcoreFileId[] {
  if (!requested) return [...ECORE_FILE_IDS]
  const wanted = new Set(requested)
  return ECORE_FILE_IDS.filter((id) => wanted.has(id))
}

/**
 * Next serial for each selected file. Does not bump `generatorVersions.explorationcore`.
 * Test builds and regenerations leave `ecoreFileVersions` untouched.
 */
export function planEcoreFileEmit(
  profile: ServerProfile,
  requested: string[] | undefined,
  reuseStoredVersion: boolean
): { error: string } | { versions: Record<string, number> } {
  const selected = ecoreFilesToWrite(requested)
  if (selected.length === 0) {
    return { error: 'ExplorationCore requires at least one file' }
  }
  const shared = profile.generatorVersions?.explorationcore
  const versions: Record<string, number> = {}
  for (const id of selected) {
    const inherited = ecoreInheritsSharedSerial(id) ? shared : undefined
    versions[id] = nextSplitVersion(profile.ecoreFileVersions?.[id], inherited, reuseStoredVersion)
  }
  if (!reuseStoredVersion) {
    profile.ecoreFileVersions = { ...(profile.ecoreFileVersions ?? {}), ...versions }
  }
  return { versions }
}

export function writePlannedEcoreFiles(args: {
  versions: Record<string, number>
  bodies: Partial<Record<EcoreFileId, string>>
  serverNameSanitized: string
  buildDir: string
  outDir: string
  propagate: boolean
  profileId: string
  buildId: string
  generatedAt: string
  buildNote?: string
  testEmit?: boolean
}): void {
  const headerBase = {
    plugin: 'explorationcore' as const,
    profileId: args.profileId,
    buildId: args.buildId,
    generatedAt: args.generatedAt,
    buildNote: args.buildNote,
    testEmit: args.testEmit,
  }
  for (const id of ECORE_FILE_IDS) {
    const nextVersion = args.versions[id]
    if (nextVersion == null) continue
    const body = args.bodies[id]
    if (typeof body !== 'string') {
      throw new Error(`ExplorationCore file missing: ${id}`)
    }
    writeTextDual({
      content: prependGeneratorVersionHeader(body, { ...headerBase, nextVersion }),
      flatName: ecoreFlatName(args.serverNameSanitized, id),
      buildDir: args.buildDir,
      outDir: args.outDir,
      propagate: args.propagate,
      propagatedRelativePath: ecorePropagatedRelativePath(id),
    })
  }
}
