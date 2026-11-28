import { ECORE_FILES, ecoreInheritsSharedSerial, type EcoreFileId } from '@shared/ecoreFileCatalog'
import { artifactVersionLabel } from './artifactVersionLabel'

export { ECORE_FILES, type EcoreFileId }

export function ecoreFileVersionLabel(
  id: EcoreFileId,
  own: number | undefined,
  shared: number | undefined
): string {
  if (!ecoreInheritsSharedSerial(id)) {
    return Number.isInteger(own) && (own as number) > 0 ? `v${own}` : 'Never'
  }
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
