import path from 'path'
import {
  getLuckPermsBundledExportPath,
  LUCKPERMS_BUNDLED_EXPORT_FILENAME,
} from '../../utils/luckPermsBundledExport'
import type { BuildEmitContext } from '../buildEmitContext'
import { copyFileDual } from '../dualWrite'
import type { EmitterResult } from './types'

export type LuckPermsEmitDeps = {
  ensureBuildDirectory: (serverId: string, buildId: string) => string
}

function defaultLuckPermsDeps(): LuckPermsEmitDeps {
  const { ensureBuildDirectory } = require('../../storage')
  return { ensureBuildDirectory }
}

export function emitLuckPermsCopy(
  ctx: BuildEmitContext,
  deps: LuckPermsEmitDeps = defaultLuckPermsDeps()
): EmitterResult {
  try {
    const { ensureBuildDirectory } = deps
    const nextGeneratorVersion = ctx.versionForEmit('luckperms')
    const bundledPath = getLuckPermsBundledExportPath()
    const flatName = `${ctx.serverNameSanitized}-luckperms-${LUCKPERMS_BUNDLED_EXPORT_FILENAME}`
    const buildDir = ensureBuildDirectory(ctx.serverId, ctx.buildId)
    copyFileDual({
      srcPath: bundledPath,
      flatName,
      buildDir,
      outDir: ctx.inputs.outDir,
      propagate: ctx.propagate,
      propagatedRelativePath: path.join('LuckPerms', LUCKPERMS_BUNDLED_EXPORT_FILENAME),
    })
    ctx.persistGeneratorVersion('luckperms', nextGeneratorVersion)
    return {
      success: true,
      configSource: { path: 'Bundled LuckPerms export (.gz)', isDefault: true },
    }
  } catch (error: unknown) {
    const err = error as Error
    return { success: false, error: err.message || 'LuckPerms export copy failed' }
  }
}
