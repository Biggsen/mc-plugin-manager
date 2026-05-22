const fs = require('fs')
const path = require('path')
const { getGuideBooksSourceDir } = require('../../utils/guideBooksDir')
import type { BuildEmitContext } from '../buildEmitContext'
import { beginVersionedEmit, completeVersionedEmit, prependHeader } from '../emitPipeline'
import type { EmitterResult } from './types'

export function emitBookGui(ctx: BuildEmitContext): EmitterResult {
  try {
    const session = beginVersionedEmit(ctx, 'bookgui')
    const hasLore = (ctx.profile.regions || []).some(
      (r: { loreBookDescription?: string; description?: string }) =>
        Boolean((r.loreBookDescription ?? r.description)?.trim())
    )
    const guideBooksDir = getGuideBooksSourceDir()
    const bookFiles = fs.readdirSync(guideBooksDir).filter((f: string) => f.endsWith('.yml'))
    const booksToWrite = hasLore ? bookFiles : bookFiles.filter((f: string) => f !== 'guide_lore.yml')
    const bookGuiOutputDir = path.join(ctx.inputs.outDir, 'BookGUI', 'books')
    fs.mkdirSync(bookGuiOutputDir, { recursive: true })
    const serverName = ctx.configServerName
    for (const filename of booksToWrite) {
      const content = fs.readFileSync(path.join(guideBooksDir, filename), 'utf-8')
      const substituted = content.replace(/\{SERVER_NAME\}/g, serverName)
      fs.writeFileSync(
        path.join(bookGuiOutputDir, filename),
        prependHeader(session, substituted),
        'utf-8'
      )
    }
    return completeVersionedEmit(ctx, session, {
      configSource: { path: 'Bundled guide books', isDefault: true },
    })
  } catch (error: unknown) {
    const err = error as Error
    return { success: false, error: err.message || 'BookGUI guide books generation failed' }
  }
}
