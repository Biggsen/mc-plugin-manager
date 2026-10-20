import { useEffect, useRef, useState } from 'react'
import type { OutputPathPreset, ServerProfile } from '../../types'
import {
  saveOutputPathPresets,
  takeClaimedOutputPathPresets,
} from './buildScreenConstants'

export interface UseServerBuildOutputOptions {
  server: ServerProfile
  onServerUpdate?: (server: ServerProfile) => void
}

type ClaimTask = {
  claimed: OutputPathPreset[]
  persist: Promise<ServerProfile | null>
}

const claimTasks = new Map<string, ClaimTask>()

function startOutputPresetClaim(
  serverId: string,
  serverName: string,
  currentOutputDirectory: string | undefined
): ClaimTask {
  const existing = claimTasks.get(serverId)
  if (existing) return existing
  const { claimed, previousGlobal } = takeClaimedOutputPathPresets(
    serverName,
    currentOutputDirectory
  )
  const persist = window.electronAPI
    .updateServerBuildOutput(serverId, { outputPathPresets: claimed })
    .then((updated) => {
      if (!updated) {
        saveOutputPathPresets(previousGlobal)
        claimTasks.delete(serverId)
        return null
      }
      return updated
    })
    .catch((error: unknown) => {
      saveOutputPathPresets(previousGlobal)
      claimTasks.delete(serverId)
      throw error
    })
  const task: ClaimTask = { claimed, persist }
  claimTasks.set(serverId, task)
  return task
}

function sortPresets(presets: OutputPathPreset[]): OutputPathPreset[] {
  return [...presets].sort((a, b) => Date.parse(b.lastUsedAt) - Date.parse(a.lastUsedAt))
}

function resolvePropagate(preset: OutputPathPreset | undefined, fallback: boolean): boolean {
  return typeof preset?.propagateToPluginFolders === 'boolean'
    ? preset.propagateToPluginFolders
    : fallback
}

function propagateForServer(server: ServerProfile): boolean {
  const fallback = Boolean(server.build?.propagateToPluginFolders)
  const active = server.build?.outputPathPresets?.find(
    (preset) => preset.path === (server.build?.outputDirectory || '')
  )
  return resolvePropagate(active, fallback)
}

