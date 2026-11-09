import { prependGeneratorVersionHeader } from '../utils/generatorVersionHeader'
import {
  CRAZYCRATES_CONFIG_FILE_ID,
  crazyCratesOutputStemFromFileId,
} from '../shared/crazyCratesFileCatalog'
import type { ServerProfile } from '../types'
import { writeTextDual } from './dualWrite'
import { nextSplitVersion } from './splitVersion'

const path = require('path')

export { CRAZYCRATES_CONFIG_FILE_ID } from '../shared/crazyCratesFileCatalog'

/**
 * Which CrazyCrates files to write.
 * `requested` omitted means every available file. Unknown ids are ignored.
 */
export function crazyCratesFilesToWrite(
  requested: string[] | undefined,
  availableIds: readonly string[]
): string[] {
  if (!requested) return [...availableIds]
  const wanted = new Set(requested)
  return availableIds.filter((id) => wanted.has(id))
}

/**
 * Next serial for each selected file. Does not bump `generatorVersions.crazycrates`.
 * Test builds and regenerations leave `crazyCratesFileVersions` untouched.
 */
export function planCrazyCratesFileEmit(
  profile: ServerProfile,
  requested: string[] | undefined,
  availableIds: readonly string[],
  reuseStoredVersion: boolean
): { error: string } | { versions: Record<string, number> } {
  const selected = crazyCratesFilesToWrite(requested, availableIds)
  if (selected.length === 0) {
    return { error: 'CrazyCrates requires at least one file' }
  }
  const shared = profile.generatorVersions?.crazycrates
  const versions: Record<string, number> = {}
  for (const id of selected) {
    versions[id] = nextSplitVersion(profile.crazyCratesFileVersions?.[id], shared, reuseStoredVersion)
  }
  if (!reuseStoredVersion) {
    profile.crazyCratesFileVersions = { ...(profile.crazyCratesFileVersions ?? {}), ...versions }
  }
  return { versions }
}

export function crazyCratesFlatName(serverNameSanitized: string, id: string): string {
  if (id === CRAZYCRATES_CONFIG_FILE_ID) return `${serverNameSanitized}-crazycrates-config.yml`
  const stem = crazyCratesOutputStemFromFileId(id)
  if (!stem) throw new Error(`Unknown CrazyCrates file: ${id}`)
  return `${serverNameSanitized}-crazycrates-crate-${stem}.yml`
}

export function crazyCratesPropagatedRelativePath(id: string): string {
  if (id === CRAZYCRATES_CONFIG_FILE_ID) return path.join('CrazyCrates', 'config.yml')
  const stem = crazyCratesOutputStemFromFileId(id)
  if (!stem) throw new Error(`Unknown CrazyCrates file: ${id}`)
  return path.join('CrazyCrates', 'crates', `${stem}.yml`)
}

export function writePlannedCrazyCratesFiles(args: {
  versions: Record<string, number>
  bodies: Record<string, string>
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
    plugin: 'crazycrates' as const,
    profileId: args.profileId,
    buildId: args.buildId,
    generatedAt: args.generatedAt,
    buildNote: args.buildNote,
    testEmit: args.testEmit,
  }
  for (const [id, nextVersion] of Object.entries(args.versions)) {
    const body = args.bodies[id]
    if (typeof body !== 'string') {
      throw new Error(`CrazyCrates file missing: ${id}`)
    }
    writeTextDual({
      content: prependGeneratorVersionHeader(body, { ...headerBase, nextVersion }),
      flatName: crazyCratesFlatName(args.serverNameSanitized, id),
      buildDir: args.buildDir,
      outDir: args.outDir,
      propagate: args.propagate,
      propagatedRelativePath: crazyCratesPropagatedRelativePath(id),
    })
  }
}
