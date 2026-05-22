import { Box, Stack } from '@mantine/core'
import { DropTableItemList } from './dropTableEditor/DropTableItemList'
import { DropTableMetaForm } from './dropTableEditor/DropTableMetaForm'
import { DropTableOverridePanel } from './dropTableEditor/DropTableOverridePanel'
import { useDropTableEditor } from './dropTableEditor/useDropTableEditor'

interface DropTableEditorScreenProps {
  tableId?: string
  onBack: () => void
  onSaved: (tableId: string) => void
}

export function DropTableEditorScreen({ tableId, onBack, onSaved }: DropTableEditorScreenProps) {
  const editor = useDropTableEditor({ tableId, onBack, onSaved })

  return (
    <Stack gap="md">
      <DropTableMetaForm {...editor} />

      <Box
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 3fr)',
          gap: 16,
          height: 'calc(100vh - 260px)',
          minHeight: 420,
          width: '100%',
        }}
      >
        <DropTableItemList {...editor} />
        <DropTableOverridePanel {...editor} />
      </Box>
    </Stack>
  )
}
