const fs = require('fs')
const {
  prependGeneratorVersionHeader,
  stripGeneratorVersionCommentLines,
} = require('../../utils/generatorVersionHeader')
const {
  sanitizeWorldGuardWorldFolder,
  getWorldGuardRegionsPropagatedRelativePath,
} = require('../../utils/worldGuardRegionsPaths')
import type { BuildEmitContext } from '../buildEmitContext'
import { writeTextDual } from '../dualWrite'
import { worldGuardSourceValidationError, type WorldGuardVariant } from './worldGuardValidation'
import type { EmitterResult } from './types'

function variantConfig(variant: WorldGuardVariant): {
  versionKey: 'worldguardregions' | 'worldguardregionsnether'
  plugin: 'worldguardregions' | 'worldguardregionsnether'
  flatSuffix: string
  sourcePath: (ctx: BuildEmitContext) => string
  worldFolder: (ctx: BuildEmitContext) => string | undefined
  missingSourceError: string
  failureMessage: string
  setProfilePaths: (ctx: BuildEmitContext, srcPath: string, worldFolder: string) => void
} {
  if (variant === 'overworld') {
    return {
      versionKey: 'worldguardregions',
      plugin: 'worldguardregions',
      flatSuffix: 'worldguard-regions',
      sourcePath: (ctx) => (ctx.inputs.worldGuardRegionsPath ?? '').trim(),
      worldFolder: (ctx) => ctx.inputs.worldGuardRegionsWorldFolder,
      missingSourceError:
        'WorldGuard overworld regions.yml requires a source file (browse to your Region Forge export)',
      failureMessage: 'WorldGuard overworld regions.yml copy failed',
      setProfilePaths: (ctx, srcPath, worldFolder) => {
        ctx.profile.build.worldGuardRegionsSourcePath = srcPath
        ctx.profile.build.worldGuardRegionsWorldFolder = worldFolder
      },
    }
  }
  return {
    versionKey: 'worldguardregionsnether',
    plugin: 'worldguardregionsnether',
    flatSuffix: 'worldguard-regions-nether',
    sourcePath: (ctx) => (ctx.inputs.worldGuardRegionsNetherPath ?? '').trim(),
    worldFolder: (ctx) => ctx.inputs.worldGuardRegionsNetherWorldFolder,
    missingSourceError:
      'WorldGuard nether regions.yml requires a source file (browse to your Region Forge nether export)',
    failureMessage: 'WorldGuard nether regions.yml copy failed',
    setProfilePaths: (ctx, srcPath, worldFolder) => {
      ctx.profile.build.worldGuardRegionsNetherSourcePath = srcPath
      ctx.profile.build.worldGuardRegionsNetherWorldFolder = worldFolder
    },
  }
}

function emitWorldGuardRegionsVariant(
  ctx: BuildEmitContext,
  variant: WorldGuardVariant
): EmitterResult {
  const cfg = variantConfig(variant)
  const srcPath = cfg.sourcePath(ctx)
  const validationError = worldGuardSourceValidationError(srcPath, variant)
  if (validationError) {
    return { success: false, error: validationError }
  }

  try {
    const { ensureBuildDirectory } = require('../../storage')
    const nextGeneratorVersion = ctx.versionForEmit(cfg.versionKey)
    const rawBody = fs.readFileSync(srcPath, 'utf-8')
    const body = stripGeneratorVersionCommentLines(rawBody)
    const content = prependGeneratorVersionHeader(body, {
      plugin: cfg.plugin,
      profileId: ctx.serverId,
      buildId: ctx.buildId,
      nextVersion: nextGeneratorVersion,
      generatedAt: ctx.timestamp,
      buildNote: ctx.headerStampNote,
      testEmit: ctx.testBuild,
    })
    const flatName = `${ctx.serverNameSanitized}-${cfg.flatSuffix}.yml`
    const buildDir = ensureBuildDirectory(ctx.serverId, ctx.buildId)
    const worldFolder = sanitizeWorldGuardWorldFolder(cfg.worldFolder(ctx))
    writeTextDual({
      content,
      flatName,
      buildDir,
      outDir: ctx.inputs.outDir,
      propagate: ctx.propagate,
      propagatedRelativePath: getWorldGuardRegionsPropagatedRelativePath(worldFolder),
    })
    ctx.persistGeneratorVersion(cfg.versionKey, nextGeneratorVersion)
    cfg.setProfilePaths(ctx, srcPath, worldFolder)
    return { success: true, configSource: { path: srcPath, isDefault: false } }
  } catch (error: unknown) {
    const err = error as Error
    return { success: false, error: err.message || cfg.failureMessage }
  }
}

export function emitWorldGuardRegions(ctx: BuildEmitContext): EmitterResult {
  return emitWorldGuardRegionsVariant(ctx, 'overworld')
}

export function emitWorldGuardRegionsNether(ctx: BuildEmitContext): EmitterResult {
  return emitWorldGuardRegionsVariant(ctx, 'nether')
}
