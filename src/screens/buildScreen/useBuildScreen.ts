import { useCallback, useMemo, useState, useEffect } from 'react'
import type {
  ServerProfile,
  BuildResult,
  BuildReport,
  BuildListItem,
  CrateLibraryEntry,
  DiscordSrvSettings,
  BuildTarget,
  VotingPluginVoteSite,
} from '../../types'
import {
  BUILD_PLUGINS,
  PLUGIN_VERSION_KEY_BY_ID,
  getInitialPluginOptions,
  type BuildPluginId,
} from './buildScreenConstants'
import { useServerBuildOutput } from './useServerBuildOutput'
import { voteSiteRowReady } from '../../utils/votingPluginVoteSite'
import {
  CE_FILES,
  ceFileVersionLabel,
  initialCeFileSelection,
  type CeFileId,
} from './ceFileCatalog'
import {
  ECORE_FILES,
  ecoreFileVersionLabel,
  initialEcoreFileSelection,
  type EcoreFileId,
} from './ecoreFileCatalog'
import {
  crazyCratesFileChecked,
  crazyCratesFileVersionLabel,
  listCrazyCratesFileRows,
  type CrazyCratesFileRow,
} from './crazyCratesFileCatalog'
import {
  GUIDE_BOOKS,
  guideBookVersionLabel,
  initialGuideBookSelection,
  type GuideBookFilename,
} from './guideBookCatalog'

export interface UseBuildScreenOptions {
  server: ServerProfile
  onServerUpdate?: (server: ServerProfile) => void
}

