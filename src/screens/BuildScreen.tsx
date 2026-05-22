import { Stack, Text } from '@mantine/core'
import type { ServerProfile } from '../types'
import { BuildOutputPanel } from './buildScreen/BuildOutputPanel'
import { BuildPathOverridesPanel } from './buildScreen/BuildPathOverridesPanel'
import { BuildPluginTogglesPanel } from './buildScreen/BuildPluginTogglesPanel'
import { BuildReportPanel } from './buildScreen/BuildReportPanel'
import { useBuildScreen } from './buildScreen/useBuildScreen'

interface BuildScreenProps {
  server: ServerProfile
  /** Called after build success or DiscordSRV persist so parent state matches saved profile (survives tab unmount). */
  onServerUpdate?: (server: ServerProfile) => void
}

export function BuildScreen({ server, onServerUpdate }: BuildScreenProps) {
  const build = useBuildScreen({ server, onServerUpdate })

  return (
    <Stack gap="xl">
      <Text size="sm" c="dimmed">
        Generate or include config files for the selected plugins. Use bundled defaults or provide custom sources.
      </Text>

      <BuildPluginTogglesPanel {...build} />
      <BuildPathOverridesPanel {...build} />
      <BuildOutputPanel {...build} />
      <BuildReportPanel {...build} />
    </Stack>
  )
}
