import { useState, useEffect, useRef } from 'react'
import type {
  ServerProfile,
  BuildResult,
  BuildReport,
  BuildListItem,
  DiscordSrvSettings,
  BuildTarget,
  VotingPluginVoteSite,
} from '../../types'
import {
  BUILD_PLUGINS,
  PLUGIN_VERSION_KEY_BY_ID,
  getInitialPluginOptions,
  loadOutputPathPresets,
  saveOutputPathPresets,
  type BuildPluginId,
  type OutputPathPreset,
} from './buildScreenConstants'
import { voteSiteRowReady } from '../../utils/votingPluginVoteSite'
import {
  CE_FILES,
  ceFileVersionLabel,
  initialCeFileSelection,
  type CeFileId,
} from './ceFileCatalog'
import {
  GUIDE_BOOKS,
  guideBookVersionLabel,
  initialGuideBookSelection,
  type GuideBookFilename,
} from './guideBookCatalog'
import { applyPreviewToSelection } from './previewSelection'
import type { PreviewChangesResult } from '../../types'

export interface UseBuildScreenOptions {
  server: ServerProfile
  onServerUpdate?: (server: ServerProfile) => void
}

export function useBuildScreen({ server, onServerUpdate }: UseBuildScreenOptions) {
  const [buildTarget, setBuildTarget] = useState<BuildTarget>(
    () => (server.build?.buildTarget === 'live' ? 'live' : 'next')
  )
  const [pluginOptions, setPluginOptions] = useState(getInitialPluginOptions)
  const [outDir, setOutDir] = useState(server.build.outputDirectory || '')
  const [propagateToPluginFolders, setPropagateToPluginFolders] = useState(
    Boolean(server.build?.propagateToPluginFolders)
  )
  const [buildNote, setBuildNote] = useState('')
  const [testBuild, setTestBuild] = useState(false)
  const [savedOutputPaths, setSavedOutputPaths] = useState<OutputPathPreset[]>([])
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
  const [isPreviewing, setIsPreviewing] = useState(false)
  const [ignoreTrailingWhitespace, setIgnoreTrailingWhitespace] = useState(true)
  const [previewResult, setPreviewResult] = useState<PreviewChangesResult | null>(null)
  const previewRequest = useRef(0)
  const [previewError, setPreviewError] = useState<string | null>(null)
  const [buildResult, setBuildResult] = useState<BuildResult | null>(null)
  const [buildReport, setBuildReport] = useState<BuildReport | null>(null)
  const [pastBuilds, setPastBuilds] = useState<BuildListItem[]>([])
  const [validationError, setValidationError] = useState<string | null>(null)
  const [expandedPluginId, setExpandedPluginId] = useState<BuildPluginId | null>(null)
  const [openFolderError, setOpenFolderError] = useState<string | null>(null)
  const [mcTebexSubdomain, setMcTebexSubdomain] = useState(
    () => server.build?.mcTebexSubdomain?.trim() || ''
  )
  const [voteSites, setVoteSites] = useState<VotingPluginVoteSite[]>(
    () => server.votingPlugin?.voteSites ?? []
  )
  const [includeTestSite, setIncludeTestSite] = useState(
    () => Boolean(server.votingPlugin?.includeTestSite)
  )
  const [recordExplorationDiscoveries, setRecordExplorationDiscoveries] = useState(
    () => Boolean(server.build?.recordExplorationDiscoveries)
  )
  const [guideBookSelection, setGuideBookSelection] = useState(initialGuideBookSelection)
  const [ceFileSelection, setCeFileSelection] = useState(initialCeFileSelection)

  async function handleSelectOutputDir() {
    const path = await window.electronAPI.showOutputDialog()
    if (path) {
      setOutDir(path)
      upsertSavedOutputPath(path)
    }
  }

  async function handleOpenOutputFolder() {
    const path = outDir.trim()
    if (!path) return
    setOpenFolderError(null)
    const res = await window.electronAPI.openPathInExplorer(path)
    if (!res.success && res.error) {
      setOpenFolderError(res.error)
    }
  }

  async function handlePreview(options?: { ignoreTrailingWhitespace?: boolean; keepPrevious?: boolean }) {
    const ignore = options?.ignoreTrailingWhitespace ?? ignoreTrailingWhitespace
    setPreviewError(null)
    if (!options?.keepPrevious) setPreviewResult(null)
    if (!outDir || outDir.trim().length === 0) {
      setValidationError('Please select an output directory')
      return
    }
    const requestId = ++previewRequest.current
    setValidationError(null)
    setIsPreviewing(true)
    try {
      const result = await window.electronAPI.previewBuildChanges(server.id, {
        outDir,
        propagateToPluginFolders,
        buildTarget,
        discordSrv: {
          botToken: discordSrv.botToken ?? '',
          globalChannelId: discordSrv.globalChannelId ?? '',
          statusChannelId: discordSrv.statusChannelId ?? '',
          consoleChannelId: discordSrv.consoleChannelId ?? '',
          discordInviteUrl: discordSrv.discordInviteUrl ?? '',
        },
        mcTebexSubdomain: mcTebexSubdomain.trim(),
        recordExplorationDiscoveries,
        voteSites,
        includeTestSite,
        ignoreTrailingWhitespace: ignore,
      })
      if (requestId !== previewRequest.current) return
      if (!result.success) {
        setPreviewError(result.error || 'Preview failed')
        return
      }
      setPreviewResult(result)
    } catch (error: unknown) {
      if (requestId !== previewRequest.current) return
      const message = error instanceof Error ? error.message : 'Preview failed'
      setPreviewError(message)
    } finally {
      if (requestId === previewRequest.current) setIsPreviewing(false)
    }
  }

  function handleIgnoreTrailingWhitespaceChange(checked: boolean) {
    setIgnoreTrailingWhitespace(checked)
    void handlePreview({ ignoreTrailingWhitespace: checked, keepPrevious: true })
  }

  function selectPreviewChanges() {
    if (!previewResult?.success || !previewResult.plugins) return
    const next = applyPreviewToSelection(
      {
        plugins: pluginOptions,
        ceFiles: ceFileSelection,
        guideBooks: guideBookSelection,
      },
      previewResult.plugins,
      CE_FILES.map((file) => file.id),
      GUIDE_BOOKS.map((book) => book.filename)
    )
    setPluginOptions(next.plugins as typeof pluginOptions)
    setCeFileSelection(next.ceFiles as typeof ceFileSelection)
    setGuideBookSelection(next.guideBooks as typeof guideBookSelection)
  }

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
        payload.recordExplorationDiscoveries = recordExplorationDiscoveries
        payload.ceFiles = CE_FILES.filter((file) => ceFileSelection[file.id]).map((file) => file.id)
      }
      if (pluginOptions.bookgui.generate) {
        payload.guideBooks = GUIDE_BOOKS.filter((book) => guideBookSelection[book.filename]).map(
          (book) => book.filename
        )
      }
      const result = await window.electronAPI.buildConfigs(
        server.id,
        payload as unknown as BuildPayload
      )

      setBuildResult(result)
      if (result.success) {
        upsertSavedOutputPath(outDir)
        setPreviewResult(null)
        setPreviewError(null)
      }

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
    setOutDir(server.build?.outputDirectory || '')
    setPropagateToPluginFolders(Boolean(server.build?.propagateToPluginFolders))
    setBuildTarget(server.build?.buildTarget === 'live' ? 'live' : 'next')
  }, [server.id, server.build?.outputDirectory, server.build?.propagateToPluginFolders, server.build?.buildTarget])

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
    setRecordExplorationDiscoveries(Boolean(server.build?.recordExplorationDiscoveries))
  }, [server.id, server.build?.recordExplorationDiscoveries])

  useEffect(() => {
    setOpenFolderError(null)
  }, [outDir])

  useEffect(() => {
    setPreviewResult(null)
    setPreviewError(null)
  }, [server.id, outDir, propagateToPluginFolders, buildTarget])

  useEffect(() => {
    setSavedOutputPaths(loadOutputPathPresets())
  }, [])

  useEffect(() => {
    loadPastBuilds()
  }, [server.id])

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

  async function persistDiscordSrv(target: BuildTarget, next: DiscordSrvSettings) {
    await window.electronAPI.setDiscordSrvSettings(server.id, target, next)
    if (onServerUpdate) {
      const updated = await window.electronAPI.getServer(server.id)
      if (updated) onServerUpdate(updated)
    }
  }

  function updateSavedOutputPaths(next: OutputPathPreset[]) {
    setSavedOutputPaths(next)
    saveOutputPathPresets(next)
  }

  function upsertSavedOutputPath(path: string, name?: string) {
    const normalizedPath = path.trim()
    if (!normalizedPath) return
    const now = new Date().toISOString()
    const existing = savedOutputPaths.find((preset) => preset.path === normalizedPath)
    const trimmedName = name?.trim()
    const resolvedName = trimmedName || existing?.name?.trim()
    const deduped = savedOutputPaths.filter((preset) => preset.path !== normalizedPath)
    const entry: OutputPathPreset = {
      path: normalizedPath,
      lastUsedAt: now,
      ...(resolvedName ? { name: resolvedName } : {}),
    }
    updateSavedOutputPaths([entry, ...deduped])
  }

  function removeSavedOutputPath(path: string) {
    updateSavedOutputPaths(savedOutputPaths.filter((preset) => preset.path !== path))
  }

  async function persistRecordExplorationDiscoveries(enabled: boolean) {
    setRecordExplorationDiscoveries(enabled)
    const updated = await window.electronAPI.setRecordExplorationDiscoveries(server.id, enabled)
    if (updated && onServerUpdate) onServerUpdate(updated)
  }

  async function persistVotingPlugin(config: {
    voteSites: VotingPluginVoteSite[]
    includeTestSite: boolean
  }) {
    const updated = await window.electronAPI.updateServerVotingPlugin(server.id, config)
    if (updated) {
      setVoteSites(updated.votingPlugin?.voteSites ?? [])
      setIncludeTestSite(Boolean(updated.votingPlugin?.includeTestSite))
      if (onServerUpdate) onServerUpdate(updated)
    }
  }

  function getGuideBookVersionLabel(filename: GuideBookFilename): string {
    return guideBookVersionLabel(
      server.guideBookVersions?.[filename],
      server.generatorVersions?.bookgui
    )
  }

  function getCeFileVersionLabel(id: CeFileId): string {
    return ceFileVersionLabel(server.ceFileVersions?.[id], server.generatorVersions?.ce)
  }

  function getLastGeneratedVersionLabel(id: BuildPluginId): string {
    const versionKey = PLUGIN_VERSION_KEY_BY_ID[id]
    const version = server.generatorVersions?.[versionKey]
    return Number.isFinite(version) ? `v${version}` : 'not generated yet'
  }

  return {
    server,
    buildTarget,
    setBuildTarget,
    pluginOptions,
    setPluginOptions,
    outDir,
    setOutDir,
    propagateToPluginFolders,
    setPropagateToPluginFolders,
    buildNote,
    setBuildNote,
    testBuild,
    setTestBuild,
    savedOutputPaths,
    discordSrv,
    setDiscordSrv,
    isBuilding,
    isPreviewing,
    ignoreTrailingWhitespace,
    handleIgnoreTrailingWhitespaceChange,
    previewResult,
    previewError,
    buildResult,
    buildReport,
    pastBuilds,
    validationError,
    setValidationError,
    expandedPluginId,
    setExpandedPluginId,
    openFolderError,
    setOpenFolderError,
    mcTebexSubdomain,
    setMcTebexSubdomain,
    voteSites,
    includeTestSite,
    persistVotingPlugin,
    recordExplorationDiscoveries,
    persistRecordExplorationDiscoveries,
    guideBookSelection,
    setGuideBookSelection,
    getGuideBookVersionLabel,
    ceFileSelection,
    setCeFileSelection,
    getCeFileVersionLabel,
    handleSelectOutputDir,
    handleOpenOutputFolder,
    handlePreview,
    selectPreviewChanges,
    handleBuild,
    persistDiscordSrv,
    upsertSavedOutputPath,
    removeSavedOutputPath,
    getLastGeneratedVersionLabel,
    loadBuildReport,
  }
}

export type BuildScreenModel = ReturnType<typeof useBuildScreen>
