import { Alert, Button, Group, TextInput } from '@mantine/core'
import { IconTrash } from '@tabler/icons-react'
import type { DropTableEditorModel } from './useDropTableEditor'

type MetaSlice = Pick<
  DropTableEditorModel,
  | 'loadError'
  | 'nameDraft'
  | 'setNameDraft'
  | 'descDraft'
  | 'setDescDraft'
  | 'tableIdRef'
  | 'isSaving'
  | 'isDeleting'
  | 'handleSave'
  | 'handleDelete'
  | 'onBack'
>

export function DropTableMetaForm({
  loadError,
  nameDraft,
  setNameDraft,
  descDraft,
  setDescDraft,
  tableIdRef,
  isSaving,
  isDeleting,
  handleSave,
  handleDelete,
  onBack,
}: MetaSlice) {
  return (
    <>
      <Group justify="space-between">
        <Button variant="default" onClick={onBack}>
          Back to library
        </Button>
        <Group>
          {tableIdRef.current && (
            <Button
              color="red"
              variant="light"
              leftSection={<IconTrash size={16} />}
              loading={isDeleting}
              onClick={() => void handleDelete()}
            >
              Delete table
            </Button>
          )}
          <Button variant="default" onClick={() => void handleSave()} loading={isSaving}>
            Save
          </Button>
          <Button onClick={() => void handleSave({ closeAfterSave: true })} loading={isSaving}>
            Save and close
          </Button>
        </Group>
      </Group>

      {loadError && (
        <Alert color="red" title="Error">
          {loadError}
        </Alert>
      )}

      <Group grow>
        <TextInput
          label="LM table name (YAML key)"
          value={nameDraft}
          onChange={(e) => setNameDraft(e.currentTarget.value)}
          placeholder="e.g. stone_tier_1"
        />
        <TextInput
          label="Description"
          value={descDraft}
          onChange={(e) => setDescDraft(e.currentTarget.value)}
          placeholder="Optional"
        />
      </Group>
    </>
  )
}
