const fs = require('fs')
const {
  CRAZY_CRATES_MAIN_TEMPLATE,
  getCrazyCratesBundledTemplatePath,
} = require('../../utils/crazyCratesBundledConfig')
import { resolveCrazyCratesForServer } from '../../crateResolve'
import { buildCrateYamlFromTemplate } from '../../crateYamlFromTemplate'
import type { BuildEmitContext } from '../buildEmitContext'
import { ensureBuildDirectory } from '../../storage'
import {
  CRAZYCRATES_CONFIG_FILE_ID,
  crazyCratesCrateFileId,
} from '../../shared/crazyCratesFileCatalog'
import { planCrazyCratesFileEmit, writePlannedCrazyCratesFiles } from '../crazyCratesFileVersions'
import type { ResolvedCrazyCratesCrate } from '../../types'
import type { EmitterResult } from './types'

function renderCrazyCratesBodies(
  ctx: BuildEmitContext,
  versions: Record<string, number>,
  crates: ResolvedCrazyCratesCrate[]
): { bodies: Record<string, string>; warnings: string[] } {
  const bodies: Record<string, string> = {}
  const warnings: string[] = []

  if (versions[CRAZYCRATES_CONFIG_FILE_ID] != null) {
    bodies[CRAZYCRATES_CONFIG_FILE_ID] = fs.readFileSync(
      getCrazyCratesBundledTemplatePath(CRAZY_CRATES_MAIN_TEMPLATE),
      'utf-8'
    )
  }

  for (const row of crates) {
    const id = crazyCratesCrateFileId(row.outputStem)
    if (versions[id] == null) continue
    const { yaml: crateYaml, warnings: crateTplWarnings } = buildCrateYamlFromTemplate({
      libraryEntry: row.libraryEntry ?? null,
      legacyStem: row.legacyStem,
      itemIndex: ctx.buildSession.itemIndex,
    })
    warnings.push(...crateTplWarnings)
    bodies[id] = crateYaml
  }

  return { bodies, warnings }
}

export function emitCrazyCrates(ctx: BuildEmitContext): EmitterResult {
  try {
    const { crates, warnings: resolveWarnings } = resolveCrazyCratesForServer(ctx.profile)
    const availableIds = [
      CRAZYCRATES_CONFIG_FILE_ID,
      ...crates.map((row) => crazyCratesCrateFileId(row.outputStem)),
    ]
    const plan = planCrazyCratesFileEmit(
      ctx.profile,
      ctx.inputs.crazyCratesFiles,
      availableIds,
      ctx.reuseStoredVersion
    )
    if ('error' in plan) {
      return { success: false, error: plan.error }
    }
    const rendered = renderCrazyCratesBodies(ctx, plan.versions, crates)
    writePlannedCrazyCratesFiles({
      versions: plan.versions,
      bodies: rendered.bodies,
      serverNameSanitized: ctx.serverNameSanitized,
      buildDir: ensureBuildDirectory(ctx.serverId, ctx.buildId),
      outDir: ctx.inputs.outDir,
      propagate: ctx.propagate,
      profileId: ctx.serverId,
      buildId: ctx.buildId,
      generatedAt: ctx.timestamp,
      buildNote: ctx.headerStampNote,
      testEmit: ctx.testBuild,
    })
    return {
      success: true,
      configSource: { path: 'Bundled CrazyCrates templates', isDefault: true },
      warnings: [...resolveWarnings, ...rendered.warnings],
      crazyCratesFileVersions: plan.versions,
    }
  } catch (error: unknown) {
    const err = error as Error
    return { success: false, error: err.message || 'CrazyCrates config copy failed' }
  }
}
