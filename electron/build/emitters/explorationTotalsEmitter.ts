import { renderExplorationConfigYaml } from '../../explorationConfig'
import { buildExplorationTotals, renderExplorationTotalsYaml } from '../../explorationTotals'
import { buildLocationIndex, renderLocationIndexYaml } from '../../locationIndex'
import { renderMilestonesDocument } from '../../milestonesYaml'
import { resolveMilestoneRewardsForServer } from '../../milestoneRewardsResolve'
import type { BuildEmitContext } from '../buildEmitContext'
import { flatArtifactName, runVersionedEmit, writeVersionedTexts } from '../emitPipeline'
import type { EmitterResult } from './types'

const fs = require('fs')
const path = require('path')
const yaml = require('yaml')
const { resolveConfigPath } = require('../../utils/configPathResolver')

export function emitExplorationTotals(ctx: BuildEmitContext): EmitterResult {
  return runVersionedEmit(ctx, 'explorationcore', 'ExplorationCore export failed', (session) => {
    const totals = renderExplorationTotalsYaml(
      buildExplorationTotals(ctx.profile.regions ?? [], ctx.profile.regionsMeta?.structureFamilies)
    )
    const templateConfig = yaml.parse(fs.readFileSync(resolveConfigPath('aa'), 'utf-8'))
    const milestoneResolved = resolveMilestoneRewardsForServer(ctx.profile, ctx.buildSession)
    const milestones = renderMilestonesDocument({
      regions: ctx.profile.regions ?? [],
      templateConfig,
      structureFamilies: ctx.profile.regionsMeta?.structureFamilies,
      serverName: ctx.configServerName,
      slotsByCategory: milestoneResolved?.categories,
    })
    writeVersionedTexts(ctx, session, [
      {
        body: renderExplorationConfigYaml(ctx.configServerName),
        flatName: flatArtifactName(ctx, 'explorationcore-config.yml'),
        propagatedRelativePath: path.join('ExplorationCore', 'config.yml'),
      },
      {
        body: totals,
        flatName: flatArtifactName(ctx, 'explorationcore-totals.yml'),
        propagatedRelativePath: path.join('ExplorationCore', 'totals.yml'),
      },
      {
        body: renderLocationIndexYaml(
          buildLocationIndex(
            ctx.profile.regions ?? [],
            ctx.profile.regionsMeta?.levelledMobs?.regionBands
          )
        ),
        flatName: flatArtifactName(ctx, 'explorationcore-location-index.yml'),
        propagatedRelativePath: path.join('ExplorationCore', 'location', 'index.yml'),
      },
      {
        body: milestones.yaml,
        flatName: flatArtifactName(ctx, 'explorationcore-milestones.yml'),
        propagatedRelativePath: path.join('ExplorationCore', 'milestones.yml'),
      },
    ])
    return {
      configSource: { path: 'Imported regions', isDefault: false },
      warnings: [...milestones.missingCeRewards, ...milestones.warnings],
    }
  })
}
