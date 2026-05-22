import { ensureBuildDirectory } from '../storage'
import {
  prependGeneratorVersionHeader,
  type GeneratorVersionHeaderOptions,
} from '../utils/generatorVersionHeader'
import type { GeneratorVersionKey } from '../types'
import type { BuildEmitContext } from './buildEmitContext'
import type { EmitterResult, EmitterSuccess } from './emitters/types'
import { writeTextDual, copyFileDual, type CopyDualWriteArgs, type TextDualWriteArgs } from './dualWrite'

export interface VersionedEmitSession {
  plugin: GeneratorVersionKey
  nextVersion: number
  headerArgs: GeneratorVersionHeaderOptions
  buildDir: string
}

export function flatArtifactName(ctx: BuildEmitContext, suffix: string): string {
  return `${ctx.serverNameSanitized}-${suffix}`
}

export function beginVersionedEmit(ctx: BuildEmitContext, plugin: GeneratorVersionKey): VersionedEmitSession {
  const nextVersion = ctx.versionForEmit(plugin)
  return {
    plugin,
    nextVersion,
    headerArgs: {
      plugin,
      profileId: ctx.serverId,
      buildId: ctx.buildId,
      nextVersion,
      generatedAt: ctx.timestamp,
      buildNote: ctx.headerStampNote,
      testEmit: ctx.testBuild,
    },
    buildDir: ensureBuildDirectory(ctx.serverId, ctx.buildId),
  }
}

export function prependHeader(session: VersionedEmitSession, body: string): string {
  return prependGeneratorVersionHeader(body, session.headerArgs)
}

export function writeVersionedText(
  ctx: BuildEmitContext,
  session: VersionedEmitSession,
  args: Pick<TextDualWriteArgs, 'flatName' | 'propagatedRelativePath'> & { body: string }
): void {
  writeTextDual({
    content: prependHeader(session, args.body),
    flatName: args.flatName,
    buildDir: session.buildDir,
    outDir: ctx.inputs.outDir,
    propagate: ctx.propagate,
    propagatedRelativePath: args.propagatedRelativePath,
  })
}

export function writeVersionedTexts(
  ctx: BuildEmitContext,
  session: VersionedEmitSession,
  outputs: Array<Pick<TextDualWriteArgs, 'flatName' | 'propagatedRelativePath'> & { body: string }>
): void {
  for (const output of outputs) {
    writeVersionedText(ctx, session, output)
  }
}

export function copyVersionedArtifact(
  ctx: BuildEmitContext,
  session: VersionedEmitSession,
  args: Pick<CopyDualWriteArgs, 'srcPath' | 'flatName' | 'propagatedRelativePath'>
): void {
  copyFileDual({
    ...args,
    buildDir: session.buildDir,
    outDir: ctx.inputs.outDir,
    propagate: ctx.propagate,
  })
}

export function completeVersionedEmit(
  ctx: BuildEmitContext,
  session: VersionedEmitSession,
  success: Omit<EmitterSuccess, 'success'>
): EmitterResult {
  ctx.persistGeneratorVersion(session.plugin, session.nextVersion)
  return { success: true, ...success }
}

/**
 * Shared validate → version header → dual-write → persist pipeline for copy/bundle plugins.
 * `fn` may return `{ success: false, error }` to abort without bumping the version.
 */
export function runVersionedEmit(
  ctx: BuildEmitContext,
  plugin: GeneratorVersionKey,
  failMessage: string,
  fn: (session: VersionedEmitSession) => EmitterResult | Omit<EmitterSuccess, 'success'>
): EmitterResult {
  try {
    const session = beginVersionedEmit(ctx, plugin)
    const result = fn(session)
    if ('success' in result && result.success === false) {
      return result
    }
    return completeVersionedEmit(ctx, session, result as Omit<EmitterSuccess, 'success'>)
  } catch (error: unknown) {
    const err = error as Error
    return { success: false, error: err.message || failMessage }
  }
}
