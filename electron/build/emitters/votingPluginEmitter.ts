const fs = require('fs')
const path = require('path')
const { generateVoteSitesYaml } = require('../../voteSitesGenerator')
const {
  getVotingPluginConfigPath,
  getVoteSitesHeaderPath,
  getVoteSitesFooterPath,
} = require('../../utils/votingPluginBundledDir')
import type { BuildEmitContext } from '../buildEmitContext'
import { flatArtifactName, runVersionedEmit, writeVersionedText } from '../emitPipeline'
import { resolveVoteSitesForProfile, votingPluginVoteSitesError, resolveUserVoteSitesForProfile } from './votingPluginValidation'
import type { EmitterResult } from './types'

export function emitVotingPlugin(ctx: BuildEmitContext): EmitterResult {
  const validationError = votingPluginVoteSitesError(ctx.profile)
  if (validationError) {
    return { success: false, error: validationError }
  }

  return runVersionedEmit(ctx, 'votingplugin', 'VotingPlugin emit failed', (session) => {
    const configBody = fs.readFileSync(getVotingPluginConfigPath(), 'utf-8')
    writeVersionedText(ctx, session, {
      body: configBody,
      flatName: flatArtifactName(ctx, 'votingplugin-config.yml'),
      propagatedRelativePath: path.join('VotingPlugin', 'Config.yml'),
    })

    const header = fs.readFileSync(getVoteSitesHeaderPath(), 'utf-8')
    const footer = fs.readFileSync(getVoteSitesFooterPath(), 'utf-8')
    const voteSitesBody = generateVoteSitesYaml(resolveUserVoteSitesForProfile(ctx.profile), header, footer, {
      includeTestSite: Boolean(ctx.profile.votingPlugin?.includeTestSite),
    })
    writeVersionedText(ctx, session, {
      body: voteSitesBody,
      flatName: flatArtifactName(ctx, 'votingplugin-votesites.yml'),
      propagatedRelativePath: path.join('VotingPlugin', 'VoteSites.yml'),
    })

    return { configSource: { path: 'Bundled VotingPlugin templates + server vote sites', isDefault: true } }
  })
}
