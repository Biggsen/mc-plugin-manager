import fs from 'fs'
import os from 'os'
import path from 'path'
import { describe, expect, it } from 'vitest'
import { CE_EVENT_FRAGMENT_BASENAMES } from '../ceGenerator'
import { CE_FILES } from '../shared/ceFileCatalog'
import type { ServerProfile } from '../types'
import { CE_FILE_IDS, planCeFileEmit, writePlannedCeFiles } from './ceFileVersions'

function profileWithCe(shared: number, own?: Record<string, number>): ServerProfile {
  return {
    generatorVersions: { ce: shared },
    ...(own ? { ceFileVersions: { ...own } } : {}),
  } as ServerProfile
}

describe('ConditionalEvents file versions', () => {
  it('keeps the catalog ids aligned with the emit ids', () => {
    expect(CE_FILES.map((file) => file.id)).toEqual([...CE_FILE_IDS])
    expect([...CE_FILE_IDS]).toEqual(['config', ...CE_EVENT_FRAGMENT_BASENAMES])
  })

  it('falls back to the shared ConditionalEvents serial until a file has its own', () => {
    const profile = profileWithCe(30)
    const plan = planCeFileEmit(profile, ['overworld-regions'], false)
    expect(plan).toEqual({ versions: { 'overworld-regions': 31 } })
    expect(profile.generatorVersions?.ce).toBe(30)
    expect(profile.ceFileVersions).toEqual({ 'overworld-regions': 31 })
  })

  it('uses a file serial on its own once one is stored', () => {
    const profile = profileWithCe(30, { 'overworld-regions': 5 })
    const plan = planCeFileEmit(profile, ['overworld-regions'], false)
    expect(plan).toEqual({ versions: { 'overworld-regions': 6 } })
    expect(profile.generatorVersions?.ce).toBe(30)
    expect(profile.ceFileVersions?.['overworld-regions']).toBe(6)
  })

  it('does not bump or save during a test build', () => {
    const profile = profileWithCe(30, { 'server-core': 5 })
    const plan = planCeFileEmit(profile, ['server-core'], true)
    expect(plan).toEqual({ versions: { 'server-core': 5 } })
    expect(profile.ceFileVersions).toEqual({ 'server-core': 5 })
    expect(profile.generatorVersions?.ce).toBe(30)

    const fresh = profileWithCe(30)
    expect(planCeFileEmit(fresh, ['config'], true)).toEqual({ versions: { config: 30 } })
    expect(fresh.ceFileVersions).toBeUndefined()
  })

  it('rejects an empty selection without changing stored serials', () => {
    const profile = profileWithCe(30, { config: 2 })
    expect(planCeFileEmit(profile, [], false)).toEqual({
      error: 'ConditionalEvents requires at least one file',
    })
    expect(profile.ceFileVersions).toEqual({ config: 2 })
    expect(profile.generatorVersions?.ce).toBe(30)
  })

  it('writes only the selected fragment at the next serial', () => {
    const profile = profileWithCe(30)
    const plan = planCeFileEmit(profile, ['overworld-regions'], false)
    expect('versions' in plan).toBe(true)
    if (!('versions' in plan)) return

    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ce-files-'))
    const buildDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ce-files-build-'))
    const fragments: Record<string, string> = {}
    for (const id of CE_FILE_IDS) {
      if (id !== 'config') fragments[id] = `Events:\n  ${id}: {}\n`
    }
    writePlannedCeFiles({
      versions: plan.versions,
      mainYaml: 'Config:\n  x: 1\n',
      fragments,
      serverNameSanitized: 'charidh',
      buildDir,
      outDir,
      propagate: false,
      profileId: 'server-1',
      buildId: 'build-1',
      generatedAt: '2026-10-16T00:00:00.000Z',
    })

    const written = fs.readdirSync(outDir)
    expect(written).toEqual(['charidh-ce-events-overworld-regions.yml'])
    const body = fs.readFileSync(path.join(outDir, written[0]), 'utf-8')
    expect(body).toContain('generator-version=031')
    expect(body).toContain('plugin=ce')
    expect(body).toContain('overworld-regions')
    expect(profile.generatorVersions?.ce).toBe(30)
  })
})
