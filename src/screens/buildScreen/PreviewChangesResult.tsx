import { memo, useEffect, useRef, useState } from 'react'
import { Alert, Button, Checkbox, Collapse, Group, List, Modal, ScrollArea, Stack, Text } from '@mantine/core'
import { SplitDiffView } from '../../components/SplitDiffView'
import type { PreviewFileChange, PreviewPluginResult } from '../../types'

export type PreviewFileDiffLoader = (
  relativePath: string
) => Promise<{ unifiedDiff?: string; error?: string }>

export function previewPageSummary(plugins: PreviewPluginResult[]): {
  color: 'yellow' | 'blue' | 'green'
  text: string
} {
  const changed = plugins.filter((plugin) => plugin.status === 'changed')
  const fileCount = changed.reduce((count, plugin) => count + plugin.files.length, 0)
  const errors = plugins.filter((plugin) => plugin.status === 'error').length
  if (fileCount > 0) {
    const files = fileCount === 1 ? '1 file differs' : `${fileCount} files differ`
    const extra = errors > 0 ? ` ${errors === 1 ? '1 plugin' : `${errors} plugins`} could not be previewed.` : ''
    return { color: 'yellow', text: `${files} from a full build.${extra}` }
  }
  if (errors === plugins.length && plugins.length > 0) {
    return { color: 'blue', text: 'None of the plugins could be previewed.' }
  }
  if (errors > 0) {
    return { color: 'blue', text: 'No file differences were found. Some plugins could not be previewed.' }
  }
  return { color: 'green', text: 'The output folder already matches a full build.' }
}

const PreviewFileRow = memo(function PreviewFileRow({
  file,
  onLoadDiff,
}: {
  file: PreviewFileChange
  onLoadDiff: PreviewFileDiffLoader
}) {
  const [open, setOpen] = useState(false)
  const [patch, setPatch] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const loadingRef = useRef(false)
  const alive = useRef(true)

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])

  async function toggle() {
    const next = !open
    setOpen(next)
    if (!next || patch != null || loadingRef.current) return
    loadingRef.current = true
    setLoading(true)
    setError(null)
    try {
      const result = await onLoadDiff(file.relativePath)
      if (!alive.current) return
      if (result.unifiedDiff) setPatch(result.unifiedDiff)
      else setError(result.error || 'Could not load the diff')
    } catch (caught: unknown) {
      if (!alive.current) return
      const message = caught instanceof Error ? caught.message : 'Could not load the diff'
      setError(message)
    } finally {
      loadingRef.current = false
      if (alive.current) setLoading(false)
    }
  }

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
        {!file.binary && (
          <Button variant="subtle" size="compact-xs" onClick={() => void toggle()}>
            {open ? 'Hide details' : 'More details'}
          </Button>
        )}
      </Group>
      {!file.binary && (
        <Collapse in={open} keepMounted={false}>
          <Stack gap={4}>
            <Group grow>
              <Text size="xs" c="dimmed">
                In the output folder
              </Text>
              <Text size="xs" c="dimmed">
                Build would write
              </Text>
            </Group>
            {loading && (
              <Text size="xs" c="dimmed">
                Loading diff…
              </Text>
            )}
            {error && (
              <Text size="xs" c="red">
                {error}
              </Text>
            )}
            {patch && (
              <ScrollArea.Autosize mah={320} type="auto" offsetScrollbars>
                <SplitDiffView patch={patch} />
              </ScrollArea.Autosize>
            )}
          </Stack>
        </Collapse>
      )}
    </Stack>
  )
})

interface PreviewChangesResultProps {
  plugins: PreviewPluginResult[]
  pluginLabels: Record<string, string>
  onSelectChanged: () => void
  onLoadDiff: PreviewFileDiffLoader
  ignoreTrailingWhitespace: boolean
  ignoreTrailingWhitespaceDisabled?: boolean
  onIgnoreTrailingWhitespaceChange: (checked: boolean) => void
}

export const PreviewChangesResultView = memo(function PreviewChangesResultView({
  plugins,
  pluginLabels,
  onSelectChanged,
  onLoadDiff,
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
                <PreviewFileRow key={file.relativePath} file={file} onLoadDiff={onLoadDiff} />
              ))}
            </Stack>
          </Stack>
        ))}
        {changed.length > 0 && (
          <Button variant="default" onClick={onSelectChanged}>
            Select changed and close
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
})

interface PreviewChangesModalProps extends PreviewChangesResultProps {
  opened: boolean
  previewId: string
  onClose: () => void
}

export const PreviewChangesModal = memo(function PreviewChangesModal({
  opened,
  previewId,
  onClose,
  ...rest
}: PreviewChangesModalProps) {
  return (
    <Modal opened={opened} onClose={onClose} title="Preview changes" size="xl">
      <PreviewChangesResultView key={previewId} {...rest} />
    </Modal>
  )
})
