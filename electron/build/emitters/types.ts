import type { ConfigSource } from '../buildPluginConfig'

export type EmitterFailure = { success: false; error: string }

export type EmitterSuccess = {
  success: true
  configSource?: ConfigSource
  warnings?: string[]
  /** ConditionalEvents files written by this emit, file id to serial. */
  ceFileVersions?: Record<string, number>
  /** ExplorationCore files written by this emit, file id to serial. */
  ecoreFileVersions?: Record<string, number>
  /** CrazyCrates files written by this emit, file id to serial. */
  crazyCratesFileVersions?: Record<string, number>
}

export type EmitterResult = EmitterSuccess | EmitterFailure
