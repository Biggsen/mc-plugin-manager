const path = require('path')

import { renderExplorationConfigYaml } from '../../explorationConfig'
import { buildExplorationTotals, renderExplorationTotalsYaml } from '../../explorationTotals'
import { buildLocationIndex, renderLocationIndexYaml } from '../../locationIndex'
import type { BuildEmitContext } from '../buildEmitContext'
import { flatArtifactName, runVersionedEmit, writeVersionedTexts } from '../emitPipeline'
import type { EmitterResult } from './types'

export function emitExplorationTotals(ctx: BuildEmitContext): EmitterResult {
  return runVersionedEmit(ctx, 'explorationcore', 'ExplorationCore export failed', (session) => {
    const totals = renderExplorationTotalsYaml(
      buildExplorationTotals(ctx.profile.regions ?? [], ctx.profile.regionsMeta?.structureFamilies)
    )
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
    ])
    return { configSource: { path: 'Imported regions', isDefault: false } }
  })
}
