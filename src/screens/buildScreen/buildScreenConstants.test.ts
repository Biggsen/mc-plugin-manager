import { describe, it, expect, beforeEach, vi } from 'vitest'
import {
  getInitialPluginOptions,
  loadOutputPathPresets,
  saveOutputPathPresets,
  OUTPUT_PATH_PRESETS_KEY,
  BUILD_PLUGINS,
} from './buildScreenConstants'

describe('getInitialPluginOptions', () => {
  it('initializes every plugin as unchecked with empty path', () => {
    const opts = getInitialPluginOptions()
    expect(Object.keys(opts).length).toBe(BUILD_PLUGINS.length)
    for (const p of BUILD_PLUGINS) {
      expect(opts[p.id]).toEqual({ generate: false, path: '' })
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
})
