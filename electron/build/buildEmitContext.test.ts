import { describe, it, expect, vi } from 'vitest'
import type { ServerProfile } from '../types'

vi.mock('./buildSession', () => ({
  createBuildSession: () => ({
    itemIndex: [],
    itemIndexWarnings: [],
    dropTableLibrary: [],
    milestoneLibrary: [],
  }),
}))

import { createBuildEmitContext } from './buildEmitContext'

function minimalProfile(versions: ServerProfile['generatorVersions'] = {}): ServerProfile {
  return {
    id: 'srv-1',
    name: 'Test',
    sources: {},
    regions: [],
    build: { buildTarget: 'next', outputDirectory: '' },
    generatorVersions: versions,
    onboarding: {
      startRegionId: 'start',
      teleport: { world: 'world', x: 0, z: 0 },
    },
  }
}

describe('createBuildEmitContext', () => {
  it('bumps generator version on normal build', () => {
    const profile = minimalProfile({ aa: 2 })
    const ctx = createBuildEmitContext({
      serverId: 'srv-1',
      buildId: 'build-1',
      profile,
      inputs: { outDir: '/tmp/out' },
      serverNameSanitized: 'test',
      configServerName: 'Test',
      buildTarget: 'next',
      testBuild: false,
      headerStampNote: undefined,
      propagate: false,
      timestamp: '2026-01-01T00:00:00.000Z',
    })
    expect(ctx.versionForEmit('aa')).toBe(3)
    ctx.persistGeneratorVersion('aa', 3)
    expect(profile.generatorVersions?.aa).toBe(3)
  })

  it('does not bump on test build', () => {
    const profile = minimalProfile({ tab: 4 })
    const ctx = createBuildEmitContext({
      serverId: 'srv-1',
      buildId: 'build-1',
      profile,
      inputs: { outDir: '/tmp/out' },
      serverNameSanitized: 'test',
      configServerName: 'Test',
      buildTarget: 'next',
      testBuild: true,
      headerStampNote: 'smoke',
      propagate: false,
      timestamp: '2026-01-01T00:00:00.000Z',
    })
    expect(ctx.versionForEmit('tab')).toBe(4)
    ctx.persistGeneratorVersion('tab', 4)
    expect(profile.generatorVersions?.tab).toBe(4)
    expect(ctx.buildContextBase.testEmit).toBe(true)
    expect(ctx.regenerate).toBe(false)
  })

  it('reprints the stored serial on regenerate and keeps a normal header', () => {
    const profile = minimalProfile({ aa: 6 })
    const ctx = createBuildEmitContext({
      serverId: 'srv-1',
      buildId: 'build-1',
      profile,
      inputs: { outDir: '/tmp/out' },
      serverNameSanitized: 'test',
      configServerName: 'Test',
      buildTarget: 'next',
      testBuild: false,
      regenerate: true,
      headerStampNote: 'reprint',
      propagate: false,
      timestamp: '2026-01-01T00:00:00.000Z',
    })
    expect(ctx.versionForEmit('aa')).toBe(6)
    ctx.persistGeneratorVersion('aa', 6)
    expect(profile.generatorVersions?.aa).toBe(6)
    expect(ctx.regenerate).toBe(true)
    expect(ctx.reuseStoredVersion).toBe(true)
    expect(ctx.buildContextBase.testEmit).toBe(false)
    expect(ctx.buildContextBase.reuseStoredVersion).toBe(true)
  })

  it('lets a test build win when both flags are set', () => {
    const profile = minimalProfile({ aa: 6 })
    const ctx = createBuildEmitContext({
      serverId: 'srv-1',
      buildId: 'build-1',
      profile,
      inputs: { outDir: '/tmp/out' },
      serverNameSanitized: 'test',
      configServerName: 'Test',
      buildTarget: 'next',
      testBuild: true,
      regenerate: true,
      headerStampNote: undefined,
      propagate: false,
      timestamp: '2026-01-01T00:00:00.000Z',
    })
    expect(ctx.regenerate).toBe(false)
    expect(ctx.reuseStoredVersion).toBe(true)
    expect(ctx.buildContextBase.testEmit).toBe(true)
    expect(ctx.versionForEmit('aa')).toBe(6)
  })
})
