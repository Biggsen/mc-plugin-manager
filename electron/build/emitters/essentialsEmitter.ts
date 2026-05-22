const { app } = require('electron')
const path = require('path')
const { existsSync } = require('fs')
const fs = require('fs')
import type { BuildEmitContext } from '../buildEmitContext'
import { flatArtifactName, runVersionedEmit, writeVersionedTexts } from '../emitPipeline'
import type { EmitterResult } from './types'

function essentialsTemplatesBase(): string {
  return app.isPackaged
    ? path.join(app.getAppPath(), 'dist-electron', 'assets', 'templates')
    : path.join(__dirname, '..', '..', 'assets', 'templates')
}

export function emitEssentials(ctx: BuildEmitContext): EmitterResult {
  return runVersionedEmit(ctx, 'essentials', 'EssentialsX file generation failed', (session) => {
    const templatesBase = essentialsTemplatesBase()
    const essentialsConfigTemplate = path.join(templatesBase, 'essentials-config.yml')
    const essentialsRulesTemplate = path.join(templatesBase, 'essentials-rules.txt')
    if (!existsSync(essentialsConfigTemplate) || !existsSync(essentialsRulesTemplate)) {
      return {
        success: false,
        error: `Bundled EssentialsX templates not found in: ${templatesBase}`,
      }
    }

    writeVersionedTexts(ctx, session, [
      {
        body: fs.readFileSync(essentialsConfigTemplate, 'utf-8'),
        flatName: flatArtifactName(ctx, 'essentials-config.yml'),
        propagatedRelativePath: path.join('essentials', 'config.yml'),
      },
      {
        body: fs.readFileSync(essentialsRulesTemplate, 'utf-8'),
        flatName: flatArtifactName(ctx, 'essentials-rules.txt'),
        propagatedRelativePath: path.join('essentials', 'rules.txt'),
      },
    ])

    return { configSource: { path: 'Bundled EssentialsX templates', isDefault: true } }
  })
}
