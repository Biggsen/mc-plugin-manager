import { List, Modal, ScrollArea, Stack, Text } from '@mantine/core'
import changelogMarkdown from '../../CHANGELOG.md?raw'
import { formatChangelogDate, parseChangelog } from '../changelog'

const entries = parseChangelog(changelogMarkdown)

export function ChangelogModal({
  opened,
  onClose,
}: {
  opened: boolean
  onClose: () => void
}) {
  return (
    <Modal opened={opened} onClose={onClose} title="Changelog" size="lg">
      <ScrollArea.Autosize mah="70vh" type="auto" offsetScrollbars>
        <Stack gap="lg">
          {entries.length === 0 ? (
            <Text size="sm" c="dimmed">
              No notes yet. Add a dated heading to CHANGELOG.md.
            </Text>
          ) : (
            entries.map((entry) => (
              <Stack key={entry.date} gap={6}>
                <Text fw={600}>{formatChangelogDate(entry.date)}</Text>
                <List size="sm" spacing={4}>
                  {entry.notes.map((note) => (
                    <List.Item key={note}>{note}</List.Item>
                  ))}
                </List>
              </Stack>
            ))
          )}
        </Stack>
      </ScrollArea.Autosize>
    </Modal>
  )
}
