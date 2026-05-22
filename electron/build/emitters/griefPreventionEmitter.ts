const fs = require('fs')
const path = require('path')
const { ensureBuildDirectory } = require('../../storage')
const { prependGeneratorVersionHeader } = require('../../utils/generatorVersionHeader')
const { getGriefPreventionBundledConfigPath } = require('../../utils/griefPreventionBundledConfig')
import type { BuildEmitContext } from '../buildEmitContext'
import { writeTextDual } from '../dualWrite'
import type { EmitterResult } from './types'

export function emitGriefPrevention(ctx: BuildEmitContext): EmitterResult {
  try {
    const bundledPath = getGriefPreventionBundledConfigPath()
    const nextGeneratorVersion = ctx.versionForEmit('griefprevention')
    const rawBody = fs.readFileSync(bundledPath, 'utf-8')
    const content = prependGeneratorVersionHeader(rawBody, {
      plugin: 'griefprevention',
      profileId: ctx.serverId,
      buildId: ctx.buildId,
      nextVersion: nextGeneratorVersion,
      generatedAt: ctx.timestamp,
      buildNote: ctx.headerStampNote,
      testEmit: ctx.testBuild,
    })
    const flatName = `${ctx.serverNameSanitized}-griefpreventiondata-config.yml`
    const buildDir = ensureBuildDirectory(ctx.serverId, ctx.buildId)
    writeTextDual({
      content,
      flatName,
      buildDir,
      outDir: ctx.inputs.outDir,
      propagate: ctx.propagate,
      propagatedRelativePath: path.join('GriefPreventionData', 'config.yml'),
    })
    ctx.persistGeneratorVersion('griefprevention', nextGeneratorVersion)
    return {
      success: true,
      configSource: { path: 'Bundled GriefPreventionData template', isDefault: true },
    }
  } catch (error: unknown) {
    const err = error as Error
    return { success: false, error: err.message || 'GriefPreventionData config copy failed' }
  }
}
