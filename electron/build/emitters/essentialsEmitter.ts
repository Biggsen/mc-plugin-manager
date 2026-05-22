const { app } = require('electron')
const path = require('path')
const { existsSync } = require('fs')
const fs = require('fs')
const { ensureBuildDirectory } = require('../../storage')
const { prependGeneratorVersionHeader } = require('../../utils/generatorVersionHeader')
import type { BuildEmitContext } from '../buildEmitContext'
import { writeTextDual } from '../dualWrite'
import type { EmitterResult } from './types'

function essentialsTemplatesBase(): string {
  return app.isPackaged
    ? path.join(app.getAppPath(), 'dist-electron', 'assets', 'templates')
    : path.join(__dirname, '..', '..', 'assets', 'templates')
}

export function emitEssentials(ctx: BuildEmitContext): EmitterResult {
  try {
    const templatesBase = essentialsTemplatesBase()
    const essentialsConfigTemplate = path.join(templatesBase, 'essentials-config.yml')
    const essentialsRulesTemplate = path.join(templatesBase, 'essentials-rules.txt')
    if (!existsSync(essentialsConfigTemplate) || !existsSync(essentialsRulesTemplate)) {
      return {
        success: false,
        error: `Bundled EssentialsX templates not found in: ${templatesBase}`,
      }
    }

    const nextGeneratorVersion = ctx.versionForEmit('essentials')
    const headerArgs = {
      profileId: ctx.serverId,
      buildId: ctx.buildId,
      nextVersion: nextGeneratorVersion,
      generatedAt: ctx.timestamp,
      buildNote: ctx.headerStampNote,
      testEmit: ctx.testBuild,
    }
    const configBody = fs.readFileSync(essentialsConfigTemplate, 'utf-8')
    const rulesBody = fs.readFileSync(essentialsRulesTemplate, 'utf-8')
    const configContent = prependGeneratorVersionHeader(configBody, {
      plugin: 'essentials',
      ...headerArgs,
    })
    const rulesContent = prependGeneratorVersionHeader(rulesBody, {
      plugin: 'essentials',
      ...headerArgs,
    })
    const buildDir = ensureBuildDirectory(ctx.serverId, ctx.buildId)
    const configFlatName = `${ctx.serverNameSanitized}-essentials-config.yml`
    const rulesFlatName = `${ctx.serverNameSanitized}-essentials-rules.txt`

    writeTextDual({
      content: configContent,
      flatName: configFlatName,
      buildDir,
      outDir: ctx.inputs.outDir,
      propagate: ctx.propagate,
      propagatedRelativePath: path.join('essentials', 'config.yml'),
    })
    writeTextDual({
      content: rulesContent,
      flatName: rulesFlatName,
      buildDir,
      outDir: ctx.inputs.outDir,
      propagate: ctx.propagate,
      propagatedRelativePath: path.join('essentials', 'rules.txt'),
    })

    ctx.persistGeneratorVersion('essentials', nextGeneratorVersion)
    return {
      success: true,
      configSource: { path: 'Bundled EssentialsX templates', isDefault: true },
    }
  } catch (error: unknown) {
    const err = error as Error
    return { success: false, error: err.message || 'EssentialsX file generation failed' }
  }
}
