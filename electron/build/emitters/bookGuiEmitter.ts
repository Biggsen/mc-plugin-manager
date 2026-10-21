const fs = require('fs')
const path = require('path')
const { getGuideBooksSourceDir } = require('../../utils/guideBooksDir')
import type { BuildEmitContext } from '../buildEmitContext'
import { beginVersionedEmit } from '../emitPipeline'
import { prependGeneratorVersionHeader } from '../../utils/generatorVersionHeader'
import { guideBooksToWrite } from './guideBookSelection'
import { nextGuideBookVersion } from './guideBookVersions'
import type { EmitterResult } from './types'

export function emitBookGui(ctx: BuildEmitContext): EmitterResult {
  try {
    const hasLore = (ctx.profile.regions || []).some(
      (r: { loreBookDescription?: string; description?: string }) =>
        Boolean((r.loreBookDescription ?? r.description)?.trim())
    )
    const guideBooksDir = getGuideBooksSourceDir()
    const bookFiles = fs.readdirSync(guideBooksDir).filter((f: string) => f.endsWith('.yml'))
    const booksToWrite = guideBooksToWrite(bookFiles, ctx.inputs.guideBooks, hasLore)
    if (booksToWrite.length === 0) {
      return {
        success: false,
        error: 'BookGUI requires at least one guide book that can be written',
      }
    }
    const session = beginVersionedEmit(ctx, 'bookgui')
    const bookGuiOutputDir = path.join(ctx.inputs.outDir, 'BookGUI', 'books')
    fs.mkdirSync(bookGuiOutputDir, { recursive: true })
    const serverName = ctx.configServerName
    const writtenVersions: Record<string, number> = {}
    for (const filename of booksToWrite) {
      const nextVersion = nextGuideBookVersion(
        ctx.profile.guideBookVersions?.[filename],
        ctx.profile.generatorVersions?.bookgui,
        ctx.reuseStoredVersion
      )
      const content = fs.readFileSync(path.join(guideBooksDir, filename), 'utf-8')
      const substituted = content.replace(/\{SERVER_NAME\}/g, serverName)
      fs.writeFileSync(
        path.join(bookGuiOutputDir, filename),
        prependGeneratorVersionHeader(substituted, { ...session.headerArgs, nextVersion }),
        'utf-8'
      )
      writtenVersions[filename] = nextVersion
      if (!ctx.reuseStoredVersion) {
        ctx.profile.guideBookVersions = {
          ...(ctx.profile.guideBookVersions ?? {}),
          [filename]: nextVersion,
        }
      }
    }
    return {
      success: true,
      configSource: { path: 'Bundled guide books', isDefault: true },
      guideBookVersions: writtenVersions,
    }
  } catch (error: unknown) {
    const err = error as Error
    return { success: false, error: err.message || 'BookGUI guide books generation failed' }
  }
}
