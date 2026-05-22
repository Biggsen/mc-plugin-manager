import { Box, Stack } from '@mantine/core'
import { CrateEditorModals } from './crateEditor/CrateEditorModals'
import { CrateItemPicker } from './crateEditor/CrateItemPicker'
import { CrateMetaForm } from './crateEditor/CrateMetaForm'
import { CratePrizeList } from './crateEditor/CratePrizeList'
import { useCrateEditor } from './crateEditor/useCrateEditor'

interface CrateEditorScreenProps {
  crateId?: string
  onBack: () => void
  onSaved: (crateId: string) => void
}

export function CrateEditorScreen({ crateId, onBack, onSaved }: CrateEditorScreenProps) {
  const editor = useCrateEditor({ crateId, onBack, onSaved })

  return (
    <Stack gap="md">
      <CrateMetaForm {...editor} />
      <CrateEditorModals {...editor} />

      <Box
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 3fr)',
          gap: 16,
          height: 'calc(100vh - 280px)',
          minHeight: 400,
          width: '100%',
        }}
      >
        <CrateItemPicker {...editor} />
        <CratePrizeList {...editor} />
      </Box>
    </Stack>
  )
}
