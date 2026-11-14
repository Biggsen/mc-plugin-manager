import { ECORE_FILES, type EcoreFileId } from '@shared/ecoreFileCatalog'
import { artifactVersionLabel } from './artifactVersionLabel'

export { ECORE_FILES, type EcoreFileId }

export function ecoreFileVersionLabel(own: number | undefined, shared: number | undefined): string {
  return artifactVersionLabel(own, shared)
}

export function initialEcoreFileSelection(): Record<EcoreFileId, boolean> {
  return ECORE_FILES.reduce(
    (acc, file) => {
      acc[file.id] = true
      return acc
    },
    {} as Record<EcoreFileId, boolean>
  )
}
