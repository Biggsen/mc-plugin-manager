import type { ReactNode } from 'react'
import { List, ScrollArea, Stack, Text } from '@mantine/core'
import type { RegionsMetaImportReport } from '../types'

function IdList({ ids }: { ids: string[] }) {
  return (
    <List size="sm" spacing={2}>
      {ids.map((id) => (
        <List.Item key={id}>{id}</List.Item>
      ))}
    </List>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Stack gap={4}>
      <Text size="sm" fw={600}>
        {title}
      </Text>
      {children}
    </Stack>
  )
}

export function RegionsMetaImportReportView({ report }: { report: RegionsMetaImportReport }) {
  return (
    <ScrollArea.Autosize mah={280} type="auto" offsetScrollbars>
      <Stack gap="sm">
        {report.added.length > 0 && (
          <Section title="Added">
            <IdList ids={report.added} />
          </Section>
        )}
        {report.removed.length > 0 && (
          <Section title="Removed">
            <IdList ids={report.removed} />
          </Section>
        )}
        {report.changed.length > 0 && (
          <Section title="Changed">
            <List size="sm" spacing={2}>
              {report.changed.map((change) => (
                <List.Item key={change.id}>
                  {change.id}
                  <Text component="span" c="dimmed">
                    {' '}
                    — {change.fields.join(', ')}
                  </Text>
                </List.Item>
              ))}
            </List>
          </Section>
        )}
        {report.profile.length > 0 && (
          <Section title="Profile">
            <List size="sm" spacing={2}>
              {report.profile.map((change) => (
                <List.Item key={`${change.label}:${change.detail}`}>
                  {change.label}
                  <Text component="span" c="dimmed">
                    {' '}
                    — {change.detail}
                  </Text>
                </List.Item>
              ))}
            </List>
          </Section>
        )}
        {report.loreBookAnchorsKept.length > 0 && (
          <Text size="sm">Page-break anchors kept on {report.loreBookAnchorsKept.join(', ')}.</Text>
        )}
        {report.loreBookDescriptionsCleared.length > 0 && (
          <Text size="sm">
            Lore description overrides cleared on {report.loreBookDescriptionsCleared.join(', ')}.
          </Text>
        )}
      </Stack>
    </ScrollArea.Autosize>
  )
}
