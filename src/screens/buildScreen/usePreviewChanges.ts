import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import type {
  BuildResult,
  BuildTarget,
  DiscordSrvSettings,
  PreviewChangesResult,
  VotingPluginVoteSite,
} from '../../types'
import { CE_FILES, type CeFileId } from './ceFileCatalog'
import { ECORE_FILES, type EcoreFileId } from './ecoreFileCatalog'
import { GUIDE_BOOKS, type GuideBookFilename } from './guideBookCatalog'
import { applyPreviewToSelection } from './previewSelection'
import type { BuildPluginId } from './buildScreenConstants'

interface PluginOption {
  generate: boolean
}

export interface UsePreviewChangesOptions {
  serverId: string
  outDir: string
  propagateToPluginFolders: boolean
  buildTarget: BuildTarget
  discordSrv: DiscordSrvSettings
  mcTebexSubdomain: string
  voteSites: VotingPluginVoteSite[]
  includeTestSite: boolean
  pluginOptions: Record<BuildPluginId, PluginOption>
  setPluginOptions: Dispatch<SetStateAction<Record<BuildPluginId, PluginOption>>>
  ceFileSelection: Record<CeFileId, boolean>
  setCeFileSelection: Dispatch<SetStateAction<Record<CeFileId, boolean>>>
  guideBookSelection: Record<GuideBookFilename, boolean>
  setGuideBookSelection: Dispatch<SetStateAction<Record<GuideBookFilename, boolean>>>
  ecoreFileSelection: Record<EcoreFileId, boolean>
  setEcoreFileSelection: Dispatch<SetStateAction<Record<EcoreFileId, boolean>>>
  crazyCratesFileIds: readonly string[]
  crazyCratesFileSelection: Record<string, boolean>
  setCrazyCratesFileSelection: Dispatch<SetStateAction<Record<string, boolean>>>
  buildResult: BuildResult | null
  setValidationError: (message: string | null) => void
}

export function usePreviewChanges({
  serverId,
  outDir,
  propagateToPluginFolders,
  buildTarget,
  discordSrv,
  mcTebexSubdomain,
  voteSites,
  includeTestSite,
  pluginOptions,
  setPluginOptions,
  ceFileSelection,
  setCeFileSelection,
  guideBookSelection,
  setGuideBookSelection,
  ecoreFileSelection,
  setEcoreFileSelection,
  crazyCratesFileIds,
  crazyCratesFileSelection,
  setCrazyCratesFileSelection,
  buildResult,
  setValidationError,
}: UsePreviewChangesOptions) {
  const [isPreviewing, setIsPreviewing] = useState(false)
  const [ignoreTrailingWhitespace, setIgnoreTrailingWhitespace] = useState(true)
  const [previewResult, setPreviewResult] = useState<PreviewChangesResult | null>(null)
  const [previewError, setPreviewError] = useState<string | null>(null)
  const [opened, setOpened] = useState(false)
  const previewRequest = useRef(0)

  const clearPreview = useCallback(() => {
    setPreviewResult(null)
    setPreviewError(null)
    setOpened(false)
  }, [])

  useEffect(() => {
    clearPreview()
  }, [serverId, outDir, propagateToPluginFolders, buildTarget, clearPreview])

  useEffect(() => {
    if (buildResult?.success) clearPreview()
  }, [buildResult, clearPreview])

  const handlePreview = useCallback(
    async (options?: { ignoreTrailingWhitespace?: boolean; keepPrevious?: boolean }) => {
      const ignore = options?.ignoreTrailingWhitespace ?? ignoreTrailingWhitespace
      setPreviewError(null)
      if (!options?.keepPrevious) setPreviewResult(null)
      if (!outDir.trim()) {
        setValidationError('Please select an output directory')
        return
      }
      const requestId = ++previewRequest.current
      setValidationError(null)
      setIsPreviewing(true)
      try {
        const result = await window.electronAPI.previewBuildChanges(serverId, {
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
        if (!options?.keepPrevious) setOpened(true)
      } catch (error: unknown) {
        if (requestId !== previewRequest.current) return
        const message = error instanceof Error ? error.message : 'Preview failed'
        setPreviewError(message)
      } finally {
        if (requestId === previewRequest.current) setIsPreviewing(false)
      }
    },
    [
      ignoreTrailingWhitespace,
      outDir,
      serverId,
      propagateToPluginFolders,
      buildTarget,
      discordSrv,
      mcTebexSubdomain,
      voteSites,
      includeTestSite,
      setValidationError,
    ]
  )

  const handleIgnoreTrailingWhitespaceChange = useCallback(
    (checked: boolean) => {
      setIgnoreTrailingWhitespace(checked)
      void handlePreview({ ignoreTrailingWhitespace: checked, keepPrevious: true })
    },
    [handlePreview]
  )

  const selectPreviewChanges = useCallback(() => {
    if (!previewResult?.success || !previewResult.plugins) return
    const next = applyPreviewToSelection(
      {
        plugins: pluginOptions,
        ceFiles: ceFileSelection,
        guideBooks: guideBookSelection,
        ecoreFiles: ecoreFileSelection,
        crazyCratesFiles: crazyCratesFileSelection,
      },
      previewResult.plugins,
      CE_FILES.map((file) => file.id),
      GUIDE_BOOKS.map((book) => book.filename),
      ECORE_FILES.map((file) => file.id),
      crazyCratesFileIds
    )
    setPluginOptions(next.plugins as Record<BuildPluginId, PluginOption>)
    setCeFileSelection(next.ceFiles as Record<CeFileId, boolean>)
    setGuideBookSelection(next.guideBooks as Record<GuideBookFilename, boolean>)
    setEcoreFileSelection(next.ecoreFiles as Record<EcoreFileId, boolean>)
    setCrazyCratesFileSelection(next.crazyCratesFiles)
    setOpened(false)
  }, [
    previewResult,
    pluginOptions,
    ceFileSelection,
    guideBookSelection,
    ecoreFileSelection,
    crazyCratesFileIds,
    crazyCratesFileSelection,
    setPluginOptions,
    setCeFileSelection,
    setGuideBookSelection,
    setEcoreFileSelection,
    setCrazyCratesFileSelection,
  ])

  const loadFileDiff = useCallback(
    async (relativePath: string) => {
      const previewId = previewResult?.previewId
      if (!previewId) return { error: 'That preview expired. Run preview again.' }
      const result = await window.electronAPI.previewBuildFileDiff(
        previewId,
        relativePath,
        ignoreTrailingWhitespace
      )
      if (!result.success || !result.unifiedDiff) {
        return { error: result.error || 'Could not load the diff' }
      }
      return { unifiedDiff: result.unifiedDiff }
    },
    [previewResult?.previewId, ignoreTrailingWhitespace]
  )

  const closePreview = useCallback(() => setOpened(false), [])
  const openPreview = useCallback(() => setOpened(true), [])

  return {
    isPreviewing,
    ignoreTrailingWhitespace,
    handleIgnoreTrailingWhitespaceChange,
    previewResult,
    previewError,
    opened,
    closePreview,
    openPreview,
    handlePreview,
    selectPreviewChanges,
    loadFileDiff,
  }
}
