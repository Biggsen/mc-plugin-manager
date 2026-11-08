import {
  ActionIcon,
  Badge,
  Button,
  Group,
  Paper,
  ScrollArea,
  Stack,
  Text,
  TextInput,
  UnstyledButton,
} from '@mantine/core'
import { IconPencil, IconTrash } from '@tabler/icons-react'
import { isVirtualKeyPrize } from '@shared/crateKeyPresets'
import {
  WEIGHT_STEP,
  formatEnchantTagLabel,
  formatMoneyAmount,
  formatPrizeCategoryLabel,
  formatPrizeListLabel,
  formatPrizeValue,
  formatWeightPercent,
  getEntryWeight,
  sortedEnchantmentEntries,
} from './crateEditorUtils'
import type { CrateEditorModel } from './useCrateEditor'

type PrizeListSlice = Pick<
  CrateEditorModel,
  | 'selectedEntriesDraft'
  | 'sortedSelectedEntries'
  | 'prizePoolStats'
  | 'totalPrizeWeight'
  | 'prizeSortColumn'
  | 'togglePrizeSort'
  | 'prizeSortButtonLabel'
  | 'copyListError'
  | 'copyPrizesList'
  | 'copyFromLoading'
  | 'openCopyFromModal'
  | 'itemById'
  | 'enchantsById'
  | 'virtualKeyValues'
  | 'editingWeightEntryId'
  | 'editingWeightDraft'
  | 'setEditingWeightDraft'
  | 'nudgeWeight'
  | 'startEditWeight'
  | 'cancelWeightEdit'
  | 'commitWeightEdit'
  | 'openPrizeModal'
  | 'setDeletePrizeEntryId'
>

