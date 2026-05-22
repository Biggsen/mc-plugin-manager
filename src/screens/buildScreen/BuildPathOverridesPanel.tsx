import { Button, Collapse, Group, Stack, Text, TextInput, UnstyledButton } from '@mantine/core'
import { BUILD_PLUGINS } from './buildScreenConstants'
import type { BuildScreenModel } from './useBuildScreen'

type OverridesSlice = Pick<
  BuildScreenModel,
  'pluginOptions' | 'showOverrides' | 'setShowOverrides' | 'handleSelectPluginFile'
>

export function BuildPathOverridesPanel({
  pluginOptions,
  showOverrides,
  setShowOverrides,
  handleSelectPluginFile,
}: OverridesSlice) {
  if (!BUILD_PLUGINS.some((p) => pluginOptions[p.id].generate)) {
    return null
  }

  return (
    <Stack gap="md">
      <UnstyledButton
        onClick={() => setShowOverrides(!showOverrides)}
        c="blue.6"
        td="underline"
        size="sm"
      >
        {showOverrides ? '▼' : '▶'} Custom config file overrides (optional)
      </UnstyledButton>

      <Collapse in={showOverrides}>
        <Stack gap="lg">
          {BUILD_PLUGINS.filter((p) => pluginOptions[p.id].generate && 'pathKey' in p && p.pathKey).map((p) => (
            <Stack key={p.id} gap="xs">
              <Text size="sm" fw={600}>
                {p.overrideLabel ?? p.label}
              </Text>
              <Group gap="sm">
                <TextInput
                  value={pluginOptions[p.id].path}
                  placeholder="Leave empty to use bundled default, or select custom file..."
                  readOnly
                  flex={1}
                />
                <Button variant="default" onClick={() => void handleSelectPluginFile(p.id)}>
                  Browse...
                </Button>
              </Group>
              <Text size="xs" c="dimmed">
                {p.id === 'worldguardregions'
                  ? pluginOptions[p.id].path
                    ? 'Using selected overworld regions.yml'
                    : 'Browse to overworld Region Forge export (required)'
                  : p.id === 'worldguardregionsnether'
                    ? pluginOptions[p.id].path
                      ? 'Using selected nether regions.yml'
                      : 'Browse to nether Region Forge export (required)'
                    : pluginOptions[p.id].path
                      ? 'Using custom file'
                      : 'Will use bundled default template'}
              </Text>
            </Stack>
          ))}
        </Stack>
      </Collapse>
    </Stack>
  )
}
