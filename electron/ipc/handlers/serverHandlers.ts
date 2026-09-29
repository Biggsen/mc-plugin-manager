const { ipcMain } = require('electron')
const { randomUUID } = require('crypto')
const {
  loadServerProfile,
  saveServerProfile,
  deleteServer,
  listServerIds,
} = require('../../storage')
const { sanitizeServerName } = require('../../shared/stringFormatters')
import type {
  ServerProfile,
  OnboardingConfig,
  DiscordSrvSettings,
  BuildTarget,
  VotingPluginVoteSite,
} from '../../types'
const { voteSiteKeyFromServiceSite } = require('../../voteSitesGenerator')

export function registerServerHandlers(): void {
  ipcMain.handle('list-servers', async (_event: unknown) => {
    const serverIds = listServerIds()
    const summaries = []

    for (const id of serverIds) {
      const profile = loadServerProfile(id)
      if (!profile) continue

      const regions: Array<{ world?: string; kind?: string }> = profile.regions || []
      const regionCount = regions.filter((r) => r.world === 'overworld' && r.kind === 'region').length
      const villageCount = regions.filter((r) => r.world === 'overworld' && r.kind === 'village').length
      const heartCount = regions.filter((r) => r.world === 'overworld' && r.kind === 'heart').length
      const nerveCount = regions.filter((r) => r.world === 'overworld' && r.kind === 'nerve').length
      const netherRegionCount = regions.filter((r) => r.world === 'nether' && r.kind === 'region').length
      const netherHeartCount = regions.filter((r) => r.world === 'nether' && r.kind === 'heart').length
      const structureCount = regions.filter((r) => r.kind === 'structure').length

      const dates = [
        profile.sources?.overworld?.importedAtIso,
        profile.sources?.nether?.importedAtIso,
        profile.sources?.end?.importedAtIso,
      ].filter(Boolean)
      const lastImportIso = dates.length > 0 ? (dates as string[]).sort().reverse()[0] : null

      summaries.push({
        id: profile.id,
        name: profile.name,
        regionCount,
        villageCount,
        heartCount,
        nerveCount,
        netherRegionCount,
        netherHeartCount,
        structureCount,
        lastImportIso,
      })
    }

    return summaries
  })

  ipcMain.handle(
    'create-server',
    async (_event: unknown, name: string, serverName?: string | null): Promise<ServerProfile> => {
      const id = sanitizeServerName(name)
      const serverId = `${id}-${randomUUID().substring(0, 8)}`

      const profile: ServerProfile = {
        id: serverId,
        name,
        sources: {},
        regions: [],
        onboarding: {
          startRegionId: '',
          teleport: {
            world: '',
            x: 0,
            z: 0,
          },
        },
        build: {},
        dropTables: { libraryTableIds: [] },
        crazyCrates: { libraryCrateIds: [] },
        milestoneRewards: { libraryProfileId: null },
      }

      if (serverName != null) {
        const t = serverName.trim()
        if (t.length > 0) {
          profile.serverName = t
        }
      }

      saveServerProfile(profile)
      return profile
    }
  )

  ipcMain.handle(
    'get-server',
    async (_event: unknown, serverId: string): Promise<ServerProfile | null> => {
      return loadServerProfile(serverId)
    }
  )

  ipcMain.handle(
    'update-server-identity',
    async (
      _event: unknown,
      serverId: string,
      partial: { name?: string; serverName?: string }
    ): Promise<ServerProfile | null> => {
      const profile = loadServerProfile(serverId)
      if (!profile) return null
      if (partial.name !== undefined) {
        const n = partial.name.trim()
        if (n.length === 0) {
          throw new Error('Profile name cannot be empty')
        }
        profile.name = n
      }
      if (partial.serverName !== undefined) {
        const s = partial.serverName.trim()
        profile.serverName = s.length > 0 ? s : undefined
      }
      saveServerProfile(profile)
      return profile
    }
  )

  ipcMain.handle(
    'delete-server',
    async (_event: unknown, serverId: string): Promise<{ success: boolean; error?: string }> => {
      try {
        deleteServer(serverId)
        return { success: true }
      } catch (error: unknown) {
        const err = error as Error
        return {
          success: false,
          error: err?.message ?? 'Failed to delete server',
        }
      }
    }
  )

  ipcMain.handle(
    'set-discordsrv-settings',
    async (
      _event: unknown,
      serverId: string,
      target: BuildTarget,
      partial: DiscordSrvSettings
    ): Promise<void> => {
      const profile = loadServerProfile(serverId)
      if (!profile) return
      const normalizedTarget: BuildTarget = target === 'live' ? 'live' : 'next'
      profile.discordSrvByTarget = {
        ...(profile.discordSrvByTarget ?? {}),
        [normalizedTarget]: {
          ...(profile.discordSrvByTarget?.[normalizedTarget] ?? {}),
          ...partial,
        },
      }
      saveServerProfile(profile)
    }
  )

  ipcMain.handle(
    'update-server-drop-tables',
    async (
      _event: unknown,
      serverId: string,
      payload: { libraryTableIds: string[] }
    ): Promise<ServerProfile | null> => {
      const profile = loadServerProfile(serverId)
      if (!profile) return null
      const ids = payload?.libraryTableIds ?? []
      profile.dropTables = {
        libraryTableIds: [...new Set(ids.filter((x) => typeof x === 'string'))],
      }
      saveServerProfile(profile)
      return profile
    }
  )

  ipcMain.handle(
    'update-server-crazy-crates',
    async (
      _event: unknown,
      serverId: string,
      payload: { libraryCrateIds: string[] }
    ): Promise<ServerProfile | null> => {
      const profile = loadServerProfile(serverId)
      if (!profile) return null
      const ids = payload?.libraryCrateIds ?? []
      profile.crazyCrates = {
        libraryCrateIds: [...new Set(ids.filter((x) => typeof x === 'string'))],
      }
      saveServerProfile(profile)
      return profile
    }
  )

  ipcMain.handle(
    'update-server-voting-plugin',
    async (
      _event: unknown,
      serverId: string,
      payload: {
        voteSites?: { siteId?: string; serviceSite: string; voteUrl: string }[]
        includeTestSite?: boolean
      }
    ): Promise<ServerProfile | null> => {
      const profile = loadServerProfile(serverId)
      if (!profile) return null
      const rows: VotingPluginVoteSite[] = Array.isArray(payload?.voteSites)
        ? payload.voteSites
        : profile.votingPlugin?.voteSites ?? []
      const includeTestSite =
        payload?.includeTestSite !== undefined
          ? Boolean(payload.includeTestSite)
          : Boolean(profile.votingPlugin?.includeTestSite)
      profile.votingPlugin = {
        voteSites: rows
          .map((row) => {
            const serviceSite = String(row?.serviceSite ?? '').trim()
            const voteUrl = String(row?.voteUrl ?? '').trim()
            const siteId =
              String(row?.siteId ?? '').trim() ||
              (serviceSite ? voteSiteKeyFromServiceSite(serviceSite) : '')
            return { siteId, serviceSite, voteUrl }
          })
          .filter((row) => row.serviceSite.length > 0 && row.voteUrl.length > 0),
        includeTestSite,
      }
      saveServerProfile(profile)
      return profile
    }
  )

  ipcMain.handle(
    'update-server-milestone-rewards',
    async (
      _event: unknown,
      serverId: string,
      payload: { libraryProfileId: string | null }
    ): Promise<ServerProfile | null> => {
      const profile = loadServerProfile(serverId)
      if (!profile) return null
      const id = payload?.libraryProfileId
      profile.milestoneRewards = {
        libraryProfileId: typeof id === 'string' && id.trim().length > 0 ? id.trim() : null,
      }
      saveServerProfile(profile)
      return profile
    }
  )

  ipcMain.handle(
    'set-record-exploration-discoveries',
    async (
      _event: unknown,
      serverId: string,
      enabled: boolean
    ): Promise<ServerProfile | null> => {
      const profile = loadServerProfile(serverId)
      if (!profile) return null
      profile.build = profile.build || {}
      profile.build.recordExplorationDiscoveries = Boolean(enabled)
      saveServerProfile(profile)
      return profile
    }
  )

  ipcMain.handle(
    'update-onboarding',
    async (
      _event: unknown,
      serverId: string,
      onboarding: OnboardingConfig
    ): Promise<ServerProfile | null> => {
      const profile = loadServerProfile(serverId)
      if (!profile) return null
      profile.onboarding = onboarding
      saveServerProfile(profile)
      return profile
    }
  )
}
