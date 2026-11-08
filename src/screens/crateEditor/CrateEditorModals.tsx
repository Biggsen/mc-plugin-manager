import {
  Anchor,
  Button,
  Group,
  Modal,
  NumberInput,
  Select,
  Stack,
  Text,
  TextInput,
} from '@mantine/core'
import { IconTrash } from '@tabler/icons-react'
import { CRATE_VIRTUAL_KEY_PRESETS } from '@shared/crateKeyPresets'
import { formatPrizeListLabel, isEnchantedBookCatalogId } from './crateEditorUtils'
import type { CrateEditorModel } from './useCrateEditor'

type ModalsSlice = Pick<
  CrateEditorModel,
  | 'prizeModalOpen'
  | 'setPrizeModalOpen'
  | 'prizeModalRow'
  | 'prizeModalAmountDraft'
  | 'setPrizeModalAmountDraft'
  | 'prizeModalEnchantsDraft'
  | 'prizeModalError'
  | 'prizeModalIsVirtualKey'
  | 'prizeModalCanEnchant'
  | 'compatibleEnchants'
  | 'applyPrizeModal'
  | 'setPrizeModalToStack'
  | 'selectEnchantLevelInModal'
  | 'isEnchantLevelDisabled'
  | 'itemById'
  | 'deletePrizeEntryId'
  | 'setDeletePrizeEntryId'
  | 'deletePrizeRow'
  | 'confirmRemovePrize'
  | 'keyValuesModalOpen'
  | 'setKeyValuesModalOpen'
  | 'keyValuesDraft'
  | 'setKeyValuesDraft'
  | 'keyValuesModalError'
  | 'keyValuesSaving'
  | 'applyKeyValuesModal'
  | 'copyFromOpen'
  | 'setCopyFromOpen'
  | 'copyFromCrates'
  | 'copyFromSourceId'
  | 'setCopyFromSourceId'
  | 'copyFromError'
  | 'applyCopyFromCrate'
>

