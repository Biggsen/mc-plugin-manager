import { useState } from 'react'
import { Alert, Button, Checkbox, Collapse, Group, List, ScrollArea, Stack, Text } from '@mantine/core'
import { SplitDiffView } from '../../components/SplitDiffView'
import type { PreviewFileChange, PreviewPluginResult } from '../../types'

function PreviewFileRow({ file }: { file: PreviewFileChange }) {
  const [open, setOpen] = useState(false)
  return (
    <Stack gap={4}>
      <Group gap="xs" wrap="nowrap" align="flex-start">
        <Text size="sm" style={{ flex: 1 }}>
          {file.relativePath}
          {file.kind === 'new' && (
            <Text component="span" c="dimmed">
              {' '}
              — new
            </Text>
          )}
          {file.binary && (
            <Text component="span" c="dimmed">
              {' '}
              — binary file differs
            </Text>
          )}
        </Text>
        {file.unifiedDiff && (
          <Button variant="subtle" size="compact-xs" onClick={() => setOpen((value) => !value)}>
            {open ? 'Hide details' : 'More details'}
          </Button>
        )}
      </Group>
      {file.unifiedDiff && (
        <Collapse in={open}>
          <Stack gap={4}>
            <Group grow>
              <Text size="xs" c="dimmed">
                In the output folder
              </Text>
              <Text size="xs" c="dimmed">
                Build would write
              </Text>
            </Group>
            <ScrollArea.Autosize mah={320} type="auto" offsetScrollbars>
              <SplitDiffView patch={file.unifiedDiff} />
            </ScrollArea.Autosize>
          </Stack>
        </Collapse>
      )}
    </Stack>
  )
}

interface PreviewChangesResultProps {
  plugins: PreviewPluginResult[]
  pluginLabels: Record<string, string>
  onSelectChanged: () => void
  ignoreTrailingWhitespace: boolean
  ignoreTrailingWhitespaceDisabled?: boolean
  onIgnoreTrailingWhitespaceChange: (checked: boolean) => void
}

export function PreviewChangesResultView({
  plugins,
  pluginLabels,
  onSelectChanged,
  ignoreTrailingWhitespace,
  ignoreTrailingWhitespaceDisabled,
  onIgnoreTrailingWhitespaceChange,
}: PreviewChangesResultProps) {
  const changed = plugins.filter((plugin) => plugin.status === 'changed')
  const errors = plugins.filter((plugin) => plugin.status === 'error')
  const summary =
    changed.length > 0
      ? 'These files differ from what a full build would write.'
      : errors.length === plugins.length
        ? 'None of the plugins could be previewed.'
        : errors.length > 0
          ? 'No file differences were found for the plugins that could be previewed.'
          : 'The output folder already matches what a full build would write.'

  return (
    <Alert color={changed.length > 0 ? 'yellow' : errors.length > 0 ? 'blue' : 'green'} title="Preview">
      <Stack gap="sm">
        <Text size="sm">{summary}</Text>
        <Checkbox
          label="Ignore trailing whitespace"
          checked={ignoreTrailingWhitespace}
          disabled={ignoreTrailingWhitespaceDisabled}
          onChange={(event) => onIgnoreTrailingWhitespaceChange(event.currentTarget.checked)}
        />
        <Text size="xs" c="dimmed">
          Build numbers in the file header are ignored.{' '}
          {ignoreTrailingWhitespace
            ? 'Trailing spaces and a missing final newline are ignored too.'
            : 'Trailing spaces and a missing final newline count as changes.'}
        </Text>
        {changed.map((plugin) => (
          <Stack key={plugin.id} gap={4}>
            <Text size="sm" fw={600}>
              {pluginLabels[plugin.id] ?? plugin.id}
            </Text>
            <Stack gap={6}>
              {plugin.files.map((file) => (
                <PreviewFileRow key={file.relativePath} file={file} />
              ))}
            </Stack>
          </Stack>
        ))}
        {changed.length > 0 && (
          <Button variant="default" onClick={onSelectChanged}>
            Select changed
          </Button>
        )}
        {errors.length > 0 && (
          <Stack gap={4}>
            <Text size="sm" fw={600}>
              Could not preview
            </Text>
            <List size="sm" spacing={2}>
              {errors.map((plugin) => (
                <List.Item key={plugin.id}>
                  {pluginLabels[plugin.id] ?? plugin.id}
                  {plugin.error && (
                    <Text component="span" c="dimmed">
                      {' '}
                      — {plugin.error}
                    </Text>
                  )}
                </List.Item>
              ))}
            </List>
          </Stack>
        )}
      </Stack>
    </Alert>
  )
}
