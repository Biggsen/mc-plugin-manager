import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mkdtempSync, readFileSync, existsSync, writeFileSync } from 'fs'
import { join } from 'path'
import { tmpdir } from 'os'

const getLuckPermsBundledExportPath = vi.fn()
const ensureBuildDirectory = vi.fn()

vi.mock('../utils/luckPermsBundledExport', () => ({
  LUCKPERMS_BUNDLED_EXPORT_FILENAME: 'perms-exploration.json.gz',
  getLuckPermsBundledExportPath: () => getLuckPermsBundledExportPath(),
}))

vi.mock('../storage', () => ({
  ensureBuildDirectory: (...args: unknown[]) => ensureBuildDirectory(...args),
}))

import { emitLuckPermsCopy } from './emitters/luckPermsEmitter'
import { testEmitContext } from './emitters/testFixtures'
import { LUCKPERMS_BUNDLED_EXPORT_FILENAME } from '../utils/luckPermsBundledExport'

describe('emitLuckPermsCopy', () => {
  let outDir: string
  let buildDir: string
  let bundledPath: string

  beforeEach(() => {
    const srcDir = mkdtempSync(join(tmpdir(), 'lp-src-'))
    bundledPath = join(srcDir, LUCKPERMS_BUNDLED_EXPORT_FILENAME)
    writeFileSync(bundledPath, 'luckperms-export-bytes')
    getLuckPermsBundledExportPath.mockReturnValue(bundledPath)
    outDir = mkdtempSync(join(tmpdir(), 'lp-out-'))
    buildDir = mkdtempSync(join(tmpdir(), 'lp-build-'))
    ensureBuildDirectory.mockReturnValue(buildDir)
  })

  it('writes flat artifacts under outDir and buildDir when not propagating', () => {
    const ctx = testEmitContext({ inputs: { outDir }, propagate: false })
    const result = emitLuckPermsCopy(ctx)
    expect(result.success).toBe(true)
    const flatName = `test-server-luckperms-${LUCKPERMS_BUNDLED_EXPORT_FILENAME}`
    const outFlat = join(outDir, flatName)
    const buildFlat = join(buildDir, flatName)
    expect(existsSync(outFlat)).toBe(true)
    expect(existsSync(buildFlat)).toBe(true)
    expect(readFileSync(outFlat, 'utf-8')).toBe('luckperms-export-bytes')
    expect(readFileSync(buildFlat, 'utf-8')).toBe('luckperms-export-bytes')
    expect(existsSync(join(outDir, 'LuckPerms', LUCKPERMS_BUNDLED_EXPORT_FILENAME))).toBe(false)
    expect(ctx.profile.generatorVersions?.luckperms).toBe(1)
    expect(ensureBuildDirectory).toHaveBeenCalledWith('srv-1', 'build-test-1')
  })

  it('writes under LuckPerms plugin folder when propagating', () => {
    const ctx = testEmitContext({ inputs: { outDir }, propagate: true })
    const result = emitLuckPermsCopy(ctx)
    expect(result.success).toBe(true)
    const propagated = join(outDir, 'LuckPerms', LUCKPERMS_BUNDLED_EXPORT_FILENAME)
    const flatName = `test-server-luckperms-${LUCKPERMS_BUNDLED_EXPORT_FILENAME}`
    expect(existsSync(propagated)).toBe(true)
    expect(readFileSync(propagated, 'utf-8')).toBe('luckperms-export-bytes')
    expect(existsSync(join(buildDir, flatName))).toBe(true)
    expect(existsSync(join(outDir, flatName))).toBe(false)
  })
})
