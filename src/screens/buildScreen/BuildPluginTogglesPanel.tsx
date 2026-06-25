import { Checkbox, Stack, Text } from '@mantine/core'
import { BUILD_PLUGINS, type BuildDependencySection, type BuildPluginId } from './buildScreenConstants'
import { BuildPluginRow } from './BuildPluginRow'
import type { BuildScreenModel } from './useBuildScreen'

type PluginTogglesSlice = Pick<
  BuildScreenModel,
  | 'buildTarget'
  | 'setBuildTarget'
  | 'pluginOptions'
  | 'setPluginOptions'
  | 'getLastGeneratedVersionLabel'
  | 'discordSrv'
  | 'setDiscordSrv'
  | 'expandedPluginId'
  | 'setExpandedPluginId'
  | 'persistDiscordSrv'
  | 'mcTebexSubdomain'
  | 'setMcTebexSubdomain'
>

interface BuildPluginTogglesPanelProps extends PluginTogglesSlice {
  onOpenSection?: (section: BuildDependencySection) => void
}

function pluginNeedsConfig(id: BuildPluginId, discordSrv: PluginTogglesSlice['discordSrv'], tebex: string): boolean {
  if (id === 'discordsrv') {
    return (
      !discordSrv.botToken?.trim() ||
      !discordSrv.globalChannelId?.trim() ||
      !discordSrv.statusChannelId?.trim() ||
      !discordSrv.discordInviteUrl?.trim()
    )
  }
  if (id === 'mc') return !tebex.trim()
  return false
}

export function BuildPluginTogglesPanel({
  onOpenSection,
  ...props
}: BuildPluginTogglesPanelProps) {
  const {
    buildTarget,
    setBuildTarget,
    pluginOptions,
    setPluginOptions,
    getLastGeneratedVersionLabel,
    discordSrv,
    setDiscordSrv,
    expandedPluginId,
    setExpandedPluginId,
    persistDiscordSrv,
    mcTebexSubdomain,
    setMcTebexSubdomain,
  } = props

  function handleCheckedChange(id: BuildPluginId, checked: boolean) {
    setPluginOptions((prev) => ({
      ...prev,
      [id]: { ...prev[id], generate: checked },
    }))
    if (!checked) {
      if (expandedPluginId === id) setExpandedPluginId(null)
      return
    }
    const plugin = BUILD_PLUGINS.find((p) => p.id === id)
    if (
      plugin &&
      'hasBuildConfig' in plugin &&
      plugin.hasBuildConfig &&
      pluginNeedsConfig(id, discordSrv, mcTebexSubdomain)
    ) {
      setExpandedPluginId(id)
    }
  }

  return (
    <Stack gap="xs">
      <Text size="sm" fw={600}>
        Build target
      </Text>
      <Checkbox
        label="Live build target (unchecked = next)"
        checked={buildTarget === 'live'}
        onChange={(e) => setBuildTarget(e.currentTarget.checked ? 'live' : 'next')}
      />
      <Text size="xs" c="dimmed">
        Select which environment receives DiscordSRV values for this build.
      </Text>
      <Text size="sm" fw={600}>
        Select Plugins to Generate:
      </Text>
      <Stack gap="sm">
        {BUILD_PLUGINS.map((p) => (
          <BuildPluginRow
            key={p.id}
            plugin={p}
            checked={pluginOptions[p.id].generate}
            onCheckedChange={(checked) => handleCheckedChange(p.id, checked)}
            lastGeneratedLabel={getLastGeneratedVersionLabel(p.id)}
            expanded={expandedPluginId === p.id}
            onToggleExpand={() =>
              setExpandedPluginId((current) => (current === p.id ? null : p.id))
            }
            onOpenSection={onOpenSection}
            buildTarget={buildTarget}
            discordSrv={discordSrv}
            setDiscordSrv={setDiscordSrv}
            persistDiscordSrv={persistDiscordSrv}
            mcTebexSubdomain={mcTebexSubdomain}
            setMcTebexSubdomain={setMcTebexSubdomain}
          />
        ))}
      </Stack>
      <Text size="sm" c="dimmed">
        Checked plugins use bundled defaults plus your server data. Plugins with Configure need build-time
        settings before you build.
      </Text>
    </Stack>
  )
}
