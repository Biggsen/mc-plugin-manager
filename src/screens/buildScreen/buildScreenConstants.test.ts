import { describe, it, expect, beforeEach, vi } from 'vitest'
import {
  claimOutputPathPresets,
  derivePresetNameFromPath,
  getInitialPluginOptions,
  getOutputPathPresetLabel,
  loadOutputPathPresets,
  saveOutputPathPresets,
  takeClaimedOutputPathPresets,
  OUTPUT_PATH_PRESETS_KEY,
  BUILD_PLUGINS,
} from './buildScreenConstants'

describe('getInitialPluginOptions', () => {
  it('initializes every plugin as unchecked', () => {
    const opts = getInitialPluginOptions()
    expect(Object.keys(opts).length).toBe(BUILD_PLUGINS.length)
    for (const p of BUILD_PLUGINS) {
      expect(opts[p.id]).toEqual({ generate: false })
    }
  })
})

describe('output path presets', () => {
  const store = new Map<string, string>()

  beforeEach(() => {
    store.clear()
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
      },
    })
  })

  it('round-trips presets sorted by lastUsedAt', () => {
    saveOutputPathPresets([
      { path: '/old', lastUsedAt: '2020-01-01T00:00:00.000Z' },
      { path: '/new', lastUsedAt: '2025-01-01T00:00:00.000Z' },
    ])
    expect(store.get(OUTPUT_PATH_PRESETS_KEY)).toBeTruthy()
    expect(loadOutputPathPresets().map((p) => p.path)).toEqual(['/new', '/old'])
  })

  it('ignores invalid stored entries', () => {
    store.set(OUTPUT_PATH_PRESETS_KEY, JSON.stringify([{ path: '' }, null, 1]))
    expect(loadOutputPathPresets()).toEqual([])
  })

  it('round-trips optional preset names', () => {
    saveOutputPathPresets([
      {
        path: '/server/plugins',
        lastUsedAt: '2025-01-01T00:00:00.000Z',
        name: 'Teledosi live',
      },
    ])
    expect(loadOutputPathPresets()[0]?.name).toBe('Teledosi live')
  })

  it('round-trips a per-preset propagate flag', () => {
    saveOutputPathPresets([
      {
        path: '/server/plugins',
        lastUsedAt: '2025-01-01T00:00:00.000Z',
        propagateToPluginFolders: true,
      },
    ])
    expect(loadOutputPathPresets()[0]?.propagateToPluginFolders).toBe(true)
  })

  it('claims only this server’s paths and drops them from the global list', () => {
    const charidhWorkspace =
      'C:\\Users\\biggs\\AppData\\Roaming\\mc-server-manager\\data\\runs\\workspaces\\charidh-next-26-2\\plugins'
    const charidhPlugins =
      'C:\\Users\\biggs\\Downloads\\Minecraft\\My Servers\\Charidh Server\\plugins next'
    const teledosiWorkspace =
      'C:\\Users\\biggs\\AppData\\Roaming\\mc-server-manager\\data\\runs\\workspaces\\teledosi-next-26-2\\plugins'
    const lowothraWorkspace =
      'C:\\Users\\biggs\\AppData\\Roaming\\mc-server-manager\\data\\runs\\workspaces\\lowothra-next-26-2\\plugins'
    saveOutputPathPresets([
      { path: charidhWorkspace, lastUsedAt: '2026-04-01T00:00:00.000Z', name: 'Charidh Next 26.2' },
      { path: teledosiWorkspace, lastUsedAt: '2026-03-01T00:00:00.000Z', name: 'Teledosi Next 26.2' },
      { path: lowothraWorkspace, lastUsedAt: '2026-02-01T00:00:00.000Z', name: 'Lowothra Next 26.2' },
      { path: charidhPlugins, lastUsedAt: '2026-01-01T00:00:00.000Z', name: 'Charidh Plugins' },
    ])

    const { claimed } = takeClaimedOutputPathPresets('Charidh Next 26.2', charidhWorkspace)

    expect(claimed.map((preset) => preset.path)).toEqual([charidhWorkspace, charidhPlugins])
    expect(claimed.map((preset) => preset.path)).not.toContain(teledosiWorkspace)
    expect(loadOutputPathPresets().map((preset) => preset.path)).toEqual([
      teledosiWorkspace,
      lowothraWorkspace,
    ])
  })
})

describe('output path preset labels', () => {
  it('derives a short name from workspace plugin folders', () => {
    expect(
      derivePresetNameFromPath(
        'C:\\Users\\biggs\\AppData\\Roaming\\mc-server-manager\\data\\runs\\workspaces\\teledosi-1-21-11\\plugins'
      )
    ).toBe('teledosi-1-21-11')
  })

  it('keeps the current output directory even when the name does not match', () => {
    const current = 'D:\\servers\\charidh\\plugins'
    const other = 'D:\\servers\\teledosi\\plugins'
    const { claimed, remaining } = claimOutputPathPresets('Charidh Next 26.2', current, [
      { path: other, lastUsedAt: '2026-01-01T00:00:00.000Z', name: 'Teledosi Next 26.2' },
    ])
    expect(claimed.map((preset) => preset.path)).toEqual([current])
    expect(remaining.map((preset) => preset.path)).toEqual([other])
  })

  it('keeps a preset propagate flag when claiming', () => {
    const { claimed } = claimOutputPathPresets('Charidh Next 26.2', '/charidh/plugins', [
      {
        path: '/charidh/plugins',
        lastUsedAt: '2026-01-01T00:00:00.000Z',
        name: 'Charidh',
        propagateToPluginFolders: true,
      },
    ])
    expect(claimed[0]?.propagateToPluginFolders).toBe(true)
  })

  it('prefers a custom name when set', () => {
    expect(
      getOutputPathPresetLabel({
        path: '/long/path/plugins',
        lastUsedAt: '2025-01-01T00:00:00.000Z',
        name: 'Charidh · downloads',
      })
    ).toBe('Charidh · downloads')
  })
})
