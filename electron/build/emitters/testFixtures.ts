import { vi } from 'vitest'
import { createBuildEmitContext } from '../buildEmitContext'
import type { BuildEmitContext } from '../buildEmitContext'
import type { BuildHandlerInputs } from '../buildHandlerInputs'
import type { ServerProfile } from '../../types'

vi.mock('../buildSession', () => ({
  createBuildSession: () => ({
    itemIndex: [],
    itemIndexWarnings: [],
    dropTableLibrary: [],
    milestoneLibrary: [],
  }),
}))

export function minimalProfile(overrides: Partial<ServerProfile> = {}): ServerProfile {
  return {
    id: 'srv-1',
    name: 'Test Server',
    sources: {},
    regions: [],
    build: { buildTarget: 'next', outputDirectory: '' },
    onboarding: {
      startRegionId: 'start',
      teleport: { world: 'world', x: 0, z: 0 },
    },
    ...overrides,
  }
}

export function testEmitContext(args: {
  profile?: ServerProfile
  inputs?: Partial<BuildHandlerInputs>
  propagate?: boolean
}): BuildEmitContext {
  const profile = args.profile ?? minimalProfile()
  const inputs: BuildHandlerInputs = {
    outDir: '/tmp/unused-out',
    ...args.inputs,
  }
  return createBuildEmitContext({
    serverId: profile.id,
    buildId: 'build-test-1',
    profile,
    inputs,
    serverNameSanitized: 'test-server',
    configServerName: 'Test Server',
    buildTarget: 'next',
    testBuild: false,
    headerStampNote: undefined,
    propagate: args.propagate ?? false,
    timestamp: '2026-01-01T00:00:00.000Z',
  })
}
