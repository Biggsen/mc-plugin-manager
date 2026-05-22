import { existsSync } from 'fs'

export type WorldGuardVariant = 'overworld' | 'nether'

export function worldGuardMissingSourceError(variant: WorldGuardVariant): string {
  if (variant === 'overworld') {
    return 'WorldGuard overworld regions.yml requires a source file (browse to your Region Forge export)'
  }
  return 'WorldGuard nether regions.yml requires a source file (browse to your Region Forge nether export)'
}

export function worldGuardSourceNotFoundError(srcPath: string, variant: WorldGuardVariant): string {
  const label = variant === 'overworld' ? 'overworld' : 'nether'
  return `WorldGuard ${label} regions source not found: ${srcPath}`
}

export function worldGuardSourceValidationError(
  srcPath: string | undefined,
  variant: WorldGuardVariant
): string | null {
  const trimmed = (srcPath ?? '').trim()
  if (!trimmed) return worldGuardMissingSourceError(variant)
  if (!existsSync(trimmed)) return worldGuardSourceNotFoundError(trimmed, variant)
  return null
}
