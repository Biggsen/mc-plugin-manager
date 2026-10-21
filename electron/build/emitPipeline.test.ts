import { describe, it, expect, vi } from 'vitest'

vi.mock('../storage', () => ({
  ensureBuildDirectory: vi.fn(() => '/tmp/mcpm-build-artifacts'),
}))

import { flatArtifactName, beginVersionedEmit, prependHeader } from './emitPipeline'
import type { BuildEmitContext } from './buildEmitContext'
import type { BuildSession } from './buildSession'

const emptyBuildSession: BuildSession = {
  itemIndex: [],
  itemIndexWarnings: [],
  dropTableLibrary: [],
  milestoneLibrary: [],
}

function minimalCtx(overrides: Partial<BuildEmitContext> = {}): BuildEmitContext {
  return {
    serverId: 'srv-1',
    buildId: 'build-1',
    profile: { id: 'srv-1', name: 'Test', sources: {} } as BuildEmitContext['profile'],
    inputs: { outDir: '/tmp/out', propagateToPluginFolders: false } as BuildEmitContext['inputs'],
    serverNameSanitized: 'test_server',
    configServerName: 'Test',
    buildTarget: 'next',
    testBuild: false,
    regenerate: false,
    reuseStoredVersion: false,
    headerStampNote: undefined,
    propagate: false,
    timestamp: '2026-05-22T12:00:00.000Z',
    buildSession: emptyBuildSession,
    versionForEmit: () => 3,
    persistGeneratorVersion: () => {},
    buildContextBase: {
      serverId: 'srv-1',
      buildId: 'build-1',
      serverNameSanitized: 'test_server',
      propagate: false,
    },
    ...overrides,
  }
}

describe('emitPipeline', () => {
  it('flatArtifactName prefixes sanitized server name', () => {
    expect(flatArtifactName(minimalCtx(), 'essentials-config.yml')).toBe(
      'test_server-essentials-config.yml'
    )
  })

  it('beginVersionedEmit builds header args from context', () => {
    const session = beginVersionedEmit(
      minimalCtx({ testBuild: true, headerStampNote: 'ship it' }),
      'essentials'
    )
    expect(session.nextVersion).toBe(3)
    expect(session.headerArgs).toMatchObject({
      plugin: 'essentials',
      profileId: 'srv-1',
      buildId: 'build-1',
      nextVersion: 3,
      testEmit: true,
      buildNote: 'ship it',
    })
  })

  it('prependHeader adds generator version line', () => {
    const session = beginVersionedEmit(minimalCtx(), 'griefprevention')
    const out = prependHeader(session, 'key: value\n')
    expect(out.startsWith('# mc-plugin-manager:')).toBe(true)
    expect(out).toContain('plugin=griefprevention')
    expect(out).toContain('key: value')
  })
})
