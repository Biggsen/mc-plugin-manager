const path = require('path')

import { buildExplorationTotals, renderExplorationTotalsYaml } from '../../explorationTotals'
import type { BuildEmitContext } from '../buildEmitContext'
import { flatArtifactName, runVersionedEmit, writeVersionedText } from '../emitPipeline'
import type { EmitterResult } from './types'

export function emitExplorationTotals(ctx: BuildEmitContext): EmitterResult {
  return runVersionedEmit(ctx, 'explorationcore', 'ExplorationCore totals export failed', (session) => {
    const body = renderExplorationTotalsYaml(
      buildExplorationTotals(ctx.profile.regions ?? [], ctx.profile.regionsMeta?.structureFamilies)
    )
    writeVersionedText(ctx, session, {
      body,
      flatName: flatArtifactName(ctx, 'explorationcore-totals.yml'),
      propagatedRelativePath: path.join('ExplorationCore', 'totals.yml'),
    })
    return { configSource: { path: 'Imported regions', isDefault: false } }
  })
}
