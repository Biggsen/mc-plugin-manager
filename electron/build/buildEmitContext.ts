import type { GeneratorVersionKey, ServerProfile, BuildTarget } from '../types'
import type { BuildPluginContext } from './buildPluginConfig'
import type { BuildHandlerInputs } from './buildHandlerInputs'
import { createBuildSession, type BuildSession } from './buildSession'

export interface BuildEmitContext {
  serverId: string
  buildId: string
  profile: ServerProfile
  inputs: BuildHandlerInputs
  serverNameSanitized: string
  configServerName: string
  buildTarget: BuildTarget
  testBuild: boolean
  /** Reprint stored serials. False when `testBuild` is set, even if the input asked for both. */
  regenerate: boolean
  /** Test builds and regenerations both skip the bump and the save. */
  reuseStoredVersion: boolean
  headerStampNote: string | undefined
  propagate: boolean
  timestamp: string
  buildSession: BuildSession
  versionForEmit(key: GeneratorVersionKey): number
  persistGeneratorVersion(key: GeneratorVersionKey, emittedVersion: number): void
  buildContextBase: BuildPluginContext
}

export function createBuildEmitContext(args: {
  serverId: string
  buildId: string
  profile: ServerProfile
  inputs: BuildHandlerInputs
  serverNameSanitized: string
  configServerName: string
  buildTarget: BuildTarget
  testBuild: boolean
  regenerate?: boolean
  headerStampNote: string | undefined
  propagate: boolean
  timestamp: string
}): BuildEmitContext {
  const {
    serverId,
    buildId,
    profile,
    inputs,
    serverNameSanitized,
    configServerName,
    buildTarget,
    testBuild,
    headerStampNote,
    propagate,
    timestamp,
  } = args
  const regenerate = Boolean(args.regenerate) && !testBuild
  const reuseStoredVersion = testBuild || regenerate

  function versionForEmit(key: GeneratorVersionKey): number {
    const cur = profile.generatorVersions?.[key] ?? 0
    if (reuseStoredVersion) return Math.max(1, cur)
    return cur + 1
  }

  function persistGeneratorVersion(key: GeneratorVersionKey, emittedVersion: number): void {
    if (reuseStoredVersion) return
    profile.generatorVersions = { ...(profile.generatorVersions ?? {}), [key]: emittedVersion }
  }

  const buildContextBase: BuildPluginContext = {
    serverId,
    buildId,
    serverNameSanitized,
    propagate,
    profileId: serverId,
    generatedAt: timestamp,
    buildNote: headerStampNote,
    testEmit: testBuild,
    reuseStoredVersion,
  }

  const buildSession = createBuildSession()

  return {
    serverId,
    buildId,
    profile,
    inputs,
    serverNameSanitized,
    configServerName,
    buildTarget,
    testBuild,
    regenerate,
    reuseStoredVersion,
    headerStampNote,
    propagate,
    timestamp,
    buildSession,
    versionForEmit,
    persistGeneratorVersion,
    buildContextBase,
  }
}
