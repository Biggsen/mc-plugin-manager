import {
  crazyCratesFileLabel,
  listCrazyCratesFileRows,
  type CrazyCratesFileRow,
} from '@shared/crazyCratesFileCatalog'
import { artifactVersionLabel } from './artifactVersionLabel'

export { crazyCratesFileLabel, listCrazyCratesFileRows, type CrazyCratesFileRow }

export function crazyCratesFileVersionLabel(own: number | undefined, shared: number | undefined): string {
  return artifactVersionLabel(own, shared)
}

/** Missing keys stay checked, so a crate added later is included until someone turns it off. */
export function crazyCratesFileChecked(selection: Record<string, boolean>, id: string): boolean {
  return selection[id] !== false
}
