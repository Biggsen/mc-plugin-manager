import type { PreviewPluginResult } from '../../types'

export interface PreviewSelectionState {
  plugins: Record<string, { generate: boolean }>
  ceFiles: Record<string, boolean>
  guideBooks: Record<string, boolean>
  ecoreFiles: Record<string, boolean>
}

/**
 * Check plugins whose preview output differs, and uncheck plugins that already match.
 * Plugins that failed to preview keep their current checkbox.
 * ConditionalEvents, BookGUI, and ExplorationCore file checkboxes narrow to the files that differ.
 */
export function applyPreviewToSelection(
  current: PreviewSelectionState,
  preview: PreviewPluginResult[],
  ceFileIds: readonly string[],
  guideBookFilenames: readonly string[],
  ecoreFileIds: readonly string[]
): PreviewSelectionState {
  const plugins = { ...current.plugins }
  for (const plugin of preview) {
    if (!(plugin.id in plugins)) continue
    if (plugin.status === 'changed') plugins[plugin.id] = { generate: true }
    if (plugin.status === 'unchanged') plugins[plugin.id] = { generate: false }
  }

  const ce = preview.find((plugin) => plugin.id === 'ce' && plugin.status === 'changed')
  const ceFiles = { ...current.ceFiles }
  if (ce) {
    const changed = new Set(ce.files.map((file) => file.fileId))
    for (const id of ceFileIds) ceFiles[id] = changed.has(id)
  }

  const books = preview.find((plugin) => plugin.id === 'bookgui' && plugin.status === 'changed')
  const guideBooks = { ...current.guideBooks }
  if (books) {
    const changed = new Set(books.files.map((file) => file.fileId))
    for (const filename of guideBookFilenames) guideBooks[filename] = changed.has(filename)
  }

  const ecore = preview.find((plugin) => plugin.id === 'explorationcore' && plugin.status === 'changed')
  const ecoreFiles = { ...current.ecoreFiles }
  if (ecore) {
    const changed = new Set(ecore.files.map((file) => file.fileId))
    for (const id of ecoreFileIds) ecoreFiles[id] = changed.has(id)
  }

  return { plugins, ceFiles, guideBooks, ecoreFiles }
}
