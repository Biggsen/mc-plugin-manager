import type { ConfigSource } from '../buildPluginConfig'

export type EmitterFailure = { success: false; error: string }

export type EmitterSuccess = {
  success: true
  configSource?: ConfigSource
  warnings?: string[]
}

export type EmitterResult = EmitterSuccess | EmitterFailure
