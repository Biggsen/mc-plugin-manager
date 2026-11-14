import { CE_FILES, type CeFileId } from '@shared/ceFileCatalog'
import { artifactVersionLabel } from './artifactVersionLabel'

export { CE_FILES, type CeFileId }

export function ceFileVersionLabel(own: number | undefined, shared: number | undefined): string {
  return artifactVersionLabel(own, shared)
}

export function initialCeFileSelection(): Record<CeFileId, boolean> {
  return CE_FILES.reduce(
    (acc, file) => {
      acc[file.id] = true
      return acc
    },
    {} as Record<CeFileId, boolean>
  )
}
