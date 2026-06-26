import { describe, it, expect, beforeEach, vi } from 'vitest'
import {
  derivePresetNameFromPath,
  getInitialPluginOptions,
  getOutputPathPresetLabel,
  loadOutputPathPresets,
  saveOutputPathPresets,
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
})

describe('output path preset labels', () => {
  it('derives a short name from workspace plugin folders', () => {
    expect(
      derivePresetNameFromPath(
        'C:\\Users\\biggs\\AppData\\Roaming\\mc-server-manager\\data\\runs\\workspaces\\teledosi-1-21-11\\plugins'
      )
    ).toBe('teledosi-1-21-11')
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
