import {
  Alert,
  Anchor,
  Button,
  Group,
  Modal,
  NumberInput,
  Stack,
  Text,
  TextInput,
  Textarea,
} from '@mantine/core'
import { IconTrash } from '@tabler/icons-react'
import type { CrateEditorModel } from './useCrateEditor'

type MetaSlice = Pick<
  CrateEditorModel,
  | 'loadError'
  | 'nameDraft'
  | 'setNameDraft'
  | 'descDraft'
  | 'setDescDraft'
  | 'outputStemDraft'
  | 'accentDraft'
  | 'slotDraft'
  | 'crateIdRef'
  | 'isSaving'
  | 'isDeleting'
  | 'handleSave'
  | 'handleDelete'
  | 'onBack'
  | 'openSettingsModal'
  | 'sanitizeOutputStem'
  | 'settingsModalOpen'
  | 'setSettingsModalOpen'
  | 'settingsModalError'
  | 'modalOutputStem'
  | 'setModalOutputStem'
  | 'modalAccent'
  | 'setModalAccent'
  | 'modalSlot'
  | 'setModalSlot'
  | 'modalGuiItem'
  | 'setModalGuiItem'
  | 'modalLore1'
  | 'setModalLore1'
  | 'modalLore2'
  | 'setModalLore2'
  | 'modalAnimation'
  | 'setModalAnimation'
  | 'applySettingsModal'
>

export function CrateMetaForm(props: MetaSlice) {
  const {
    loadError,
    nameDraft,
    setNameDraft,
    descDraft,
    setDescDraft,
    outputStemDraft,
    accentDraft,
    slotDraft,
    crateIdRef,
    isSaving,
    isDeleting,
    handleSave,
    handleDelete,
    onBack,
    openSettingsModal,
    sanitizeOutputStem,
    settingsModalOpen,
    setSettingsModalOpen,
    settingsModalError,
    modalOutputStem,
    setModalOutputStem,
    modalAccent,
    setModalAccent,
    modalSlot,
    setModalSlot,
    modalGuiItem,
    setModalGuiItem,
    modalLore1,
    setModalLore1,
    modalLore2,
    setModalLore2,
    modalAnimation,
    setModalAnimation,
    applySettingsModal,
  } = props

  return (
    <>
      <Group justify="space-between">
        <Button variant="default" onClick={onBack}>
          Back to library
        </Button>
        <Group>
          {crateIdRef.current && (
            <Button
              color="red"
              variant="light"
              leftSection={<IconTrash size={16} />}
              loading={isDeleting}
              onClick={() => void handleDelete()}
            >
              Delete crate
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

      <Group grow align="flex-start" wrap="wrap">
        <TextInput
          label="Crate name"
          value={nameDraft}
          onChange={(e) => setNameDraft(e.currentTarget.value)}
          style={{ flex: 1, minWidth: 200 }}
        />
        <Textarea
          label="Description"
          value={descDraft}
          onChange={(e) => setDescDraft(e.currentTarget.value)}
          minRows={2}
          style={{ flex: 2, minWidth: 280 }}
        />
      </Group>
      <Group gap={6}>
        <Anchor component="button" type="button" size="sm" onClick={openSettingsModal}>
          Crate settings
        </Anchor>
        <Text size="sm" c="dimmed">
          {outputStemDraft.trim() || sanitizeOutputStem(nameDraft)}.yml · slot{' '}
          {typeof slotDraft === 'number' ? slotDraft : slotDraft} · accent {accentDraft}
        </Text>
      </Group>

      <Modal
        opened={settingsModalOpen}
        onClose={() => setSettingsModalOpen(false)}
        title="Crate settings"
        size="md"
      >
        <Stack gap="sm">
          <Text size="sm" c="dimmed">
            These options control how the crate appears in-game and where the YAML file is written.
          </Text>
          <TextInput
            label="Output stem (filename without .yml)"
            description="Written as CrazyCrates/crates/&lt;stem&gt;.yml"
            value={modalOutputStem}
            onChange={(e) => setModalOutputStem(e.currentTarget.value)}
          />
          <TextInput
            label="Accent colour (MiniMessage, no brackets)"
            description="e.g. dark_purple, red, yellow"
            value={modalAccent}
            onChange={(e) => setModalAccent(e.currentTarget.value)}
          />
          <NumberInput label="/crates GUI slot" min={0} max={53} value={modalSlot} onChange={setModalSlot} />
          <TextInput label="GUI item material" value={modalGuiItem} onChange={(e) => setModalGuiItem(e.currentTarget.value)} />
          <TextInput label="Animation title" value={modalAnimation} onChange={(e) => setModalAnimation(e.currentTarget.value)} />
          <TextInput label="Lore line 1" value={modalLore1} onChange={(e) => setModalLore1(e.currentTarget.value)} />
          <TextInput label="Lore line 2" value={modalLore2} onChange={(e) => setModalLore2(e.currentTarget.value)} />
          {settingsModalError && (
            <Text size="sm" c="red">
              {settingsModalError}
            </Text>
          )}
          <Group justify="flex-end" mt="xs">
            <Button variant="default" onClick={() => setSettingsModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={applySettingsModal}>Save settings</Button>
          </Group>
        </Stack>
      </Modal>
    </>
  )
}
