import fs from 'fs'
import os from 'os'
import path from 'path'
import { afterEach, describe, expect, it } from 'vitest'
import { prependGeneratorVersionHeader } from '../utils/generatorVersionHeader'
import { diffPlannedFiles, previewOutputRelative, unifiedDiffForPlannedFile } from './previewCompare'

const dirs: string[] = []

function tempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'preview-compare-'))
  dirs.push(dir)
  return dir
}

afterEach(() => {
  for (const dir of dirs.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

const header = {
  plugin: 'aa' as const,
  profileId: 'srv',
  buildId: 'build-1',
  nextVersion: 4,
  generatedAt: '2026-01-01T00:00:00.000Z',
}

describe('previewOutputRelative', () => {
  it('uses the flat name unless files are propagated into plugin folders', () => {
    expect(previewOutputRelative(false, 'srv-tab-config.yml', 'TAB/config.yml')).toBe('srv-tab-config.yml')
    expect(previewOutputRelative(true, 'srv-tab-config.yml', 'TAB/config.yml')).toBe('TAB/config.yml')
    expect(previewOutputRelative(true, 'flat.yml', 'ConditionalEvents\\events\\nether-hearts.yml')).toBe(
      'ConditionalEvents/events/nether-hearts.yml'
    )
  })
})

describe('diffPlannedFiles', () => {
  it('reports a missing file as new and ignores a matching body that only differs by its header', () => {
    const outDir = tempDir()
    const body = 'rules:\n  enabled: true\n'
    fs.writeFileSync(path.join(outDir, 'rules.yml'), prependGeneratorVersionHeader(body, header), 'utf-8')

    const changes = diffPlannedFiles(outDir, [
      { relativePath: 'rules.yml', body },
      { relativePath: 'missing.yml', body: 'a: 1\n', fileId: 'config' },
    ])

    expect(changes).toHaveLength(1)
    expect(changes[0]).toMatchObject({ relativePath: 'missing.yml', fileId: 'config', kind: 'new' })
    expect(changes[0].unifiedDiff).toBeUndefined()
    expect(changes[0].binary).toBeUndefined()
    expect(
      unifiedDiffForPlannedFile(outDir, { relativePath: 'missing.yml', body: 'a: 1\n', fileId: 'config' })
    ).toContain('+a: 1')
  })

  it('reports a body change and treats CRLF on disk as the same text', () => {
    const outDir = tempDir()
    fs.mkdirSync(path.join(outDir, 'TAB'))
    fs.writeFileSync(path.join(outDir, 'TAB', 'config.yml'), 'scoreboard:\r\n  enabled: true\r\n', 'utf-8')
    fs.writeFileSync(
      path.join(outDir, 'other.yml'),
      prependGeneratorVersionHeader('old: true\n', header),
      'utf-8'
    )

    const changes = diffPlannedFiles(outDir, [
      { relativePath: 'TAB/config.yml', body: 'scoreboard:\n  enabled: true\n' },
      { relativePath: 'other.yml', body: 'old: false\n' },
    ])

    expect(changes).toHaveLength(1)
    expect(changes[0]).toMatchObject({ relativePath: 'other.yml', kind: 'changed' })
    expect(changes[0].unifiedDiff).toBeUndefined()
    const patch = unifiedDiffForPlannedFile(outDir, { relativePath: 'other.yml', body: 'old: false\n' })
    expect(patch).toContain('-old: true')
    expect(patch).toContain('+old: false')
    expect(patch).not.toContain('generator-version')
  })

  it('compares copied binaries without stripping a header', () => {
    const outDir = tempDir()
    fs.writeFileSync(path.join(outDir, 'perms.gz'), Buffer.from([1, 2, 3]))

    const changes = diffPlannedFiles(outDir, [
      { relativePath: 'perms.gz', body: Buffer.from([1, 2, 3]) },
      { relativePath: 'perms.gz', body: Buffer.from([1, 2, 4]) },
    ])

    expect(changes).toEqual([{ relativePath: 'perms.gz', kind: 'changed', binary: true }])
  })

  it('ignores trailing whitespace and a missing final newline unless asked to count them', () => {
    const outDir = tempDir()
    fs.writeFileSync(path.join(outDir, 'messages.yml'), 'MinecraftPlayerJoinMessage: \nDebug: []', 'utf-8')
    const planned = [
      { relativePath: 'messages.yml', body: 'MinecraftPlayerJoinMessage:\nDebug: []\n' },
    ]

    expect(diffPlannedFiles(outDir, planned)).toEqual([])
    expect(diffPlannedFiles(outDir, planned, { ignoreTrailingWhitespace: true })).toEqual([])

    const strict = diffPlannedFiles(outDir, planned, { ignoreTrailingWhitespace: false })
    expect(strict).toHaveLength(1)
    expect(strict[0].unifiedDiff).toBeUndefined()
    const patch = unifiedDiffForPlannedFile(outDir, planned[0], { ignoreTrailingWhitespace: false })
    expect(patch).toContain('MinecraftPlayerJoinMessage: ')
    expect(patch).toContain('\\ No newline at end of file')
  })

  it('still reports a real line change when trailing whitespace is ignored', () => {
    const outDir = tempDir()
    fs.writeFileSync(path.join(outDir, 'messages.yml'), 'enabled: true \nname: old\n', 'utf-8')

    const changes = diffPlannedFiles(
      outDir,
      [{ relativePath: 'messages.yml', body: 'enabled: true\nname: new\n' }],
      { ignoreTrailingWhitespace: true }
    )

    expect(changes).toHaveLength(1)
    expect(changes[0].unifiedDiff).toBeUndefined()
    const patch = unifiedDiffForPlannedFile(
      outDir,
      { relativePath: 'messages.yml', body: 'enabled: true\nname: new\n' },
      { ignoreTrailingWhitespace: true }
    )
    expect(patch).toContain('-name: old')
    expect(patch).toContain('+name: new')
    expect(patch).not.toContain('enabled: true ')
  })
})
