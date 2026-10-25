const fs = require('fs')
const path = require('path')
const {
  getPlaceholderApiBundledRoot,
  listPlaceholderApiBundledRelativePaths,
} = require('../../utils/placeholderApiBundledDir')
import type { BuildEmitContext } from '../buildEmitContext'
import { flatArtifactName, runVersionedEmit, writeVersionedText, copyVersionedArtifact } from '../emitPipeline'
import type { EmitterResult } from './types'

export function emitPlaceholderApiBundle(ctx: BuildEmitContext): EmitterResult {
  return runVersionedEmit(ctx, 'placeholderapi', 'PlaceholderAPI bundle copy failed', (session) => {
    const bundledRoot = getPlaceholderApiBundledRoot()
    const relativePaths = listPlaceholderApiBundledRelativePaths()

    for (const rel of relativePaths) {
      const srcPath = path.join(bundledRoot, rel)
      const flatName = flatArtifactName(ctx, `placeholderapi-${rel.replace(/[/\\]/g, '-')}`)
      const propagatedRelativePath = path.join('PlaceholderAPI', rel)
      const ext = path.extname(rel).toLowerCase()
      if (ext === '.yml' || ext === '.yaml') {
        writeVersionedText(ctx, session, {
          body: fs.readFileSync(srcPath, 'utf-8'),
          flatName,
          propagatedRelativePath,
        })
      } else {
        copyVersionedArtifact(ctx, session, { srcPath, flatName, propagatedRelativePath })
      }
    }

    return { configSource: { path: 'Bundled PlaceholderAPI templates', isDefault: true } }
  })
}
