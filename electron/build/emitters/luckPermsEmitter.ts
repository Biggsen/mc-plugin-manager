import path from 'path'
import {
  getLuckPermsBundledExportPath,
  LUCKPERMS_BUNDLED_EXPORT_FILENAME,
} from '../../utils/luckPermsBundledExport'
import type { BuildEmitContext } from '../buildEmitContext'
import { flatArtifactName, runVersionedEmit, copyVersionedArtifact } from '../emitPipeline'
import type { EmitterResult } from './types'

export function emitLuckPermsCopy(ctx: BuildEmitContext): EmitterResult {
  return runVersionedEmit(ctx, 'luckperms', 'LuckPerms export copy failed', (session) => {
    copyVersionedArtifact(ctx, session, {
      srcPath: getLuckPermsBundledExportPath(),
      flatName: flatArtifactName(ctx, `luckperms-${LUCKPERMS_BUNDLED_EXPORT_FILENAME}`),
      propagatedRelativePath: path.join('LuckPerms', LUCKPERMS_BUNDLED_EXPORT_FILENAME),
    })
    return { configSource: { path: 'Bundled LuckPerms export (.gz)', isDefault: true } }
  })
}
