const fs = require('fs')
const path = require('path')
const {
  CRAZY_CRATES_MAIN_TEMPLATE,
  getCrazyCratesBundledTemplatePath,
} = require('../../utils/crazyCratesBundledConfig')
const { resolveCrazyCratesForServer } = require('../../crateResolve')
const { buildCrateYamlFromTemplate } = require('../../crateYamlFromTemplate')
import type { BuildEmitContext } from '../buildEmitContext'
import { flatArtifactName, runVersionedEmit, writeVersionedText } from '../emitPipeline'
import type { EmitterResult } from './types'

export function emitCrazyCrates(ctx: BuildEmitContext): EmitterResult {
  return runVersionedEmit(ctx, 'crazycrates', 'CrazyCrates config copy failed', (session) => {
    const warnings: string[] = []
    const mainBundled = getCrazyCratesBundledTemplatePath(CRAZY_CRATES_MAIN_TEMPLATE)
    writeVersionedText(ctx, session, {
      body: fs.readFileSync(mainBundled, 'utf-8'),
      flatName: flatArtifactName(ctx, 'crazycrates-config.yml'),
      propagatedRelativePath: path.join('CrazyCrates', 'config.yml'),
    })

    const { crates: resolvedCrates, warnings: crateResolveWarnings } = resolveCrazyCratesForServer(
      ctx.profile
    )
    warnings.push(...crateResolveWarnings)

    for (const row of resolvedCrates) {
      const { yaml: crateYaml, warnings: crateTplWarnings } = buildCrateYamlFromTemplate({
        libraryEntry: row.libraryEntry ?? null,
        legacyStem: row.legacyStem,
        itemIndex: ctx.buildSession.itemIndex,
      })
      warnings.push(...crateTplWarnings)
      writeVersionedText(ctx, session, {
        body: crateYaml,
        flatName: flatArtifactName(ctx, `crazycrates-crate-${row.outputStem}.yml`),
        propagatedRelativePath: path.join('CrazyCrates', 'crates', `${row.outputStem}.yml`),
      })
    }

    return {
      configSource: { path: 'Bundled CrazyCrates templates', isDefault: true },
      warnings,
    }
  })
}
