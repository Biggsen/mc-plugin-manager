const fs = require('fs')
const path = require('path')
const { prependGeneratorVersionHeader } = require('../../utils/generatorVersionHeader')
const { getGuideBooksSourceDir } = require('../../utils/guideBooksDir')
import type { BuildEmitContext } from '../buildEmitContext'
import type { EmitterResult } from './types'

export function emitBookGui(ctx: BuildEmitContext): EmitterResult {
  try {
    const nextGeneratorVersion = ctx.versionForEmit('bookgui')
    const bookGuiHeaderArgs = {
      plugin: 'bookgui' as const,
      profileId: ctx.serverId,
      buildId: ctx.buildId,
      nextVersion: nextGeneratorVersion,
      generatedAt: ctx.timestamp,
      buildNote: ctx.headerStampNote,
      testEmit: ctx.testBuild,
    }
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
      const toWrite = prependGeneratorVersionHeader(substituted, bookGuiHeaderArgs)
      fs.writeFileSync(path.join(bookGuiOutputDir, filename), toWrite, 'utf-8')
    }
    ctx.persistGeneratorVersion('bookgui', nextGeneratorVersion)
    return {
      success: true,
      configSource: { path: 'Bundled guide books', isDefault: true },
    }
  } catch (error: unknown) {
    const err = error as Error
    return { success: false, error: err.message || 'BookGUI guide books generation failed' }
  }
}
