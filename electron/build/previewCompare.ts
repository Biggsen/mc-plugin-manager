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

function comparableText(raw: string, ignoreTrailingWhitespace: boolean): string {
  const normalized = stripGeneratorVersionCommentLines(raw.replace(/\r\n/g, '\n')).replace(/\r\n/g, '\n')
  if (!ignoreTrailingWhitespace) return normalized
  const trimmed = normalized
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/g, ''))
    .join('\n')
  if (trimmed.length > 0 && !trimmed.endsWith('\n')) return `${trimmed}\n`
  return trimmed
}

function readExisting(outDir: string, relativePath: string): Buffer | null {
  const full = path.join(outDir, ...relativePath.split('/'))
  if (!fs.existsSync(full)) return null
  return fs.readFileSync(full)
}

export interface PreviewCompareOptions {
  /**
   * Drop trailing spaces and tabs on each line, and treat a missing final newline as a match.
   * Defaults to true.
   */
  ignoreTrailingWhitespace?: boolean
}

/**
 * Files whose output-directory contents differ from `planned`.
 * Text comparison drops the generator version header, so a new build number alone is not a change.
 * Trailing whitespace and a missing final newline are ignored unless `ignoreTrailingWhitespace` is false.
 * Does not build unified diffs; call `unifiedDiffForPlannedFile` for one file when the UI opens it.
 */
export function diffPlannedFiles(
  outDir: string,
  planned: PlannedPreviewFile[],
  options?: PreviewCompareOptions
): PreviewFileChange[] {
  const ignoreTrailingWhitespace = options?.ignoreTrailingWhitespace !== false
  const changes: PreviewFileChange[] = []
  for (const file of planned) {
    const existing = readExisting(outDir, file.relativePath)
    const kind =
      existing == null ? 'new' : bodiesDiffer(file.body, existing, ignoreTrailingWhitespace) ? 'changed' : null
    if (!kind) continue
    changes.push({
      relativePath: file.relativePath,
      ...(file.fileId ? { fileId: file.fileId } : {}),
      kind,
      ...(typeof file.body === 'string' ? {} : { binary: true }),
    })
  }
  return changes
}

/** Line diff for one already-planned file. Null when the body is binary. */
export function unifiedDiffForPlannedFile(
  outDir: string,
  file: PlannedPreviewFile,
  options?: PreviewCompareOptions
): string | null {
  if (typeof file.body !== 'string') return null
  const ignoreTrailingWhitespace = options?.ignoreTrailingWhitespace !== false
  return textPatch(
    file.relativePath,
    file.body,
    readExisting(outDir, file.relativePath),
    ignoreTrailingWhitespace
  )
}

function textPatch(
  relativePath: string,
  planned: string,
  existing: Buffer | null,
  ignoreTrailingWhitespace: boolean
): string {
  const before = existing == null ? '' : comparableText(existing.toString('utf-8'), ignoreTrailingWhitespace)
  return createTwoFilesPatch(
    relativePath,
    relativePath,
    before,
    comparableText(planned, ignoreTrailingWhitespace),
    'Output folder',
    'Build would write'
  )
}

function bodiesDiffer(planned: string | Buffer, existing: Buffer, ignoreTrailingWhitespace: boolean): boolean {
  if (typeof planned === 'string') {
    return (
      comparableText(planned, ignoreTrailingWhitespace) !==
      comparableText(existing.toString('utf-8'), ignoreTrailingWhitespace)
    )
  }
  return !planned.equals(existing)
}