export function useServerBuildOutput({ server, onServerUpdate }: UseServerBuildOutputOptions) {
  const [outDir, setOutDir] = useState(server.build?.outputDirectory || '')
  const [propagateToPluginFolders, setPropagateFlag] = useState(() => propagateForServer(server))
  const [presets, setPresets] = useState<OutputPathPreset[]>(
    () => server.build?.outputPathPresets ?? []
  )
  const [openFolderError, setOpenFolderError] = useState<string | null>(null)
  const [migrationFailed, setMigrationFailed] = useState(false)
  const onServerUpdateRef = useRef(onServerUpdate)
  onServerUpdateRef.current = onServerUpdate
  const writeSeq = useRef(0)
  const backfillServerId = useRef('')

  useEffect(() => {
    setMigrationFailed(false)
  }, [server.id])

  useEffect(() => {
    setOutDir(server.build?.outputDirectory || '')
    setPropagateFlag(propagateForServer(server))
    if (server.build?.outputPathPresets) {
      setPresets(server.build.outputPathPresets)
    }
  }, [
    server.id,
    server.build?.outputDirectory,
    server.build?.propagateToPluginFolders,
    server.build?.outputPathPresets,
  ])

  useEffect(() => {
    if (server.build?.outputPathPresets) return
    let cancelled = false
    const seq = ++writeSeq.current
    const task = startOutputPresetClaim(server.id, server.name, server.build?.outputDirectory)
    setPresets(task.claimed)
    void task.persist
      .then((updated) => {
        if (!cancelled && updated && seq === writeSeq.current) {
          onServerUpdateRef.current?.(updated)
        }
      })
      .catch((error: unknown) => {
        console.error('Failed to save output path presets', error)
        if (!cancelled && seq === writeSeq.current) {
          setPresets([])
          setMigrationFailed(true)
        }
      })
    return () => {
      cancelled = true
    }
  }, [server.id, server.name, server.build?.outputDirectory, server.build?.outputPathPresets])

  useEffect(() => {
    setOpenFolderError(null)
  }, [outDir])

  async function persist(partial: {
    outputDirectory?: string
    propagateToPluginFolders?: boolean
    outputPathPresets?: OutputPathPreset[]
  }) {
    const seq = ++writeSeq.current
    const updated = await window.electronAPI.updateServerBuildOutput(server.id, partial)
    if (updated && seq === writeSeq.current) {
      onServerUpdateRef.current?.(updated)
    }
    return updated
  }

  useEffect(() => {
    const stored = server.build?.outputPathPresets
    if (!stored?.length) return
    const fallback = Boolean(server.build?.propagateToPluginFolders)
    const missing = stored.some((preset) => typeof preset.propagateToPluginFolders !== 'boolean')
    if (!missing || backfillServerId.current === server.id) return
    backfillServerId.current = server.id
    const next = stored.map((preset) =>
      typeof preset.propagateToPluginFolders === 'boolean'
        ? preset
        : { ...preset, propagateToPluginFolders: fallback }
    )
    void persist({ outputPathPresets: next })
  }, [server.id, server.build?.outputPathPresets, server.build?.propagateToPluginFolders])

  async function selectOutputDirectory(path: string) {
    const normalizedPath = path.trim()
    if (!normalizedPath) return
    const existing = presets.find((preset) => preset.path === normalizedPath)
    if (!existing) return
    const now = new Date().toISOString()
    const propagate = resolvePropagate(existing, propagateToPluginFolders)
    const next = sortPresets(
      presets.map((preset) =>
        preset.path === normalizedPath
          ? { ...preset, lastUsedAt: now, propagateToPluginFolders: propagate }
          : preset
      )
    )
    setPresets(next)
    setOutDir(normalizedPath)
    setPropagateFlag(propagate)
    await persist({
      outputDirectory: normalizedPath,
      outputPathPresets: next,
      propagateToPluginFolders: propagate,
    })
  }

  async function upsertPreset(path: string, name?: string) {
    const normalizedPath = path.trim()
    if (!normalizedPath) return
    const now = new Date().toISOString()
    const existing = presets.find((preset) => preset.path === normalizedPath)
    const trimmedName = name?.trim()
    const resolvedName = trimmedName || existing?.name?.trim()
    const propagate = resolvePropagate(existing, propagateToPluginFolders)
    const entry: OutputPathPreset = {
      path: normalizedPath,
      lastUsedAt: now,
      propagateToPluginFolders: propagate,
      ...(resolvedName ? { name: resolvedName } : {}),
    }
    const next = sortPresets([
      entry,
      ...presets.filter((preset) => preset.path !== normalizedPath),
    ])
    setPresets(next)
    setOutDir(normalizedPath)
    setPropagateFlag(propagate)
    await persist({
      outputDirectory: normalizedPath,
      outputPathPresets: next,
      propagateToPluginFolders: propagate,
    })
  }

  async function removePreset(path: string) {
    const next = presets.filter((preset) => preset.path !== path)
    setPresets(next)
    const clearActive = outDir === path
    if (clearActive) setOutDir('')
    await persist({
      outputPathPresets: next,
      ...(clearActive ? { outputDirectory: '' } : {}),
    })
  }

  async function updatePropagate(next: boolean) {
    setPropagateFlag(next)
    const active = outDir.trim()
    const nextPresets = active
      ? presets.map((preset) =>
          preset.path === active ? { ...preset, propagateToPluginFolders: next } : preset
        )
      : presets
    if (active) setPresets(nextPresets)
    await persist({
      propagateToPluginFolders: next,
      ...(active ? { outputPathPresets: nextPresets } : {}),
    })
  }

  async function browseOutputDirectory() {
    const path = await window.electronAPI.showOutputDialog()
    if (path) await upsertPreset(path)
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

  return {
    outDir,
    presets,
    savedOutputPaths: presets,
    propagateToPluginFolders,
    setPropagateToPluginFolders: updatePropagate,
    selectOutputDirectory,
    upsertPreset,
    removePreset,
    browseOutputDirectory,
    handleOpenOutputFolder,
    openFolderError,
    setOpenFolderError,
    outputPresetsReady: Array.isArray(server.build?.outputPathPresets) || migrationFailed,
  }
}
