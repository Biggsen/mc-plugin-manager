import { buildActivationSites, renderActivationSitesYaml } from '../../activationSites'
import { buildDetectionSites, renderDetectionSitesYaml } from '../../detectionSites'
import { renderExplorationConfigYaml } from '../../explorationConfig'
import { renderGuidesYaml } from '../../guidesYaml'
import { buildExplorationTotals, renderExplorationTotalsYaml } from '../../explorationTotals'
import { buildLocationIndex, renderLocationIndexYaml } from '../../locationIndex'
import { renderMilestonesDocument } from '../../milestonesYaml'
import { renderStructureCountersYaml } from '../../structureCounters'
import { resolveMilestoneRewardsForServer } from '../../milestoneRewardsResolve'
import { ECORE_FILE_IDS, type EcoreFileId } from '../../shared/ecoreFileCatalog'
import { ensureBuildDirectory } from '../../storage'
import type { BuildEmitContext } from '../buildEmitContext'
import { planEcoreFileEmit, writePlannedEcoreFiles } from '../ecoreFileVersions'
import type { EmitterResult } from './types'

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
  if (selected.has('guides')) {
    bodies.guides = renderGuidesYaml()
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
  if (selected.has('structure-counters')) {
    bodies['structure-counters'] = renderStructureCountersYaml(ctx.profile.regionsMeta?.structureFamilies)
  }
  if (selected.has('detection-sites')) {
    const detection = buildDetectionSites(regions)
    bodies['detection-sites'] = renderDetectionSitesYaml(detection.sites)
    warnings.push(...detection.warnings)
  }
  if (selected.has('activation-sites')) {
    bodies['activation-sites'] = renderActivationSitesYaml(buildActivationSites(regions))
  }
  if (selected.has('milestones')) {
    const milestoneResolved = resolveMilestoneRewardsForServer(ctx.profile, ctx.buildSession)
    const milestones = renderMilestonesDocument({
      regions,
      structureFamilies: ctx.profile.regionsMeta?.structureFamilies,
      serverName: ctx.configServerName,
      slotsByCategory: milestoneResolved?.categories,
    })
    bodies.milestones = milestones.yaml
    warnings.push(...milestones.warnings)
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
