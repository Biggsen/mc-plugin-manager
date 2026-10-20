import { useEffect, useState } from 'react'
import { Alert, Button, Checkbox, Group, Paper, Stack, Text, TextInput } from '@mantine/core'
import { IconFolderOpen } from '@tabler/icons-react'
import type { ServerProfile } from '../../types'
import { derivePresetNameFromPath } from './buildScreenConstants'
import { OutputPathPresetSelect } from './OutputPathPresetSelect'
import { useServerBuildOutput } from './useServerBuildOutput'

interface BuildSettingsScreenProps {
  server: ServerProfile
  onServerUpdate?: (server: ServerProfile) => void
}

export function BuildSettingsScreen({ server, onServerUpdate }: BuildSettingsScreenProps) {
  const output = useServerBuildOutput({ server, onServerUpdate })
  const [presetName, setPresetName] = useState('')

  useEffect(() => {
    const match = output.presets.find((preset) => preset.path === output.outDir)
    if (match) {
      setPresetName(match.name?.trim() || derivePresetNameFromPath(match.path))
      return
    }
    if (output.outDir.trim()) {
      setPresetName(derivePresetNameFromPath(output.outDir))
      return
    }
    setPresetName('')
  }, [output.outDir, output.presets])

  return (
    <Paper withBorder p="lg" maw={720} bg="dark.6">
      <Stack gap="md">
        <Text size="sm" c="dimmed">
          Output folders saved here are offered only when building this server.
        </Text>
        <Stack gap="xs">
          <Text size="sm" fw={600}>
            Output directory <Text component="span" c="red">*</Text>
          </Text>
          <Group gap="sm">
            <TextInput
              value={output.outDir}
              placeholder="Select output directory..."
              readOnly
              flex={1}
            />
            <Button
              variant="default"
              onClick={() => void output.browseOutputDirectory()}
              disabled={!output.outputPresetsReady}
            >
              Browse...
            </Button>
            <Button
              variant="default"
              leftSection={<IconFolderOpen size={16} />}
              onClick={() => void output.handleOpenOutputFolder()}
              disabled={!output.outDir.trim()}
            >
              Open folder
            </Button>
          </Group>
          {output.openFolderError && (
            <Alert
              color="red"
              title="Could not open folder"
              onClose={() => output.setOpenFolderError(null)}
              withCloseButton
            >
              {output.openFolderError}
            </Alert>
          )}
          {!output.outputPresetsReady && (
            <Text size="sm" c="dimmed">
              Loading output folders...
            </Text>
          )}
          <OutputPathPresetSelect
            presets={output.presets}
            value={output.outDir}
            onChange={(path) => void output.selectOutputDirectory(path)}
            disabled={!output.outputPresetsReady}
          />
          <Group gap="sm" align="end">
            <TextInput
              label="Preset name"
              description="Shown in the saved paths list instead of the full path."
              placeholder="e.g. Charidh · next workspace"
              value={presetName}
              onChange={(e) => setPresetName(e.currentTarget.value)}
              flex={1}
            />
            <Button
              variant="default"
              onClick={() => void output.upsertPreset(output.outDir, presetName)}
              disabled={!output.outputPresetsReady || !output.outDir.trim()}
            >
              Save current
            </Button>
            <Button
              variant="subtle"
              color="red"
              onClick={() => void output.removePreset(output.outDir)}
              disabled={
                !output.outputPresetsReady ||
                !output.presets.some((preset) => preset.path === output.outDir)
              }
            >
              Remove
            </Button>
          </Group>
          <Checkbox
            label="Propagate to plugin folders"
            description="Saved on the selected output folder."
            checked={output.propagateToPluginFolders}
            disabled={!output.outputPresetsReady}
            onChange={(e) => void output.setPropagateToPluginFolders(e.currentTarget.checked)}
          />
          <Text size="xs" c="dimmed">
            {output.propagateToPluginFolders
              ? 'Files will be written to plugin subfolders under the output directory (e.g. output/AdvancedAchievements/config.yml).'
              : 'Generated files will be written to this directory with server-prefixed names.'}
          </Text>
        </Stack>
      </Stack>
    </Paper>
  )
}
