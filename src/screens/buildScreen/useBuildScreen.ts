import { useState, useEffect } from 'react'
import type {
  ServerProfile,
  BuildResult,
  BuildReport,
  BuildListItem,
  DiscordSrvSettings,
  BuildTarget,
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
  const [buildResult, setBuildResult] = useState<BuildResult | null>(null)
  const [buildReport, setBuildReport] = useState<BuildReport | null>(null)
  const [pastBuilds, setPastBuilds] = useState<BuildListItem[]>([])
  const [validationError, setValidationError] = useState<string | null>(null)
  const [showOverrides, setShowOverrides] = useState(false)
  const [showDiscordSrvSettings, setShowDiscordSrvSettings] = useState(false)
  const [openFolderError, setOpenFolderError] = useState<string | null>(null)
  const [worldGuardWorldFolder, setWorldGuardWorldFolder] = useState(
    () => server.build?.worldGuardRegionsWorldFolder?.trim() || 'world'
  )
  const [worldGuardNetherWorldFolder, setWorldGuardNetherWorldFolder] = useState(
    () => server.build?.worldGuardRegionsNetherWorldFolder?.trim() || 'world_nether'
  )
  const [mcTebexSubdomain, setMcTebexSubdomain] = useState(
    () => server.build?.mcTebexSubdomain?.trim() || ''
  )

  async function handleSelectPluginFile(id: BuildPluginId) {
    const plugin = BUILD_PLUGINS.find((p) => p.id === id)
    if (!plugin || !('dialogTitle' in plugin) || !plugin.dialogTitle) return
    const path = await window.electronAPI.showConfigFileDialog(
      plugin.dialogTitle,
      pluginOptions[id].path || undefined
    )
    if (path) {
      setPluginOptions((prev) => ({
        ...prev,
        [id]: { ...prev[id], path },
      }))
    }
  }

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

  async function handleBuild() {
    // Validate on submit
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

    if (pluginOptions.worldguardregions.generate && !pluginOptions.worldguardregions.path?.trim()) {
      setValidationError('Overworld WorldGuard regions.yml requires a source file — use Browse under overrides')
      return
    }

    if (
      pluginOptions.worldguardregionsnether.generate &&
      !pluginOptions.worldguardregionsnether.path?.trim()
    ) {
      setValidationError('Nether WorldGuard regions.yml requires a source file — use Browse under overrides')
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
        if (pluginOptions[p.id].generate && 'pathKey' in p && p.pathKey) {
          const filePath = pluginOptions[p.id].path?.trim()
          if (filePath) {
            payload[p.pathKey] = filePath
          }
        }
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
      if (pluginOptions.worldguardregions.generate) {
        payload.worldGuardRegionsWorldFolder = worldGuardWorldFolder.trim() || 'world'
      }
      if (pluginOptions.worldguardregionsnether.generate) {
        payload.worldGuardRegionsNetherWorldFolder = worldGuardNetherWorldFolder.trim() || 'world_nether'
      }
      const result = await window.electronAPI.buildConfigs(
        server.id,
        payload as unknown as BuildPayload
      )

      setBuildResult(result)
      if (result.success) {
        upsertSavedOutputPath(outDir)
      }

      if (result.success && onServerUpdate) {
        const updated = await window.electronAPI.getServer(server.id)
        if (updated) onServerUpdate(updated)
      }

      // Load build report if successful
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
    setWorldGuardWorldFolder(server.build?.worldGuardRegionsWorldFolder?.trim() || 'world')
  }, [server.id, server.build?.worldGuardRegionsWorldFolder])

  useEffect(() => {
    setWorldGuardNetherWorldFolder(
      server.build?.worldGuardRegionsNetherWorldFolder?.trim() || 'world_nether'
    )
  }, [server.id, server.build?.worldGuardRegionsNetherWorldFolder])

  useEffect(() => {
    setMcTebexSubdomain(server.build?.mcTebexSubdomain?.trim() || '')
  }, [server.id, server.build?.mcTebexSubdomain])

  useEffect(() => {
    const saved = server.build?.worldGuardRegionsSourcePath?.trim()
    if (!saved) return
    setPluginOptions((prev) => ({
      ...prev,
      worldguardregions: { ...prev.worldguardregions, path: saved },
    }))
  }, [server.id, server.build?.worldGuardRegionsSourcePath])

  useEffect(() => {
    const saved = server.build?.worldGuardRegionsNetherSourcePath?.trim()
    if (!saved) return
    setPluginOptions((prev) => ({
      ...prev,
      worldguardregionsnether: { ...prev.worldguardregionsnether, path: saved },
    }))
  }, [server.id, server.build?.worldGuardRegionsNetherSourcePath])

  useEffect(() => {
    setOpenFolderError(null)
  }, [outDir])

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

  function upsertSavedOutputPath(path: string) {
    const normalizedPath = path.trim()
    if (!normalizedPath) return
    const now = new Date().toISOString()
    const deduped = savedOutputPaths.filter((preset) => preset.path !== normalizedPath)
    updateSavedOutputPaths([{ path: normalizedPath, lastUsedAt: now }, ...deduped])
  }

  function removeSavedOutputPath(path: string) {
    updateSavedOutputPaths(savedOutputPaths.filter((preset) => preset.path !== path))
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
    buildResult,
    buildReport,
    pastBuilds,
    validationError,
    setValidationError,
    showOverrides,
    setShowOverrides,
    showDiscordSrvSettings,
    setShowDiscordSrvSettings,
    openFolderError,
    setOpenFolderError,
    worldGuardWorldFolder,
    setWorldGuardWorldFolder,
    worldGuardNetherWorldFolder,
    setWorldGuardNetherWorldFolder,
    mcTebexSubdomain,
    setMcTebexSubdomain,
    handleSelectPluginFile,
    handleSelectOutputDir,
    handleOpenOutputFolder,
    handleBuild,
    persistDiscordSrv,
    upsertSavedOutputPath,
    removeSavedOutputPath,
    getLastGeneratedVersionLabel,
    loadBuildReport,
  }
}

export type BuildScreenModel = ReturnType<typeof useBuildScreen>
