import { type ChangeEvent } from 'react'
import {
  Box,
  Button,
  Group,
  Paper,
  ScrollArea,
  Select,
  Stack,
  Text,
  TextInput,
} from '@mantine/core'
import {
  CHANCE_STEP,
  DEFAULT_ITEM_CHANCE,
  LEVEL_BANDS,
  inferLevelBand,
  parseAverageAmount,
} from './dropTableEditorUtils'
import type { DropTableEditorModel } from './useDropTableEditor'

type OverrideSlice = Pick<
  DropTableEditorModel,
  | 'sortedSelectedEntries'
  | 'selectedItemsDraft'
  | 'visibleLevelFilter'
  | 'setVisibleLevelFilter'
  | 'dropTableStats'
  | 'nudgeLevelChance'
  | 'selectedSortColumn'
  | 'selectedSortDirection'
  | 'toggleSelectedSort'
  | 'itemById'
  | 'removeItem'
  | 'nudgeItemChance'
  | 'setItemAmount'
  | 'setItemLevelBand'
>

export function DropTableOverridePanel(props: OverrideSlice) {
  const {
    sortedSelectedEntries,
    selectedItemsDraft,
    visibleLevelFilter,
    setVisibleLevelFilter,
    dropTableStats,
    nudgeLevelChance,
    selectedSortColumn,
    selectedSortDirection,
    toggleSelectedSort,
    itemById,
    removeItem,
    nudgeItemChance,
    setItemAmount,
    setItemLevelBand,
  } = props

  return (
    <Paper
      withBorder
      p="sm"
      style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}
    >
      <Text fw={600} size="sm" mb="xs">
        Selected items ({sortedSelectedEntries.length}
        {visibleLevelFilter ? ` of ${selectedItemsDraft.length}` : ''})
      </Text>
      <Paper withBorder p="xs" mb="xs">
        <Stack gap={2}>
          <Text size="sm" fw={600}>
            Drop Table Stats
          </Text>
          <Text size="xs" c="dimmed">
            Based on total item chance sum (for cap-select: 1 style behavior).
          </Text>
          <Text size="xs" c="dimmed" mt={4}>
            Per level band:
          </Text>
          {dropTableStats.perLevel.map((band) => (
            <Text key={band.level} size="xs">
              L{band.level} ({LEVEL_BANDS[band.level - 1].min}-{LEVEL_BANDS[band.level - 1].max}) [{band.itemCount}{' '}
              {band.itemCount === 1 ? 'item' : 'items'}]:{' '}
              {(band.totalChance * 100).toFixed(2)}% ({band.oneInKills ? `~1 in ${Math.max(1, Math.round(band.oneInKills))}` : 'no drops'})
            </Text>
          ))}
        </Stack>
      </Paper>
      <Group mb="xs" gap="xs" align="end">
        <Select
          label="Show only level"
          placeholder="None"
          clearable
          value={visibleLevelFilter}
          onChange={setVisibleLevelFilter}
          data={LEVEL_BANDS.map((band) => ({
            value: String(band.level),
            label: `L${band.level} (${band.min}-${band.max})`,
          }))}
          w={220}
        />
        <Group gap={4} mb={6}>
          <Button
            size="compact-xs"
            variant="default"
            disabled={!visibleLevelFilter}
            onClick={() => {
              const level = Number(visibleLevelFilter)
              if (!Number.isFinite(level) || level < 1 || level > 5) return
              nudgeLevelChance(level as 1 | 2 | 3 | 4 | 5, -CHANCE_STEP)
            }}
            title="Decrease all item chances in this level by 0.10%"
          >
            -0.10%
          </Button>
          <Button
            size="compact-xs"
            variant="default"
            disabled={!visibleLevelFilter}
            onClick={() => {
              const level = Number(visibleLevelFilter)
              if (!Number.isFinite(level) || level < 1 || level > 5) return
              nudgeLevelChance(level as 1 | 2 | 3 | 4 | 5, CHANCE_STEP)
            }}
            title="Increase all item chances in this level by 0.10%"
          >
            +0.10%
          </Button>
        </Group>
        {visibleLevelFilter && (
          <Text size="xs" c="dimmed" mb={6}>
            Preview filter only (saved data unchanged)
          </Text>
        )}
      </Group>
      <Group wrap="nowrap" mb="xs">
        <Button
          size="compact-xs"
          variant="subtle"
          c="dimmed"
          fw={600}
          onClick={() => toggleSelectedSort('itemId')}
          style={{ flex: 1 }}
          styles={{
            inner: { justifyContent: 'flex-start' },
            label: { textAlign: 'left', width: '100%' },
          }}
        >
          Item ID {selectedSortColumn === 'itemId' ? (selectedSortDirection === 'asc' ? '↑' : '↓') : ''}
        </Button>
        <Button
          size="compact-xs"
          variant="subtle"
          c="dimmed"
          fw={600}
          onClick={() => toggleSelectedSort('unitBuy')}
          w={78}
          styles={{
            inner: { justifyContent: 'flex-start' },
            label: { textAlign: 'left', width: '100%' },
          }}
        >
          Price {selectedSortColumn === 'unitBuy' ? (selectedSortDirection === 'asc' ? '↑' : '↓') : ''}
        </Button>
        <Button
          size="compact-xs"
          variant="subtle"
          c="dimmed"
          fw={600}
          onClick={() => toggleSelectedSort('chance')}
          w={82}
          styles={{
            inner: { justifyContent: 'flex-start' },
            label: { textAlign: 'left', width: '100%' },
          }}
        >
          Chance {selectedSortColumn === 'chance' ? (selectedSortDirection === 'asc' ? '↑' : '↓') : ''}
        </Button>
        <Button
          size="compact-xs"
          variant="subtle"
          c="dimmed"
          fw={600}
          onClick={() => toggleSelectedSort('avgValue')}
          w={90}
          styles={{
            inner: { justifyContent: 'flex-start' },
            label: { textAlign: 'left', width: '100%' },
          }}
        >
          Avg Value {selectedSortColumn === 'avgValue' ? (selectedSortDirection === 'asc' ? '↑' : '↓') : ''}
        </Button>
        <Text size="xs" c="dimmed" w={56} ta="left">
          Amount
        </Text>
        <Text size="xs" c="dimmed" w={160} ta="left">
          Levels
        </Text>
        <Box w={24} />
      </Group>
      <ScrollArea style={{ flex: 1, minHeight: 0 }}>
        <Stack gap={2}>
          {sortedSelectedEntries.map((entry) => {
            const meta = itemById.get(entry.itemId)
            const override = entry.override
            const unitBuy = meta?.unitBuy
            const effectiveChance =
              typeof override?.chance === 'number' && Number.isFinite(override.chance)
                ? override.chance
                : DEFAULT_ITEM_CHANCE
            const avgAmount = parseAverageAmount(override?.amount)
            const avgValue =
              typeof unitBuy === 'number' && Number.isFinite(unitBuy) && typeof avgAmount === 'number'
                ? unitBuy * avgAmount
                : undefined
            const selectedLevelBand = inferLevelBand(override?.minLevel, override?.maxLevel)
            return (
              <Stack key={entry.entryId} gap={2} py={2}>
                <Group wrap="nowrap">
                  <Text size="sm" style={{ flex: 1 }} lineClamp={1}>
                    {entry.itemId}
                  </Text>
                  <Text size="sm" c="dimmed" w={78}>
                    {typeof unitBuy === 'number' ? `$${unitBuy}` : '-'}
                  </Text>
                  <Group gap={4} w={82} wrap="nowrap">
                    <Button
                      size="compact-xs"
                      variant="default"
                      px={0}
                      miw={16}
                      onClick={() => nudgeItemChance(entry.entryId, -CHANCE_STEP)}
                    >
                      -
                    </Button>
                    <Text size="sm" c="blue.4" style={{ flex: 1, textAlign: 'center' }}>
                      {typeof effectiveChance === 'number' ? `${(effectiveChance * 100).toFixed(2)}%` : '-'}
                    </Text>
                    <Button
                      size="compact-xs"
                      variant="default"
                      px={0}
                      miw={16}
                      onClick={() => nudgeItemChance(entry.entryId, CHANCE_STEP)}
                    >
                      +
                    </Button>
                  </Group>
                  <Text size="sm" c="grape.4" w={90}>
                    {typeof avgValue === 'number' ? `$${avgValue.toFixed(2)}` : '-'}
                  </Text>
                  <TextInput
                    w={56}
                    size="xs"
                    value={String(override?.amount ?? '')}
                    onChange={(e: ChangeEvent<HTMLInputElement>) =>
                      setItemAmount(entry.entryId, e.currentTarget.value)
                    }
                    placeholder="1"
                  />
                  <Group gap={4} w={160} wrap="nowrap">
                    {LEVEL_BANDS.map((band) => (
                      <Button
                        key={band.level}
                        size="compact-xs"
                        variant={selectedLevelBand === band.level ? 'filled' : 'default'}
                        px={6}
                        miw={24}
                        onClick={() => setItemLevelBand(entry.entryId, band.level)}
                        title={`Level ${band.level}: ${band.min}-${band.max}`}
                      >
                        {band.level}
                      </Button>
                    ))}
                  </Group>
                  <Button
                    size="compact-xs"
                    variant="subtle"
                    color="red"
                    px={6}
                    miw={24}
                    onClick={() => removeItem(entry.entryId)}
                    title="Remove this entry"
                  >
                    x
                  </Button>
                </Group>
              </Stack>
            )
          })}
          {selectedItemsDraft.length === 0 && (
            <Text size="sm" c="dimmed">
              No items selected yet.
            </Text>
          )}
        </Stack>
      </ScrollArea>
    </Paper>
  )
}