export function CratePrizeList(props: PrizeListSlice) {
  const {
    selectedEntriesDraft,
    sortedSelectedEntries,
    prizePoolStats,
    totalPrizeWeight,
    prizeSortColumn,
    togglePrizeSort,
    prizeSortButtonLabel,
    copyListError,
    copyPrizesList,
    copyFromLoading,
    openCopyFromModal,
    itemById,
    enchantsById,
    virtualKeyValues,
    editingWeightEntryId,
    editingWeightDraft,
    setEditingWeightDraft,
    nudgeWeight,
    startEditWeight,
    cancelWeightEdit,
    commitWeightEdit,
    openPrizeModal,
    setDeletePrizeEntryId,
  } = props

  return (
    <Paper withBorder p="sm" style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>
      <Group justify="space-between" align="flex-start" wrap="wrap" gap="xs" mb="xs">
        <Text fw={600} size="sm">
          Prizes ({selectedEntriesDraft.length})
        </Text>
        {selectedEntriesDraft.length > 0 && (
          <Group gap="md" wrap="wrap" justify="flex-end">
            <Text size="sm" c="dimmed">
              Total weight:{' '}
              <Text span fw={600} c="inherit">
                {prizePoolStats.totalWeight}
              </Text>
            </Text>
            <Text size="sm" c="dimmed">
              Total value:{' '}
              <Text span fw={600} c="grape.4">
                {prizePoolStats.totalValue != null
                  ? `$${formatMoneyAmount(prizePoolStats.totalValue)}`
                  : '—'}
              </Text>
            </Text>
            <Text size="sm" c="dimmed">
              Avg value (by weight):{' '}
              <Text span fw={600} c="grape.4">
                {prizePoolStats.averageValueByWeight != null
                  ? `$${formatMoneyAmount(prizePoolStats.averageValueByWeight)}`
                  : '—'}
              </Text>
            </Text>
            {prizePoolStats.missingValueCount > 0 && (
              <Text size="xs" c="dimmed">
                {prizePoolStats.missingValueCount} without catalog value
              </Text>
            )}
          </Group>
        )}
      </Group>
      <Text size="xs" c="dimmed" mb="xs">
        Add items from the catalog or virtual keys under Keys. Use weight and edit prize per row; defaults apply at
        build time.
      </Text>
      {copyListError && (
        <Text size="xs" c="red" mb="xs">
          {copyListError}
        </Text>
      )}
      <Group gap="xs" mb="sm" wrap="wrap" align="center">
        <Text size="sm" c="dimmed">
          Sort by:
        </Text>
        <Button.Group>
          <Button
            size="compact-sm"
            variant={prizeSortColumn === 'value' ? 'filled' : 'default'}
            onClick={() => togglePrizeSort('value')}
          >
            {prizeSortButtonLabel('value')}
          </Button>
          <Button
            size="compact-sm"
            variant={prizeSortColumn === 'weight' ? 'filled' : 'default'}
            onClick={() => togglePrizeSort('weight')}
          >
            {prizeSortButtonLabel('weight')}
          </Button>
          <Button
            size="compact-sm"
            variant={prizeSortColumn === 'chance' ? 'filled' : 'default'}
            onClick={() => togglePrizeSort('chance')}
          >
            {prizeSortButtonLabel('chance')}
          </Button>
          <Button
            size="compact-sm"
            variant={prizeSortColumn === 'none' ? 'filled' : 'default'}
            onClick={() => togglePrizeSort('none')}
          >
            None
          </Button>
        </Button.Group>
        <Button
          size="compact-sm"
          variant="default"
          disabled={selectedEntriesDraft.length === 0}
          onClick={() => void copyPrizesList()}
        >
          Copy list
        </Button>
        <Button
          size="compact-sm"
          variant="default"
          loading={copyFromLoading}
          onClick={() => void openCopyFromModal()}
        >
          Copy from crate
        </Button>
      </Group>
      <ScrollArea style={{ flex: 1, minHeight: 0 }}>
        <Stack gap={6}>
          {sortedSelectedEntries.map((row) => {
            const weight = getEntryWeight(row)
            const weightPercent = formatWeightPercent(weight, totalPrizeWeight)
            const amount = row.override?.amount !== undefined ? row.override.amount : '1'
            const label = formatPrizeListLabel(row, amount, itemById, row.override?.enchantments)
            const valueLabel = formatPrizeValue(row, itemById, virtualKeyValues)
            const categoryLabel = formatPrizeCategoryLabel(row, itemById)
            const enchantTags = isVirtualKeyPrize(row)
              ? []
              : sortedEnchantmentEntries(row.override?.enchantments)
            return (
              <Paper key={row.entryId} withBorder p="xs">
                <Group wrap="nowrap" gap="sm" justify="space-between" align="flex-start">
                  <Stack gap={4} style={{ flex: 1, minWidth: 0 }}>
                    <Text size="sm" fw={600} lineClamp={1}>
                      {label}
                    </Text>
                    {(categoryLabel != null || valueLabel != null) && (
                      <Text size="xs" c="dimmed">
                        {categoryLabel != null && <>Category: {categoryLabel}</>}
                        {categoryLabel != null && valueLabel != null && ' · '}
                        {valueLabel != null && <>Value: {valueLabel}</>}
                      </Text>
                    )}
                    {enchantTags.length > 0 && (
                      <Group gap={6}>
                        {enchantTags.map(([enchantId, level]) => (
                          <Badge
                            key={enchantId}
                            size="sm"
                            variant="outline"
                            radius="sm"
                            styles={{ label: { textTransform: 'none', fontWeight: 600 } }}
                          >
                            {formatEnchantTagLabel(enchantId, level, enchantsById)}
                          </Badge>
                        ))}
                      </Group>
                    )}
                  </Stack>
                  <Group gap={6} wrap="nowrap" style={{ flexShrink: 0 }}>
                    <Group gap={4} wrap="nowrap">
                      <ActionIcon
                        size="sm"
                        variant="default"
                        aria-label="Decrease weight"
                        onClick={() => nudgeWeight(row.entryId, -WEIGHT_STEP)}
                      >
                        −
                      </ActionIcon>
                      {editingWeightEntryId === row.entryId ? (
                        <TextInput
                          size="xs"
                          w={44}
                          value={editingWeightDraft}
                          onChange={(e) =>
                            setEditingWeightDraft(e.currentTarget.value.replace(/[^\d]/g, ''))
                          }
                          onBlur={() => commitWeightEdit(row.entryId)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault()
                              commitWeightEdit(row.entryId)
                            }
                            if (e.key === 'Escape') cancelWeightEdit()
                          }}
                          styles={{ input: { textAlign: 'center', fontWeight: 600 } }}
                          autoFocus
                          aria-label="Weight"
                        />
                      ) : (
                        <UnstyledButton
                          onClick={() => startEditWeight(row.entryId, weight)}
                          aria-label="Edit weight"
                          style={{ width: 32 }}
                        >
                          <Text size="sm" fw={600} ta="center" style={{ cursor: 'text' }}>
                            {weight}
                          </Text>
                        </UnstyledButton>
                      )}
                      <ActionIcon
                        size="sm"
                        variant="default"
                        aria-label="Increase weight"
                        onClick={() => nudgeWeight(row.entryId, WEIGHT_STEP)}
                      >
                        +
                      </ActionIcon>
                    </Group>
                    <Text size="sm" c="dimmed" w={44} ta="right">
                      {weightPercent}
                    </Text>
                    <Group gap={6} wrap="nowrap" ml={48}>
                      <ActionIcon
                        size="sm"
                        variant="default"
                        aria-label="Edit prize"
                        onClick={() => openPrizeModal(row.entryId)}
                      >
                        <IconPencil size={16} />
                      </ActionIcon>
                      <ActionIcon
                        size="sm"
                        variant="default"
                        color="red"
                        aria-label="Remove prize"
                        onClick={() => setDeletePrizeEntryId(row.entryId)}
                      >
                        <IconTrash size={16} />
                      </ActionIcon>
                    </Group>
                  </Group>
                </Group>
              </Paper>
            )
          })}
          {selectedEntriesDraft.length === 0 && (
            <Text size="sm" c="dimmed">
              No prizes yet — add items from the catalog.
            </Text>
          )}
        </Stack>
      </ScrollArea>
    </Paper>
  )
}
