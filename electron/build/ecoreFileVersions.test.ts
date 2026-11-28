import fs from 'fs'
import os from 'os'
import path from 'path'
import { describe, expect, it } from 'vitest'
import { ECORE_FILES } from '../shared/ecoreFileCatalog'
import type { ServerProfile } from '../types'
import { ECORE_FILE_IDS, planEcoreFileEmit, writePlannedEcoreFiles } from './ecoreFileVersions'

function profileWithEcore(shared: number, own?: Record<string, number>): ServerProfile {
  return {
    generatorVersions: { explorationcore: shared },
    ...(own ? { ecoreFileVersions: { ...own } } : {}),
  } as ServerProfile
}

describe('ExplorationCore file versions', () => {
  it('keeps the catalog ids aligned with the emit ids', () => {
    expect(ECORE_FILES.map((file) => file.id)).toEqual([...ECORE_FILE_IDS])
    expect([...ECORE_FILE_IDS]).toEqual([
      'config',
      'guides',
      'totals',
      'location-index',
      'structure-counters',
      'milestones',
      'detection-sites',
      'activation-sites',
    ])
  })

  it('falls back to the shared ExplorationCore serial until a file has its own', () => {
    const profile = profileWithEcore(4)
    const plan = planEcoreFileEmit(profile, ['milestones'], false)
    expect(plan).toEqual({ versions: { milestones: 5 } })
    expect(profile.generatorVersions?.explorationcore).toBe(4)
    expect(profile.ecoreFileVersions).toEqual({ milestones: 5 })
  })

  it('starts activation sites at 1 instead of the shared serial', () => {
    const profile = profileWithEcore(4)
    const plan = planEcoreFileEmit(profile, ['activation-sites'], false)
    expect(plan).toEqual({ versions: { 'activation-sites': 1 } })
    expect(profile.generatorVersions?.explorationcore).toBe(4)
    expect(profile.ecoreFileVersions).toEqual({ 'activation-sites': 1 })

    const again = planEcoreFileEmit(profile, ['activation-sites'], false)
    expect(again).toEqual({ versions: { 'activation-sites': 2 } })
    expect(profile.ecoreFileVersions).toEqual({ 'activation-sites': 2 })

    const trial = profileWithEcore(4)
    expect(planEcoreFileEmit(trial, ['activation-sites'], true)).toEqual({
      versions: { 'activation-sites': 1 },
    })
    expect(trial.ecoreFileVersions).toBeUndefined()
    expect(trial.generatorVersions?.explorationcore).toBe(4)
  })

  it('uses a file serial on its own once one is stored', () => {
    const profile = profileWithEcore(4, { milestones: 5 })
    const plan = planEcoreFileEmit(profile, ['milestones'], false)
    expect(plan).toEqual({ versions: { milestones: 6 } })
    expect(profile.generatorVersions?.explorationcore).toBe(4)
    expect(profile.ecoreFileVersions?.milestones).toBe(6)
  })

  it('does not bump or save during a test build', () => {
    const profile = profileWithEcore(4, { totals: 2 })
    const plan = planEcoreFileEmit(profile, ['totals'], true)
    expect(plan).toEqual({ versions: { totals: 2 } })
    expect(profile.ecoreFileVersions).toEqual({ totals: 2 })
    expect(profile.generatorVersions?.explorationcore).toBe(4)

    const fresh = profileWithEcore(4)
    expect(planEcoreFileEmit(fresh, ['config'], true)).toEqual({ versions: { config: 4 } })
    expect(fresh.ecoreFileVersions).toBeUndefined()
  })

  it('rejects an empty selection without changing stored serials', () => {
    const profile = profileWithEcore(4, { config: 2 })
    expect(planEcoreFileEmit(profile, [], false)).toEqual({
      error: 'ExplorationCore requires at least one file',
    })
    expect(profile.ecoreFileVersions).toEqual({ config: 2 })
    expect(profile.generatorVersions?.explorationcore).toBe(4)
  })

  it('writes only the selected file at the next serial', () => {
    const profile = profileWithEcore(4)
    const plan = planEcoreFileEmit(profile, ['location-index'], false)
    expect('versions' in plan).toBe(true)
    if (!('versions' in plan)) return

    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ecore-files-'))
    const buildDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ecore-files-build-'))
    writePlannedEcoreFiles({
      versions: plan.versions,
      bodies: { 'location-index': 'locations:\n' },
      serverNameSanitized: 'charidh',
      buildDir,
      outDir,
      propagate: false,
      profileId: 'server-1',
      buildId: 'build-1',
      generatedAt: '2026-10-30T00:00:00.000Z',
    })

    const written = fs.readdirSync(outDir)
    expect(written).toEqual(['charidh-explorationcore-location-index.yml'])
    const body = fs.readFileSync(path.join(outDir, written[0]), 'utf-8')
    expect(body).toContain('generator-version=005')
    expect(body).toContain('plugin=explorationcore')
    expect(body).toContain('locations:')
    expect(profile.generatorVersions?.explorationcore).toBe(4)
  })
})
