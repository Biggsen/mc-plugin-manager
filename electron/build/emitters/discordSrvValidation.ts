import type { DiscordSrvSettings, ServerProfile, BuildTarget } from '../../types'
import type { BuildHandlerInputs } from '../buildHandlerInputs'

export function mergeDiscordSrvSettings(args: {
  inputs: Pick<BuildHandlerInputs, 'discordSrv'>
  profile: ServerProfile
  buildTarget: BuildTarget
}): Required<DiscordSrvSettings> {
  const { inputs, profile, buildTarget } = args
  const targetDiscordSrv = profile.discordSrvByTarget?.[buildTarget]
  return {
    botToken: (
      inputs.discordSrv?.botToken ??
      targetDiscordSrv?.botToken ??
      profile.discordSrv?.botToken ??
      ''
    ).trim(),
    globalChannelId: (
      inputs.discordSrv?.globalChannelId ??
      targetDiscordSrv?.globalChannelId ??
      profile.discordSrv?.globalChannelId ??
      ''
    ).trim(),
    statusChannelId: (
      inputs.discordSrv?.statusChannelId ??
      targetDiscordSrv?.statusChannelId ??
      profile.discordSrv?.statusChannelId ??
      ''
    ).trim(),
    consoleChannelId: (
      inputs.discordSrv?.consoleChannelId ??
      targetDiscordSrv?.consoleChannelId ??
      profile.discordSrv?.consoleChannelId ??
      ''
    ).trim(),
    discordInviteUrl: (
      inputs.discordSrv?.discordInviteUrl ??
      targetDiscordSrv?.discordInviteUrl ??
      profile.discordSrv?.discordInviteUrl ??
      ''
    ).trim(),
  }
}

export function discordSrvRequiredFieldsError(merged: Required<DiscordSrvSettings>): string | null {
  const missing: string[] = []
  if (!merged.botToken) missing.push('bot token')
  if (!merged.globalChannelId) missing.push('global channel ID')
  if (!merged.statusChannelId) missing.push('status channel ID')
  if (!merged.discordInviteUrl) missing.push('Discord invite URL')
  if (missing.length === 0) return null
  return `DiscordSRV requires: ${missing.join(', ')}`
}
