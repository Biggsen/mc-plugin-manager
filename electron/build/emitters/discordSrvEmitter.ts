const path = require('path')
const {
  readDiscordSrvTemplatePaths,
  generateDiscordSrvConfigContent,
  readDiscordSrvMessagesContent,
} = require('../../discordSrvGenerator')
import type { BuildEmitContext } from '../buildEmitContext'
import { flatArtifactName, runVersionedEmit, writeVersionedTexts } from '../emitPipeline'
import {
  mergeDiscordSrvSettings,
  discordSrvRequiredFieldsError,
} from './discordSrvValidation'
import type { EmitterResult } from './types'

export function emitDiscordSrv(ctx: BuildEmitContext): EmitterResult {
  const merged = mergeDiscordSrvSettings({
    inputs: ctx.inputs,
    profile: ctx.profile,
    buildTarget: ctx.buildTarget,
  })
  const validationError = discordSrvRequiredFieldsError(merged)
  if (validationError) {
    return { success: false, error: validationError }
  }

  return runVersionedEmit(ctx, 'discordsrv', 'DiscordSRV generation failed', (session) => {
    const { configPath: srvConfigTpl, messagesPath: srvMessagesTpl } = readDiscordSrvTemplatePaths()
    const configBody = generateDiscordSrvConfigContent(srvConfigTpl, merged)
    const messagesBody = readDiscordSrvMessagesContent(srvMessagesTpl)

    writeVersionedTexts(ctx, session, [
      {
        body: configBody,
        flatName: flatArtifactName(ctx, 'discordsrv-config.yml'),
        propagatedRelativePath: path.join('DiscordSRV', 'config.yml'),
      },
      {
        body: messagesBody,
        flatName: flatArtifactName(ctx, 'discordsrv-messages.yml'),
        propagatedRelativePath: path.join('DiscordSRV', 'messages.yml'),
      },
    ])

    ctx.profile.discordSrvByTarget = {
      ...(ctx.profile.discordSrvByTarget ?? {}),
      [ctx.buildTarget]: { ...merged },
    }

    return {
      configSource: { path: 'Bundled DiscordSRV templates', isDefault: true },
    }
  })
}
