const fs = require('fs')
const path = require('path')
const { ensureBuildDirectory } = require('../../storage')
const { prependGeneratorVersionHeader } = require('../../utils/generatorVersionHeader')
const {
  CRAZY_CRATES_MAIN_TEMPLATE,
  getCrazyCratesBundledTemplatePath,
} = require('../../utils/crazyCratesBundledConfig')
const { resolveCrazyCratesForServer } = require('../../crateResolve')
const { buildCrateYamlFromTemplate } = require('../../crateYamlFromTemplate')
import type { BuildEmitContext } from '../buildEmitContext'
import { writeTextDual } from '../dualWrite'
import type { EmitterResult } from './types'

export function emitCrazyCrates(ctx: BuildEmitContext): EmitterResult {
  try {
    const nextGeneratorVersion = ctx.versionForEmit('crazycrates')
    const crazyCratesHeaderArgs = {
      plugin: 'crazycrates' as const,
      profileId: ctx.serverId,
      buildId: ctx.buildId,
      nextVersion: nextGeneratorVersion,
      generatedAt: ctx.timestamp,
      buildNote: ctx.headerStampNote,
      testEmit: ctx.testBuild,
    }
    const buildDir = ensureBuildDirectory(ctx.serverId, ctx.buildId)
    const configFlatName = `${ctx.serverNameSanitized}-crazycrates-config.yml`
    const mainBundled = getCrazyCratesBundledTemplatePath(CRAZY_CRATES_MAIN_TEMPLATE)
    const mainRaw = fs.readFileSync(mainBundled, 'utf-8')
    const mainContent = prependGeneratorVersionHeader(mainRaw, crazyCratesHeaderArgs)
    writeTextDual({
      content: mainContent,
      flatName: configFlatName,
      buildDir,
      outDir: ctx.inputs.outDir,
      propagate: ctx.propagate,
      propagatedRelativePath: path.join('CrazyCrates', 'config.yml'),
    })

    const warnings: string[] = []
    const { crates: resolvedCrates, warnings: crateResolveWarnings } = resolveCrazyCratesForServer(
      ctx.profile
    )
    warnings.push(...crateResolveWarnings)

    for (const row of resolvedCrates) {
      const { yaml: crateYaml, warnings: crateTplWarnings } = buildCrateYamlFromTemplate({
        libraryEntry: row.libraryEntry ?? null,
        legacyStem: row.legacyStem,
      })
      warnings.push(...crateTplWarnings)
      const content = prependGeneratorVersionHeader(crateYaml, crazyCratesHeaderArgs)
      const propagatedName = `${row.outputStem}.yml`
      const crateFlatName = `${ctx.serverNameSanitized}-crazycrates-crate-${row.outputStem}.yml`
      writeTextDual({
        content,
        flatName: crateFlatName,
        buildDir,
        outDir: ctx.inputs.outDir,
        propagate: ctx.propagate,
        propagatedRelativePath: path.join('CrazyCrates', 'crates', propagatedName),
      })
    }

    ctx.persistGeneratorVersion('crazycrates', nextGeneratorVersion)
    return {
      success: true,
      configSource: { path: 'Bundled CrazyCrates templates', isDefault: true },
      warnings,
    }
  } catch (error: unknown) {
    const err = error as Error
    return { success: false, error: err.message || 'CrazyCrates config copy failed' }
  }
}
