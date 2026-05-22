const fs = require('fs')
const path = require('path')
const { ensureBuildDirectory } = require('../../storage')
const { prependGeneratorVersionHeader } = require('../../utils/generatorVersionHeader')
const {
  getPlaceholderApiBundledRoot,
  listPlaceholderApiBundledRelativePaths,
} = require('../../utils/placeholderApiBundledDir')
import type { BuildEmitContext } from '../buildEmitContext'
import { copyFileDual, writeTextDual } from '../dualWrite'
import type { EmitterResult } from './types'

export function emitPlaceholderApiBundle(ctx: BuildEmitContext): EmitterResult {
  try {
    const nextGeneratorVersion = ctx.versionForEmit('placeholderapi')
    const placeholderHeaderArgs = {
      plugin: 'placeholderapi' as const,
      profileId: ctx.serverId,
      buildId: ctx.buildId,
      nextVersion: nextGeneratorVersion,
      generatedAt: ctx.timestamp,
      buildNote: ctx.headerStampNote,
      testEmit: ctx.testBuild,
    }
    const bundledRoot = getPlaceholderApiBundledRoot()
    const relativePaths = listPlaceholderApiBundledRelativePaths()
    const buildDir = ensureBuildDirectory(ctx.serverId, ctx.buildId)
    for (const rel of relativePaths) {
      const srcPath = path.join(bundledRoot, rel)
      const flatName = `${ctx.serverNameSanitized}-placeholderapi-${rel.replace(/[/\\]/g, '-')}`
      const ext = path.extname(rel).toLowerCase()
      const propagatedRelativePath = path.join('PlaceholderAPI', rel)
      if (ext === '.yml' || ext === '.yaml') {
        const rawBody = fs.readFileSync(srcPath, 'utf-8')
        const content = prependGeneratorVersionHeader(rawBody, placeholderHeaderArgs)
        writeTextDual({
          content,
          flatName,
          buildDir,
          outDir: ctx.inputs.outDir,
          propagate: ctx.propagate,
          propagatedRelativePath,
        })
      } else {
        copyFileDual({
          srcPath,
          flatName,
          buildDir,
          outDir: ctx.inputs.outDir,
          propagate: ctx.propagate,
          propagatedRelativePath,
        })
      }
    }
    ctx.persistGeneratorVersion('placeholderapi', nextGeneratorVersion)
    return {
      success: true,
      configSource: { path: 'Bundled PlaceholderAPI templates', isDefault: true },
    }
  } catch (error: unknown) {
    const err = error as Error
    return { success: false, error: err.message || 'PlaceholderAPI bundle copy failed' }
  }
}
