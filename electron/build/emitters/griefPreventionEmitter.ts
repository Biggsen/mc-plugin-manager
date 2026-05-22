const fs = require('fs')
const path = require('path')
const { getGriefPreventionBundledConfigPath } = require('../../utils/griefPreventionBundledConfig')
import type { BuildEmitContext } from '../buildEmitContext'
import { flatArtifactName, runVersionedEmit, writeVersionedText } from '../emitPipeline'
import type { EmitterResult } from './types'

export function emitGriefPrevention(ctx: BuildEmitContext): EmitterResult {
  return runVersionedEmit(ctx, 'griefprevention', 'GriefPreventionData config copy failed', (session) => {
    const rawBody = fs.readFileSync(getGriefPreventionBundledConfigPath(), 'utf-8')
    writeVersionedText(ctx, session, {
      body: rawBody,
      flatName: flatArtifactName(ctx, 'griefpreventiondata-config.yml'),
      propagatedRelativePath: path.join('GriefPreventionData', 'config.yml'),
    })
    return { configSource: { path: 'Bundled GriefPreventionData template', isDefault: true } }
  })
}
