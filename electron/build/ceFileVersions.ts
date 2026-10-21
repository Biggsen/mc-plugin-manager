import { CE_EVENT_FRAGMENT_BASENAMES } from '../ceGenerator'
import { CE_CONFIG_FILE_ID, CE_FILE_IDS } from '../shared/ceFileCatalog'
import {
  CONFIG_FILENAMES,
  PLUGIN_OUTPUT_RELATIVE,
  getCEEventFragmentFlatName,
  getCEEventFragmentPropagatedRelativePath,
} from '../utils/configPathResolver'
import { prependGeneratorVersionHeader } from '../utils/generatorVersionHeader'
import { writeTextDual } from './dualWrite'
import type { ServerProfile } from '../types'
import { nextSplitVersion } from './splitVersion'

export { CE_CONFIG_FILE_ID, CE_FILE_IDS } from '../shared/ceFileCatalog'

/**
 * Which CE files to write.
 * `requested` omitted means every file. Unknown ids are ignored.
 */
export function ceFilesToWrite(requested: string[] | undefined): string[] {
  if (!requested) return [...CE_FILE_IDS]
  const wanted = new Set(requested)
  return CE_FILE_IDS.filter((id) => wanted.has(id))
}

/**
 * Next serial for each selected file. Does not bump `generatorVersions.ce`.
 * Test builds and regenerations leave `ceFileVersions` untouched.
 */
export function planCeFileEmit(
  profile: ServerProfile,
  requested: string[] | undefined,
  reuseStoredVersion: boolean
): { error: string } | { versions: Record<string, number> } {
  const selected = ceFilesToWrite(requested)
  if (selected.length === 0) {
    return { error: 'ConditionalEvents requires at least one file' }
  }
  const shared = profile.generatorVersions?.ce
  const versions: Record<string, number> = {}
  for (const id of selected) {
    versions[id] = nextSplitVersion(profile.ceFileVersions?.[id], shared, reuseStoredVersion)
  }
  if (!reuseStoredVersion) {
    profile.ceFileVersions = { ...(profile.ceFileVersions ?? {}), ...versions }
  }
  return { versions }
}

export function writePlannedCeFiles(args: {
  versions: Record<string, number>
  mainYaml: string
  fragments: Record<string, string>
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
    plugin: 'ce' as const,
    profileId: args.profileId,
    buildId: args.buildId,
    generatedAt: args.generatedAt,
    buildNote: args.buildNote,
    testEmit: args.testEmit,
  }
  const write = (id: string, body: string, flatName: string, propagatedRelativePath: string) => {
    const nextVersion = args.versions[id]
    if (nextVersion == null) return
    writeTextDual({
      content: prependGeneratorVersionHeader(body, { ...headerBase, nextVersion }),
      flatName,
      buildDir: args.buildDir,
      outDir: args.outDir,
      propagate: args.propagate,
      propagatedRelativePath,
    })
  }

  write(
    CE_CONFIG_FILE_ID,
    args.mainYaml,
    `${args.serverNameSanitized}-${CONFIG_FILENAMES.ce}`,
    PLUGIN_OUTPUT_RELATIVE.ce
  )
  for (const basename of CE_EVENT_FRAGMENT_BASENAMES) {
    if (args.versions[basename] == null) continue
    const body = args.fragments[basename]
    if (typeof body !== 'string') {
      throw new Error(`ConditionalEvents fragment missing: ${basename}`)
    }
    write(
      basename,
      body,
      getCEEventFragmentFlatName(args.serverNameSanitized, basename),
      getCEEventFragmentPropagatedRelativePath(basename)
    )
  }
}