export function useBuildScreen({ server, onServerUpdate }: UseBuildScreenOptions) {
  const [buildTarget, setBuildTarget] = useState<BuildTarget>(
    () => (server.build?.buildTarget === 'live' ? 'live' : 'next')
  )
  const [pluginOptions, setPluginOptions] = useState(getInitialPluginOptions)
  const output = useServerBuildOutput({ server, onServerUpdate })
  const {
    outDir,
    propagateToPluginFolders,
    savedOutputPaths,
    selectOutputDirectory,
    handleOpenOutputFolder,
    openFolderError,
    setOpenFolderError,
    outputPresetsReady,
  } = output
  const [buildNote, setBuildNote] = useState('')
  const [testBuild, setTestBuild] = useState(false)
  const [regenerate, setRegenerate] = useState(false)
  const [discordSrv, setDiscordSrv] = useState<DiscordSrvSettings>(() => {
    const fromTarget = server.discordSrvByTarget?.[buildTarget]
    return {
      botToken: fromTarget?.botToken ?? server.discordSrv?.botToken ?? '',
      globalChannelId: fromTarget?.globalChannelId ?? server.discordSrv?.globalChannelId ?? '',
      statusChannelId: fromTarget?.statusChannelId ?? server.discordSrv?.statusChannelId ?? '',
      consoleChannelId: fromTarget?.consoleChannelId ?? server.discordSrv?.consoleChannelId ?? '',
      discordInviteUrl: fromTarget?.discordInviteUrl ?? server.discordSrv?.discordInviteUrl ?? '',
    }
  })
  const [isBuilding, setIsBuilding] = useState(false)
  const [buildResult, setBuildResult] = useState<BuildResult | null>(null)
  const [buildReport, setBuildReport] = useState<BuildReport | null>(null)
  const [pastBuilds, setPastBuilds] = useState<BuildListItem[]>([])
  const [validationError, setValidationError] = useState<string | null>(null)
  const [expandedPluginId, setExpandedPluginId] = useState<BuildPluginId | null>(null)
  const [mcTebexSubdomain, setMcTebexSubdomain] = useState(
    () => server.build?.mcTebexSubdomain?.trim() || ''
  )
  const [voteSites, setVoteSites] = useState<VotingPluginVoteSite[]>(
    () => server.votingPlugin?.voteSites ?? []
  )
  const [includeTestSite, setIncludeTestSite] = useState(
    () => Boolean(server.votingPlugin?.includeTestSite)
  )
  const [guideBookSelection, setGuideBookSelection] = useState(initialGuideBookSelection)
  const [ceFileSelection, setCeFileSelection] = useState(initialCeFileSelection)
  const [ecoreFileSelection, setEcoreFileSelection] = useState(initialEcoreFileSelection)
  const [crazyCratesFileSelection, setCrazyCratesFileSelection] = useState<Record<string, boolean>>({})
  const [crateLibrary, setCrateLibrary] = useState<CrateLibraryEntry[] | null>(null)
  const [crateLibraryError, setCrateLibraryError] = useState<string | null>(null)
  const assignedCrateIds = server.crazyCrates?.libraryCrateIds

  const crazyCratesFiles = useMemo((): CrazyCratesFileRow[] | null => {
    if ((assignedCrateIds?.length ?? 0) > 0 && crateLibrary == null) return null
    return listCrazyCratesFileRows(assignedCrateIds, crateLibrary ?? [])
  }, [assignedCrateIds, crateLibrary])

  async function handleBuild() {
    setValidationError(null)

    if (!BUILD_PLUGINS.some((p) => pluginOptions[p.id].generate)) {
      setValidationError('Please select at least one plugin to generate')
      return
    }

    if (!outDir || outDir.trim().length === 0) {
      setValidationError('Please select an output directory')
      return
    }

    if (pluginOptions.discordsrv.generate) {
      const d = discordSrv
      if (
        !d.botToken?.trim() ||
        !d.globalChannelId?.trim() ||
        !d.statusChannelId?.trim() ||
        !d.discordInviteUrl?.trim()
      ) {
        setValidationError(
          'DiscordSRV requires bot token, global channel ID, status channel ID, and Discord invite URL'
        )
        return
      }
    }
    if (pluginOptions.mc.generate) {
      if (!mcTebexSubdomain.trim()) {
        setValidationError('MyCommand requires a Tebex subdomain (for https://[subdomain].tebex.io)')
        return
      }
    }
    if (pluginOptions.votingplugin.generate) {
      const hasSites = voteSites.some(voteSiteRowReady)
      if (!hasSites && !includeTestSite) {
        setValidationError(
          'VotingPlugin requires at least one vote site (add a site or enable Include test site)'
        )
        return
      }
    }
    if (pluginOptions.bookgui.generate && !GUIDE_BOOKS.some((book) => guideBookSelection[book.filename])) {
      setValidationError('BookGUI requires at least one guide book')
      return
    }
    if (pluginOptions.ce.generate && !CE_FILES.some((file) => ceFileSelection[file.id])) {
      setValidationError('ConditionalEvents requires at least one file')
      return
    }
    if (
      pluginOptions.explorationcore.generate &&
      !ECORE_FILES.some((file) => ecoreFileSelection[file.id])
    ) {
      setValidationError('ExplorationCore requires at least one file')
      return
    }
    if (pluginOptions.crazycrates.generate) {
      if ((assignedCrateIds?.length ?? 0) > 0 && crateLibraryError) {
        setValidationError(crateLibraryError)
        return
      }
      if (!crazyCratesFiles) {
        setValidationError('CrazyCrates crate list is still loading')
        return
      }
      if (!crazyCratesFiles.some((file) => crazyCratesFileChecked(crazyCratesFileSelection, file.id))) {
        setValidationError('CrazyCrates requires at least one file')
        return
      }
    }

    if (!testBuild && !buildNote.trim()) {
      setValidationError('Enter a build note (or enable Test build for optional note and no version bump).')
      return
    }

    setIsBuilding(true)
    setBuildResult(null)

    try {
      type BuildPayload = Parameters<typeof window.electronAPI.buildConfigs>[1]
      const payload = {
        outDir,
        propagateToPluginFolders,
        testBuild,
        regenerate,
        buildNote: buildNote.trim(),
        buildTarget,
      } as Record<string, unknown>
      for (const p of BUILD_PLUGINS) {
        payload[p.generateKey] = pluginOptions[p.id].generate
      }
      if (pluginOptions.discordsrv.generate) {
        payload.discordSrv = {
          botToken: discordSrv.botToken ?? '',
          globalChannelId: discordSrv.globalChannelId ?? '',
          statusChannelId: discordSrv.statusChannelId ?? '',
          consoleChannelId: discordSrv.consoleChannelId ?? '',
          discordInviteUrl: discordSrv.discordInviteUrl ?? '',
        }
      }
      if (pluginOptions.mc.generate) {
        payload.mcTebexSubdomain = mcTebexSubdomain.trim()
      }
      if (pluginOptions.ce.generate) {
        payload.ceFiles = CE_FILES.filter((file) => ceFileSelection[file.id]).map((file) => file.id)
      }
      if (pluginOptions.bookgui.generate) {
        payload.guideBooks = GUIDE_BOOKS.filter((book) => guideBookSelection[book.filename]).map(
          (book) => book.filename
        )
      }
      if (pluginOptions.explorationcore.generate) {
        payload.ecoreFiles = ECORE_FILES.filter((file) => ecoreFileSelection[file.id]).map((file) => file.id)
      }
      if (pluginOptions.crazycrates.generate && crazyCratesFiles) {
        payload.crazyCratesFiles = crazyCratesFiles
          .filter((file) => crazyCratesFileChecked(crazyCratesFileSelection, file.id))
          .map((file) => file.id)
      }
      const result = await window.electronAPI.buildConfigs(
        server.id,
        payload as unknown as BuildPayload
      )

      setBuildResult(result)

      if (result.success && onServerUpdate) {
        const updated = await window.electronAPI.getServer(server.id)
        if (updated) onServerUpdate(updated)
      }

      if (result.success && result.buildId) {
        await loadBuildReport(result.buildId)
        void loadPastBuilds()
      } else {
        setBuildReport(null)
      }
    } catch (error: any) {
      setBuildResult({
        success: false,
        error: error.message || 'Unknown error during build',
      })
    } finally {
      setIsBuilding(false)
    }
  }

  useEffect(() => {
    setBuildTarget(server.build?.buildTarget === 'live' ? 'live' : 'next')
  }, [server.id, server.build?.buildTarget])

  useEffect(() => {
    const fromTarget = server.discordSrvByTarget?.[buildTarget]
    setDiscordSrv({
      botToken: fromTarget?.botToken ?? server.discordSrv?.botToken ?? '',
      globalChannelId: fromTarget?.globalChannelId ?? server.discordSrv?.globalChannelId ?? '',
      statusChannelId: fromTarget?.statusChannelId ?? server.discordSrv?.statusChannelId ?? '',
      consoleChannelId: fromTarget?.consoleChannelId ?? server.discordSrv?.consoleChannelId ?? '',
      discordInviteUrl: fromTarget?.discordInviteUrl ?? server.discordSrv?.discordInviteUrl ?? '',
    })
  }, [server.id, server.discordSrvByTarget, server.discordSrv, buildTarget])

  useEffect(() => {
    setMcTebexSubdomain(server.build?.mcTebexSubdomain?.trim() || '')
  }, [server.id, server.build?.mcTebexSubdomain])

  useEffect(() => {
    setVoteSites(server.votingPlugin?.voteSites ?? [])
    setIncludeTestSite(Boolean(server.votingPlugin?.includeTestSite))
  }, [server.id, server.votingPlugin?.voteSites, server.votingPlugin?.includeTestSite])

  useEffect(() => {
    loadPastBuilds()
  }, [server.id])

  useEffect(() => {
    let cancelled = false
    setCrateLibrary(null)
    setCrateLibraryError(null)
    void window.electronAPI
      .listCrateLibrary()
      .then((rows) => {
        if (!cancelled) setCrateLibrary(rows)
      })
      .catch(() => {
        if (!cancelled) setCrateLibraryError('Could not load the CrazyCrates crate list')
      })
    return () => {
      cancelled = true
    }
  }, [server.id, assignedCrateIds])

  async function loadPastBuilds() {
    try {
      const builds = await window.electronAPI.listBuilds(server.id)
      setPastBuilds(builds)
    } catch (error) {
      console.error('Failed to load past builds:', error)
    }
  }

  async function loadBuildReport(buildId: string) {
    try {
      const report = await window.electronAPI.readBuildReport(server.id, buildId)
      setBuildReport(report)
    } catch (error) {
      console.error('Failed to load build report:', error)
    }
  }

  const persistDiscordSrv = useCallback(
    async (target: BuildTarget, next: DiscordSrvSettings) => {
      await window.electronAPI.setDiscordSrvSettings(server.id, target, next)
      if (onServerUpdate) {
        const updated = await window.electronAPI.getServer(server.id)
        if (updated) onServerUpdate(updated)
      }
    },
    [server.id, onServerUpdate]
  )

  const persistVotingPlugin = useCallback(
    async (config: { voteSites: VotingPluginVoteSite[]; includeTestSite: boolean }) => {
      const updated = await window.electronAPI.updateServerVotingPlugin(server.id, config)
      if (updated) {
        setVoteSites(updated.votingPlugin?.voteSites ?? [])
        setIncludeTestSite(Boolean(updated.votingPlugin?.includeTestSite))
        if (onServerUpdate) onServerUpdate(updated)
      }
    },
    [server.id, onServerUpdate]
  )

  const getGuideBookVersionLabel = useCallback(
    (filename: GuideBookFilename): string => {
      return guideBookVersionLabel(
        server.guideBookVersions?.[filename],
        server.generatorVersions?.bookgui
      )
    },
    [server.guideBookVersions, server.generatorVersions?.bookgui]
  )

  const getCeFileVersionLabel = useCallback(
    (id: CeFileId): string => {
      return ceFileVersionLabel(server.ceFileVersions?.[id], server.generatorVersions?.ce)
    },
    [server.ceFileVersions, server.generatorVersions?.ce]
  )

  const getEcoreFileVersionLabel = useCallback(
    (id: EcoreFileId): string => {
      return ecoreFileVersionLabel(
        server.ecoreFileVersions?.[id],
        server.generatorVersions?.explorationcore
      )
    },
    [server.ecoreFileVersions, server.generatorVersions?.explorationcore]
  )

  const getCrazyCratesFileVersionLabel = useCallback(
    (id: string): string => {
      return crazyCratesFileVersionLabel(
        server.crazyCratesFileVersions?.[id],
        server.generatorVersions?.crazycrates
      )
    },
    [server.crazyCratesFileVersions, server.generatorVersions?.crazycrates]
  )

  const getLastGeneratedVersionLabel = useCallback(
    (id: BuildPluginId): string => {
      const versionKey = PLUGIN_VERSION_KEY_BY_ID[id]
      const version = server.generatorVersions?.[versionKey]
      return Number.isFinite(version) ? `v${version}` : 'not generated yet'
    },
    [server.generatorVersions]
  )

  return {
    server,
    buildTarget,
    setBuildTarget,
    pluginOptions,
    setPluginOptions,
    outDir,
    propagateToPluginFolders,
    buildNote,
    setBuildNote,
    testBuild,
    setTestBuild,
    regenerate,
    setRegenerate,
    savedOutputPaths,
    discordSrv,
    setDiscordSrv,
    isBuilding,
    buildResult,
    buildReport,
    pastBuilds,
    validationError,
    setValidationError,
    expandedPluginId,
    setExpandedPluginId,
    openFolderError,
    setOpenFolderError,
    outputPresetsReady,
    mcTebexSubdomain,
    setMcTebexSubdomain,
    voteSites,
    includeTestSite,
    persistVotingPlugin,
    guideBookSelection,
    setGuideBookSelection,
    getGuideBookVersionLabel,
    ceFileSelection,
    setCeFileSelection,
    getCeFileVersionLabel,
    ecoreFileSelection,
    setEcoreFileSelection,
    getEcoreFileVersionLabel,
    crazyCratesFiles,
    crazyCratesFileSelection,
    setCrazyCratesFileSelection,
    getCrazyCratesFileVersionLabel,
    handleOpenOutputFolder,
    handleBuild,
    persistDiscordSrv,
    selectOutputDirectory,
    getLastGeneratedVersionLabel,
    loadBuildReport,
  }
}

export type BuildScreenModel = ReturnType<typeof useBuildScreen>
