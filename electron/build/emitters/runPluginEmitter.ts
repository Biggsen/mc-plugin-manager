import { runPluginBuild } from '../buildPluginConfig'
import type { BuildEmitContext } from '../buildEmitContext'
import { mcTebexSubdomainError } from './mcValidation'
import type { EmitterResult } from './types'
import type { PluginType } from '../../types'

export function emitRunPluginBuild(type: PluginType, ctx: BuildEmitContext): EmitterResult {
  const nextGeneratorVersion = type === 'ce' ? undefined : ctx.versionForEmit(type)
  const result = runPluginBuild(
    type,
    ctx.profile,
    ctx.inputs,
    {
      ...ctx.buildContextBase,
      nextGeneratorVersion,
    },
    ctx.buildSession
  )
  if (!result.success) {
    return { success: false, error: result.error }
  }
  if (type !== 'ce' && nextGeneratorVersion !== undefined) {
    ctx.persistGeneratorVersion(type, nextGeneratorVersion)
  }
  return {
    success: true,
    configSource: result.configSource,
    warnings: result.warnings,
    ...(result.ceFileVersions ? { ceFileVersions: result.ceFileVersions } : {}),
  }
}

export function emitMcBuild(ctx: BuildEmitContext): EmitterResult {
  const subdomainError = mcTebexSubdomainError(ctx.inputs)
  if (subdomainError) {
    return { success: false, error: subdomainError }
  }
  const subdomain = String(ctx.inputs.mcTebexSubdomain ?? '').trim()
  ctx.profile.build.mcTebexSubdomain = subdomain
  return emitRunPluginBuild('mc', ctx)
}
