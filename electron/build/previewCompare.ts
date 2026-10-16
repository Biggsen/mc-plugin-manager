const fs = require('fs')
const path = require('path')
const { createTwoFilesPatch } = require('diff')

import { stripGeneratorVersionCommentLines } from '../utils/generatorVersionHeader'
import type { PreviewFileChange } from '../types'

export interface PlannedPreviewFile {
  /** Forward-slash path relative to the output directory. */
  relativePath: string
  fileId?: string
  body: string | Buffer
}

/** Same path a dual-write build uses: plugin folder when propagating, flat name otherwise. */
export function previewOutputRelative(
  propagate: boolean,
  flatName: string,
  propagatedRelativePath: string
): string {
  const rel = propagate ? propagatedRelativePath : flatName
  return rel.replace(/\\/g, '/')
}

function comparableText(raw: string): string {
  return stripGeneratorVersionCommentLines(raw.replace(/\r\n/g, '\n')).replace(/\r\n/g, '\n')
}

function readExisting(outDir: string, relativePath: string): Buffer | null {
  const full = path.join(outDir, ...relativePath.split('/'))
  if (!fs.existsSync(full)) return null
  return fs.readFileSync(full)
}

/**
 * Files whose output-directory contents differ from `planned`.
 * Text comparison drops the generator version header, so a new build number alone is not a change.
 */
export function diffPlannedFiles(outDir: string, planned: PlannedPreviewFile[]): PreviewFileChange[] {
  const changes: PreviewFileChange[] = []
  for (const file of planned) {
    const existing = readExisting(outDir, file.relativePath)
    const kind = existing == null ? 'new' : bodiesDiffer(file.body, existing) ? 'changed' : null
    if (!kind) continue
    const textDiff = typeof file.body === 'string' ? textPatch(file.relativePath, file.body, existing) : undefined
    changes.push({
      relativePath: file.relativePath,
      ...(file.fileId ? { fileId: file.fileId } : {}),
      kind,
      ...(textDiff ? { unifiedDiff: textDiff } : { binary: true }),
    })
  }
  return changes
}

function textPatch(relativePath: string, planned: string, existing: Buffer | null): string {
  const before = existing == null ? '' : comparableText(existing.toString('utf-8'))
  return createTwoFilesPatch(
    relativePath,
    relativePath,
    before,
    comparableText(planned),
    'Output folder',
    'Build would write'
  )
}

function bodiesDiffer(planned: string | Buffer, existing: Buffer): boolean {
  if (typeof planned === 'string') {
    return comparableText(planned) !== comparableText(existing.toString('utf-8'))
  }
  return !planned.equals(existing)
}
