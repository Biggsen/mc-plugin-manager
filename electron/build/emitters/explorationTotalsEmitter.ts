import { renderExplorationConfigYaml } from '../../explorationConfig'
import { buildExplorationTotals, renderExplorationTotalsYaml } from '../../explorationTotals'
import { buildLocationIndex, renderLocationIndexYaml } from '../../locationIndex'
import { renderMilestonesDocument } from '../../milestonesYaml'
import { resolveMilestoneRewardsForServer } from '../../milestoneRewardsResolve'
import { ECORE_FILE_IDS, type EcoreFileId } from '../../shared/ecoreFileCatalog'
import { ensureBuildDirectory } from '../../storage'
import type { BuildEmitContext } from '../buildEmitContext'
import { planEcoreFileEmit, writePlannedEcoreFiles } from '../ecoreFileVersions'
import type { EmitterResult } from './types'

const fs = require('fs')
const yaml = require('yaml')
const { resolveConfigPath } = require('../../utils/configPathResolver')

function renderEcoreBodies(
  ctx: BuildEmitContext,
  selected: ReadonlySet<string>
): { bodies: Partial<Record<EcoreFileId, string>>; warnings: string[] } {
  const bodies: Partial<Record<EcoreFileId, string>> = {}
  const warnings: string[] = []
  const regions = ctx.profile.regions ?? []

  if (selected.has('config')) {
    bodies.config = renderExplorationConfigYaml(ctx.configServerName)
  }
  if (selected.has('totals')) {
    bodies.totals = renderExplorationTotalsYaml(
      buildExplorationTotals(regions, ctx.profile.regionsMeta?.structureFamilies)
    )
  }
  if (selected.has('location-index')) {
    bodies['location-index'] = renderLocationIndexYaml(
      buildLocationIndex(regions, ctx.profile.regionsMeta?.levelledMobs?.regionBands)
    )
  }
  if (selected.has('milestones')) {
    const templateConfig = yaml.parse(fs.readFileSync(resolveConfigPath('aa'), 'utf-8'))
    const milestoneResolved = resolveMilestoneRewardsForServer(ctx.profile, ctx.buildSession)
    const milestones = renderMilestonesDocument({
      regions,
      templateConfig,
      structureFamilies: ctx.profile.regionsMeta?.structureFamilies,
      serverName: ctx.configServerName,
      slotsByCategory: milestoneResolved?.categories,
    })
    bodies.milestones = milestones.yaml
    warnings.push(...milestones.missingCeRewards, ...milestones.warnings)
  }

  for (const id of ECORE_FILE_IDS) {
    if (selected.has(id) && typeof bodies[id] !== 'string') {
      throw new Error(`ExplorationCore file missing: ${id}`)
    }
  }
  return { bodies, warnings }
}

export function emitExplorationTotals(ctx: BuildEmitContext): EmitterResult {
  try {
    const plan = planEcoreFileEmit(ctx.profile, ctx.inputs.ecoreFiles, ctx.reuseStoredVersion)
    if ('error' in plan) {
      return { success: false, error: plan.error }
    }
    const rendered = renderEcoreBodies(ctx, new Set(Object.keys(plan.versions)))
    writePlannedEcoreFiles({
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
      configSource: { path: 'Imported regions', isDefault: false },
      warnings: rendered.warnings,
      ecoreFileVersions: plan.versions,
    }
  } catch (error: unknown) {
    const err = error as Error
    return { success: false, error: err.message || 'ExplorationCore export failed' }
  }
}
