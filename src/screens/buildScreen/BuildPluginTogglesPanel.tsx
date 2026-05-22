import {
  Checkbox,
  Collapse,
  Group,
  Stack,
  Text,
  TextInput,
  UnstyledButton,
} from '@mantine/core'
import { BUILD_PLUGINS } from './buildScreenConstants'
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
  | 'showDiscordSrvSettings'
  | 'setShowDiscordSrvSettings'
  | 'persistDiscordSrv'
  | 'propagateToPluginFolders'
  | 'worldGuardWorldFolder'
  | 'setWorldGuardWorldFolder'
  | 'worldGuardNetherWorldFolder'
  | 'setWorldGuardNetherWorldFolder'
  | 'mcTebexSubdomain'
  | 'setMcTebexSubdomain'
>

export function BuildPluginTogglesPanel(props: PluginTogglesSlice) {
  const {
    buildTarget,
    setBuildTarget,
    pluginOptions,
    setPluginOptions,
    getLastGeneratedVersionLabel,
    discordSrv,
    setDiscordSrv,
    showDiscordSrvSettings,
    setShowDiscordSrvSettings,
    persistDiscordSrv,
    propagateToPluginFolders,
    worldGuardWorldFolder,
    setWorldGuardWorldFolder,
    worldGuardNetherWorldFolder,
    setWorldGuardNetherWorldFolder,
    mcTebexSubdomain,
    setMcTebexSubdomain,
  } = props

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
      <Stack gap="xs">
        {BUILD_PLUGINS.map((p) => (
          <Checkbox
            key={p.id}
            label={
              <Group gap={8} wrap="wrap">
                <Text size="sm">{p.label}</Text>
                <Text size="xs" c="dimmed">
                  Last generated: {getLastGeneratedVersionLabel(p.id)}
                </Text>
              </Group>
            }
            checked={pluginOptions[p.id].generate}
            onChange={() =>
              setPluginOptions((prev) => ({
                ...prev,
                [p.id]: { ...prev[p.id], generate: !prev[p.id].generate },
              }))
            }
          />
        ))}
      </Stack>
      <Text size="sm" c="dimmed">
        Checked plugins will be generated. For most plugins, leave paths empty to use bundled defaults, or pick
        custom files under overrides. WorldGuard overworld and nether regions.yml each need a source file when
        enabled.
      </Text>
      {pluginOptions.discordsrv.generate && (
        <Stack gap="xs" mt="sm">
          <UnstyledButton
            onClick={() => setShowDiscordSrvSettings((o) => !o)}
            c="blue.6"
            td="underline"
            size="sm"
            style={{ alignSelf: 'flex-start' }}
          >
            {showDiscordSrvSettings ? '▼' : '▶'} DiscordSRV Settings{' '}
            <Text component="span" c="red" fz="sm">
              *
            </Text>
          </UnstyledButton>
          {!showDiscordSrvSettings && (
            <Text size="xs" c="dimmed">
              Expand to set bot token, channel IDs, and invite URL before building.
            </Text>
          )}
          <Collapse in={showDiscordSrvSettings}>
            <Stack gap="sm" mt="xs">
              <Text size="xs" c="dimmed">
                Values are written into generated config.yml. Console channel ID may be left empty to
                disable the console channel.
              </Text>
              <Text size="xs" fw={600}>
                Editing target: {buildTarget.toUpperCase()}
              </Text>
              <TextInput
                label="Bot token"
                type="password"
                value={discordSrv.botToken ?? ''}
                onChange={(e) => {
                  const botToken = e.currentTarget.value
                  setDiscordSrv((prev) => ({ ...prev, botToken }))
                }}
                onBlur={(e) =>
                  void persistDiscordSrv(buildTarget, { ...discordSrv, botToken: e.currentTarget.value })
                }
              />
              <TextInput
                label="Global channel ID"
                value={discordSrv.globalChannelId ?? ''}
                onChange={(e) => {
                  const globalChannelId = e.currentTarget.value
                  setDiscordSrv((prev) => ({ ...prev, globalChannelId }))
                }}
                onBlur={(e) =>
                  void persistDiscordSrv(buildTarget, { ...discordSrv, globalChannelId: e.currentTarget.value })
                }
              />
              <TextInput
                label="Status channel ID"
                value={discordSrv.statusChannelId ?? ''}
                onChange={(e) => {
                  const statusChannelId = e.currentTarget.value
                  setDiscordSrv((prev) => ({ ...prev, statusChannelId }))
                }}
                onBlur={(e) =>
                  void persistDiscordSrv(buildTarget, { ...discordSrv, statusChannelId: e.currentTarget.value })
                }
              />
              <TextInput
                label="Console channel ID (optional)"
                value={discordSrv.consoleChannelId ?? ''}
                onChange={(e) => {
                  const consoleChannelId = e.currentTarget.value
                  setDiscordSrv((prev) => ({ ...prev, consoleChannelId }))
                }}
                onBlur={(e) =>
                  void persistDiscordSrv(buildTarget, { ...discordSrv, consoleChannelId: e.currentTarget.value })
                }
              />
              <TextInput
                label="Discord invite URL"
                value={discordSrv.discordInviteUrl ?? ''}
                onChange={(e) => {
                  const discordInviteUrl = e.currentTarget.value
                  setDiscordSrv((prev) => ({ ...prev, discordInviteUrl }))
                }}
                onBlur={(e) =>
                  void persistDiscordSrv(buildTarget, {
                    ...discordSrv,
                    discordInviteUrl: e.currentTarget.value,
                  })
                }
              />
            </Stack>
          </Collapse>
        </Stack>
      )}
      {pluginOptions.worldguardregions.generate && (
        <Stack gap="xs" mt="sm">
          <Text size="xs" c="dimmed">
            Pick overworld <Text component="span" fw={600}>regions.yml</Text> under overrides. Output gets the
            same generator header as other configs; prior PM header lines are stripped from the source.
          </Text>
          <TextInput
            label="Overworld — folder under WorldGuard/worlds/"
            description={
              propagateToPluginFolders
                ? 'regions.yml is written to this folder under the output directory.'
                : 'Used only when “Propagate to plugin folders” is on (flat mode uses a single prefixed file).'
            }
            value={worldGuardWorldFolder}
            onChange={(e) => setWorldGuardWorldFolder(e.currentTarget.value)}
          />
        </Stack>
      )}
      {pluginOptions.mc.generate && (
        <Stack gap="xs" mt="sm">
          <TextInput
            label="MyCommand Tebex subdomain"
            description="Used for /store URL as https://[subdomain].tebex.io"
            placeholder="e.g. charidh"
            value={mcTebexSubdomain}
            onChange={(e) => setMcTebexSubdomain(e.currentTarget.value)}
          />
        </Stack>
      )}
      {pluginOptions.worldguardregionsnether.generate && (
        <Stack gap="xs" mt="sm">
          <Text size="xs" c="dimmed">
            Pick nether <Text component="span" fw={600}>regions.yml</Text> under overrides (separate Region Forge
            export). Same header behavior as overworld.
          </Text>
          <TextInput
            label="Nether — folder under WorldGuard/worlds/"
            description={
              propagateToPluginFolders
                ? 'Nether regions.yml is written to this folder (often world_nether).'
                : 'Used only when “Propagate to plugin folders” is on (flat file ends with -worldguard-regions-nether.yml).'
            }
            value={worldGuardNetherWorldFolder}
            onChange={(e) => setWorldGuardNetherWorldFolder(e.currentTarget.value)}
          />
        </Stack>
      )}
    </Stack>
  )
}
