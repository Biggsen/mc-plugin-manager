const fs = require('fs')
const { stripGeneratorVersionCommentLines } = require('../../utils/generatorVersionHeader')
const {
  sanitizeWorldGuardWorldFolder,
  getWorldGuardRegionsPropagatedRelativePath,
} = require('../../utils/worldGuardRegionsPaths')
import type { BuildEmitContext } from '../buildEmitContext'
import { flatArtifactName, runVersionedEmit, writeVersionedText } from '../emitPipeline'
import { worldGuardSourceValidationError, type WorldGuardVariant } from './worldGuardValidation'
import type { EmitterResult } from './types'

function variantConfig(variant: WorldGuardVariant): {
  versionKey: 'worldguardregions' | 'worldguardregionsnether'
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

  return runVersionedEmit(ctx, cfg.versionKey, cfg.failureMessage, (session) => {
    const rawBody = fs.readFileSync(srcPath, 'utf-8')
    const body = stripGeneratorVersionCommentLines(rawBody)
    const worldFolder = sanitizeWorldGuardWorldFolder(cfg.worldFolder(ctx))
    writeVersionedText(ctx, session, {
      body,
      flatName: flatArtifactName(ctx, `${cfg.flatSuffix}.yml`),
      propagatedRelativePath: getWorldGuardRegionsPropagatedRelativePath(worldFolder),
    })
    cfg.setProfilePaths(ctx, srcPath, worldFolder)
    return { configSource: { path: srcPath, isDefault: false } }
  })
}

export function emitWorldGuardRegions(ctx: BuildEmitContext): EmitterResult {
  return emitWorldGuardRegionsVariant(ctx, 'overworld')
}

export function emitWorldGuardRegionsNether(ctx: BuildEmitContext): EmitterResult {
  return emitWorldGuardRegionsVariant(ctx, 'nether')
}