export function CrateEditorModals(props: ModalsSlice) {
  const {
    prizeModalOpen,
    setPrizeModalOpen,
    prizeModalRow,
    prizeModalAmountDraft,
    setPrizeModalAmountDraft,
    prizeModalEnchantsDraft,
    prizeModalError,
    prizeModalIsVirtualKey,
    prizeModalCanEnchant,
    compatibleEnchants,
    applyPrizeModal,
    setPrizeModalToStack,
    selectEnchantLevelInModal,
    isEnchantLevelDisabled,
    itemById,
    deletePrizeEntryId,
    setDeletePrizeEntryId,
    deletePrizeRow,
    confirmRemovePrize,
    keyValuesModalOpen,
    setKeyValuesModalOpen,
    keyValuesDraft,
    setKeyValuesDraft,
    keyValuesModalError,
    keyValuesSaving,
    applyKeyValuesModal,
    copyFromOpen,
    setCopyFromOpen,
    copyFromCrates,
    copyFromSourceId,
    setCopyFromSourceId,
    copyFromError,
    applyCopyFromCrate,
  } = props

  return (
    <>
      <Modal
        opened={prizeModalOpen}
        onClose={() => setPrizeModalOpen(false)}
        title="Edit prize"
        size="md"
        styles={{
          body: { maxHeight: 'none', overflow: 'visible' },
          content: { overflow: 'visible' },
        }}
      >
        <Stack gap="sm">
          {prizeModalRow && (
            <Text size="sm" c="dimmed">
              {formatPrizeListLabel(prizeModalRow, prizeModalAmountDraft, itemById, prizeModalEnchantsDraft)}
            </Text>
          )}
          <Stack gap={4}>
            <Text size="sm" fw={500}>
              Amount
            </Text>
            <Text size="xs" c="dimmed">
              {prizeModalIsVirtualKey
                ? 'Whole number — virtual keys granted per win (cc give virtual …)'
                : 'Use a number (e.g. 64) or range (e.g. 3-6)'}
            </Text>
            <Group gap="sm" align="center" wrap="nowrap">
              <TextInput
                w={96}
                value={prizeModalAmountDraft}
                onChange={(e) => setPrizeModalAmountDraft(e.currentTarget.value)}
              />
              {!prizeModalIsVirtualKey && (
                <Anchor size="sm" onClick={setPrizeModalToStack}>
                  Set as stack
                </Anchor>
              )}
            </Group>
          </Stack>

          {prizeModalIsVirtualKey && (
            <Text size="xs" c="dimmed">
              Virtual crate key — reward is granted via command, not an inventory item stack. Set dollar
              values under Keys → Set values (shared across all crates).
            </Text>
          )}

          {prizeModalRow && isEnchantedBookCatalogId(prizeModalRow.itemId) && (
            <Text size="xs" c="dimmed">
              Enchantments are defined by this enchanted book item — edit amount only.
            </Text>
          )}

          {prizeModalRow && !isEnchantedBookCatalogId(prizeModalRow.itemId) && !prizeModalCanEnchant && (
            <Text size="xs" c="dimmed">
              This item cannot receive enchantments.
            </Text>
          )}

          {prizeModalCanEnchant && (
            <Stack gap="sm">
              <Text size="sm" fw={500}>
                Enchantments
              </Text>
              <Text size="xs" c="dimmed">
                Choose a level to apply; tap the same level again to remove.
              </Text>
              {compatibleEnchants.length === 0 ? (
                <Text size="xs" c="dimmed">
                  No compatible enchantments for this item.
                </Text>
              ) : (
                <Stack gap={2}>
                  {compatibleEnchants.map((e) => {
                    const selectedLevel = prizeModalEnchantsDraft[e.id]
                    return (
                      <Group key={e.id} gap="sm" wrap="nowrap" justify="space-between" align="center">
                        <Text size="sm" lineClamp={1} style={{ flex: 1, minWidth: 0 }}>
                          {e.name}
                        </Text>
                        <Group gap={4} wrap="nowrap" justify="flex-end" style={{ flexShrink: 0 }}>
                          {Array.from({ length: e.maxLevel }, (_, i) => i + 1).map((lvl) => {
                            const selected = selectedLevel === lvl
                            const disabled = isEnchantLevelDisabled(e.id, lvl)
                            return (
                              <Button
                                key={lvl}
                                size="compact-xs"
                                variant={selected ? 'filled' : 'default'}
                                px={6}
                                miw={24}
                                disabled={disabled}
                                aria-label={`${e.name} level ${lvl}`}
                                aria-pressed={selected}
                                onClick={() => selectEnchantLevelInModal(e.id, lvl)}
                              >
                                {lvl}
                              </Button>
                            )
                          })}
                        </Group>
                      </Group>
                    )
                  })}
                </Stack>
              )}
            </Stack>
          )}

          {prizeModalError && (
            <Text size="sm" c="red">
              {prizeModalError}
            </Text>
          )}
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setPrizeModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={applyPrizeModal}>Save</Button>
          </Group>
        </Stack>
      </Modal>

      <Modal
        title="Remove prize"
        opened={deletePrizeEntryId !== null}
        onClose={() => setDeletePrizeEntryId(null)}
      >
        {deletePrizeRow && (
          <Stack gap="md">
            <Text size="sm">
              Remove{' '}
              <Text span fw={600}>
                {formatPrizeListLabel(
                  deletePrizeRow,
                  deletePrizeRow.override?.amount ?? '1',
                  itemById,
                  deletePrizeRow.override?.enchantments
                )}
              </Text>{' '}
              from this crate?
            </Text>
            <Group justify="flex-end" gap="sm">
              <Button variant="default" onClick={() => setDeletePrizeEntryId(null)}>
                Cancel
              </Button>
              <Button color="red" leftSection={<IconTrash size={16} />} onClick={confirmRemovePrize}>
                Remove
              </Button>
            </Group>
          </Stack>
        )}
      </Modal>

      <Modal
        title="Copy prizes from another crate"
        opened={copyFromOpen}
        onClose={() => setCopyFromOpen(false)}
        size="sm"
      >
        <Stack gap="sm">
          <Text size="sm" c="dimmed">
            Appends that crate&apos;s prizes to this one, including weight, amount, and enchantments.
          </Text>
          {copyFromCrates.length === 0 ? (
            <Text size="sm">No other crates yet.</Text>
          ) : (
            <Select
              label="Crate"
              placeholder="Pick a crate"
              searchable
              data={copyFromCrates.map((c) => ({
                value: c.id,
                label: `${c.name} (${c.selectedPrizeEntries?.length ?? 0} prizes)`,
              }))}
              value={copyFromSourceId}
              onChange={setCopyFromSourceId}
            />
          )}
          {copyFromError && (
            <Text size="sm" c="red">
              {copyFromError}
            </Text>
          )}
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setCopyFromOpen(false)}>
              Cancel
            </Button>
            <Button onClick={applyCopyFromCrate} disabled={!copyFromSourceId}>
              Copy prizes
            </Button>
          </Group>
        </Stack>
      </Modal>

      <Modal
        title="Virtual key values"
        opened={keyValuesModalOpen}
        onClose={() => !keyValuesSaving && setKeyValuesModalOpen(false)}
        size="sm"
      >
        <Stack gap="sm">
          <Text size="sm" c="dimmed">
            Editor-only dollar values per key type. Used for prize Value, sorting, and pool totals on every crate.
            Row value = unit value × keys granted (amount).
          </Text>
          {CRATE_VIRTUAL_KEY_PRESETS.map((preset) => (
            <NumberInput
              key={preset.id}
              label={preset.listLabel}
              min={0}
              decimalScale={2}
              allowNegative={false}
              value={keyValuesDraft[preset.id] === '' ? '' : Number(keyValuesDraft[preset.id])}
              onChange={(v) =>
                setKeyValuesDraft((prev) => ({
                  ...prev,
                  [preset.id]: v === '' || v === undefined ? '' : String(v),
                }))
              }
            />
          ))}
          {keyValuesModalError && (
            <Text size="sm" c="red">
              {keyValuesModalError}
            </Text>
          )}
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setKeyValuesModalOpen(false)} disabled={keyValuesSaving}>
              Cancel
            </Button>
            <Button onClick={() => void applyKeyValuesModal()} loading={keyValuesSaving}>
              Save
            </Button>
          </Group>
        </Stack>
      </Modal>
    </>
  )
}
