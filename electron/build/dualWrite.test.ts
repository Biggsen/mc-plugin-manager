import { describe, it, expect } from 'vitest'
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from 'fs'
import { join } from 'path'
import { tmpdir } from 'os'
import { writeTextDual, copyFileDual } from './dualWrite'

describe('dualWrite', () => {
  it('writeTextDual writes flat to outDir and always to buildDir when not propagating', () => {
    const outDir = mkdtempSync(join(tmpdir(), 'dual-out-'))
    const buildDir = mkdtempSync(join(tmpdir(), 'dual-build-'))
    writeTextDual({
      content: 'hello-yaml',
      flatName: 'server-tab-config.yml',
      buildDir,
      outDir,
      propagate: false,
      propagatedRelativePath: 'TAB/config.yml',
    })
    expect(readFileSync(join(outDir, 'server-tab-config.yml'), 'utf-8')).toBe('hello-yaml')
    expect(readFileSync(join(buildDir, 'server-tab-config.yml'), 'utf-8')).toBe('hello-yaml')
    expect(existsSync(join(outDir, 'TAB', 'config.yml'))).toBe(false)
  })

  it('writeTextDual writes propagated path under outDir and flat copy under buildDir', () => {
    const outDir = mkdtempSync(join(tmpdir(), 'dual-out-'))
    const buildDir = mkdtempSync(join(tmpdir(), 'dual-build-'))
    writeTextDual({
      content: 'propagated-body',
      flatName: 'server-tab-config.yml',
      buildDir,
      outDir,
      propagate: true,
      propagatedRelativePath: 'TAB/config.yml',
    })
    expect(readFileSync(join(outDir, 'TAB', 'config.yml'), 'utf-8')).toBe('propagated-body')
    expect(readFileSync(join(buildDir, 'server-tab-config.yml'), 'utf-8')).toBe('propagated-body')
    expect(existsSync(join(outDir, 'server-tab-config.yml'))).toBe(false)
  })

  it('copyFileDual copies flat to outDir and buildDir when not propagating', () => {
    const srcDir = mkdtempSync(join(tmpdir(), 'dual-src-'))
    const outDir = mkdtempSync(join(tmpdir(), 'dual-out-'))
    const buildDir = mkdtempSync(join(tmpdir(), 'dual-build-'))
    const srcPath = join(srcDir, 'source.bin')
    writeFileSync(srcPath, 'binary-payload')
    copyFileDual({
      srcPath,
      flatName: 'server-luckperms-export.gz',
      buildDir,
      outDir,
      propagate: false,
      propagatedRelativePath: 'LuckPerms/export.gz',
    })
    expect(readFileSync(join(outDir, 'server-luckperms-export.gz'))).toEqual(
      readFileSync(srcPath)
    )
    expect(readFileSync(join(buildDir, 'server-luckperms-export.gz'))).toEqual(
      readFileSync(srcPath)
    )
    expect(existsSync(join(outDir, 'LuckPerms', 'export.gz'))).toBe(false)
  })

  it('copyFileDual copies to propagated path and flat buildDir artifact', () => {
    const srcDir = mkdtempSync(join(tmpdir(), 'dual-src-'))
    const outDir = mkdtempSync(join(tmpdir(), 'dual-out-'))
    const buildDir = mkdtempSync(join(tmpdir(), 'dual-build-'))
    const srcPath = join(srcDir, 'source.bin')
    writeFileSync(srcPath, 'propagated-copy')
    copyFileDual({
      srcPath,
      flatName: 'server-luckperms-export.gz',
      buildDir,
      outDir,
      propagate: true,
      propagatedRelativePath: 'LuckPerms/export.gz',
    })
    expect(readFileSync(join(outDir, 'LuckPerms', 'export.gz'))).toEqual(readFileSync(srcPath))
    expect(readFileSync(join(buildDir, 'server-luckperms-export.gz'))).toEqual(readFileSync(srcPath))
    expect(existsSync(join(outDir, 'server-luckperms-export.gz'))).toBe(false)
  })
})
