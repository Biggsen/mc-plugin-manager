import fs from 'fs'
import os from 'os'
import path from 'path'
import { describe, expect, it } from 'vitest'
import { crazyCratesCrateFileId } from '../shared/crazyCratesFileCatalog'
import type { ServerProfile } from '../types'
import {
  crazyCratesFlatName,
  planCrazyCratesFileEmit,
  writePlannedCrazyCratesFiles,
} from './crazyCratesFileVersions'

const available = ['config', crazyCratesCrateFileId('HeartCrate'), crazyCratesCrateFileId('RegionCrate')]

function profileWithCrates(shared: number, own?: Record<string, number>): ServerProfile {
  return {
    generatorVersions: { crazycrates: shared },
    ...(own ? { crazyCratesFileVersions: { ...own } } : {}),
  } as ServerProfile
}

describe('CrazyCrates file versions', () => {
  it('falls back to the shared CrazyCrates serial until a file has its own', () => {
    const profile = profileWithCrates(1)
    const heart = crazyCratesCrateFileId('HeartCrate')
    const plan = planCrazyCratesFileEmit(profile, [heart], available, false)
    expect(plan).toEqual({ versions: { [heart]: 2 } })
    expect(profile.generatorVersions?.crazycrates).toBe(1)
    expect(profile.crazyCratesFileVersions).toEqual({ [heart]: 2 })
  })

  it('uses a file serial on its own once one is stored', () => {
    const profile = profileWithCrates(1, { config: 2 })
    const plan = planCrazyCratesFileEmit(profile, ['config'], available, false)
    expect(plan).toEqual({ versions: { config: 3 } })
    expect(profile.generatorVersions?.crazycrates).toBe(1)
    expect(profile.crazyCratesFileVersions?.config).toBe(3)
  })

  it('does not bump or save during a test build', () => {
    const heart = crazyCratesCrateFileId('HeartCrate')
    const profile = profileWithCrates(1, { [heart]: 4 })
    const plan = planCrazyCratesFileEmit(profile, [heart], available, true)
    expect(plan).toEqual({ versions: { [heart]: 4 } })
    expect(profile.crazyCratesFileVersions).toEqual({ [heart]: 4 })

    const fresh = profileWithCrates(1)
    expect(planCrazyCratesFileEmit(fresh, ['config'], available, true)).toEqual({ versions: { config: 1 } })
    expect(fresh.crazyCratesFileVersions).toBeUndefined()
  })

  it('ignores a crate that this server does not emit', () => {
    const profile = profileWithCrates(1)
    const plan = planCrazyCratesFileEmit(profile, [crazyCratesCrateFileId('GoneCrate'), 'config'], available, false)
    expect(plan).toEqual({ versions: { config: 2 } })
  })

  it('rejects an empty selection without changing stored serials', () => {
    const profile = profileWithCrates(1, { config: 2 })
    expect(planCrazyCratesFileEmit(profile, [], available, false)).toEqual({
      error: 'CrazyCrates requires at least one file',
    })
    expect(profile.crazyCratesFileVersions).toEqual({ config: 2 })
    expect(profile.generatorVersions?.crazycrates).toBe(1)
  })

  it('writes only the selected crate at the next serial', () => {
    const profile = profileWithCrates(1)
    const heart = crazyCratesCrateFileId('HeartCrate')
    const plan = planCrazyCratesFileEmit(profile, [heart], available, false)
    expect('versions' in plan).toBe(true)
    if (!('versions' in plan)) return

    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'crazycrates-files-'))
    const buildDir = fs.mkdtempSync(path.join(os.tmpdir(), 'crazycrates-files-build-'))
    writePlannedCrazyCratesFiles({
      versions: plan.versions,
      bodies: { [heart]: 'Crate:\n  Name: Heart\n' },
      serverNameSanitized: 'charidh',
      buildDir,
      outDir,
      propagate: true,
      profileId: 'server-1',
      buildId: 'build-1',
      generatedAt: '2026-11-09T00:00:00.000Z',
    })

    const written = fs.readFileSync(path.join(outDir, 'CrazyCrates', 'crates', 'HeartCrate.yml'), 'utf-8')
    expect(fs.existsSync(path.join(outDir, 'CrazyCrates', 'config.yml'))).toBe(false)
    expect(written).toContain('generator-version=002')
    expect(written).toContain('plugin=crazycrates')
    expect(written).toContain('Name: Heart')
    expect(fs.existsSync(path.join(buildDir, crazyCratesFlatName('charidh', heart)))).toBe(true)
    expect(profile.generatorVersions?.crazycrates).toBe(1)
  })
})
