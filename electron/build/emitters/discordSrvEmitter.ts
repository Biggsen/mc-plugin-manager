const path = require('path')
const {
  readDiscordSrvTemplatePaths,
  generateDiscordSrvConfigContent,
  readDiscordSrvMessagesContent,
} = require('../../discordSrvGenerator')
const { prependGeneratorVersionHeader } = require('../../utils/generatorVersionHeader')
import type { BuildEmitContext } from '../buildEmitContext'
import { writeTextDual } from '../dualWrite'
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

  try {
    const { ensureBuildDirectory } = require('../../storage')
    const { configPath: srvConfigTpl, messagesPath: srvMessagesTpl } = readDiscordSrvTemplatePaths()
    const nextGeneratorVersion = ctx.versionForEmit('discordsrv')
    const headerCtx = {
      ...ctx.buildContextBase,
      nextGeneratorVersion,
    }
    const headerBase = {
      plugin: 'discordsrv' as const,
      profileId: headerCtx.profileId ?? ctx.serverId,
      buildId: headerCtx.buildId,
      nextVersion: headerCtx.nextGeneratorVersion!,
      generatedAt: headerCtx.generatedAt ?? ctx.timestamp,
      buildNote: ctx.headerStampNote,
      testEmit: ctx.testBuild,
    }
    const configBody = generateDiscordSrvConfigContent(srvConfigTpl, merged)
    const configContent = prependGeneratorVersionHeader(configBody, headerBase)
    const messagesBody = readDiscordSrvMessagesContent(srvMessagesTpl)
    const messagesContent = prependGeneratorVersionHeader(messagesBody, headerBase)

    const configFlat = `${ctx.serverNameSanitized}-discordsrv-config.yml`
    const messagesFlat = `${ctx.serverNameSanitized}-discordsrv-messages.yml`
    const buildDir = ensureBuildDirectory(ctx.serverId, ctx.buildId)

    writeTextDual({
      content: configContent,
      flatName: configFlat,
      buildDir,
      outDir: ctx.inputs.outDir,
      propagate: ctx.propagate,
      propagatedRelativePath: path.join('DiscordSRV', 'config.yml'),
    })
    writeTextDual({
      content: messagesContent,
      flatName: messagesFlat,
      buildDir,
      outDir: ctx.inputs.outDir,
      propagate: ctx.propagate,
      propagatedRelativePath: path.join('DiscordSRV', 'messages.yml'),
    })

    ctx.persistGeneratorVersion('discordsrv', nextGeneratorVersion)
    ctx.profile.discordSrvByTarget = {
      ...(ctx.profile.discordSrvByTarget ?? {}),
      [ctx.buildTarget]: { ...merged },
    }

    return {
      success: true,
      configSource: { path: 'Bundled DiscordSRV templates', isDefault: true },
    }
  } catch (error: unknown) {
    const err = error as Error
    return { success: false, error: err.message || 'DiscordSRV generation failed' }
  }
}
