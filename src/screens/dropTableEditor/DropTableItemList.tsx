import {
  Box,
  Button,
  Group,
  NumberInput,
  Paper,
  ScrollArea,
  Select,
  Stack,
  Text,
  TextInput,
  UnstyledButton,
} from '@mantine/core'
import styles from '../DropTableEditorScreen.module.css'
import { LIST_ROW_HEIGHT } from './dropTableEditorUtils'
import type { DropTableEditorModel } from './useDropTableEditor'
import type { ItemIndexEntry } from '../../types'

type ItemListSlice = Pick<
  DropTableEditorModel,
  | 'categoryFilter'
  | 'setCategoryFilter'
  | 'categoryOptions'
  | 'minPriceFilter'
  | 'setMinPriceFilter'
  | 'maxPriceFilter'
  | 'setMaxPriceFilter'
  | 'search'
  | 'setSearch'
  | 'addRandomItem'
  | 'addAllItems'
  | 'sortColumn'
  | 'sortDirection'
  | 'toggleSort'
  | 'listViewportRef'
  | 'setListScrollTop'
  | 'searchResults'
  | 'virtualItems'
  | 'virtualRange'
  | 'selectedItemsDraft'
  | 'toggleItem'
>

export function DropTableItemList(props: ItemListSlice) {
  const {
    categoryFilter,
    setCategoryFilter,
    categoryOptions,
    minPriceFilter,
    setMinPriceFilter,
    maxPriceFilter,
    setMaxPriceFilter,
    search,
    setSearch,
    addRandomItem,
    addAllItems,
    sortColumn,
    sortDirection,
    toggleSort,
    listViewportRef,
    setListScrollTop,
    searchResults,
    virtualItems,
    virtualRange,
    selectedItemsDraft,
    toggleItem,
  } = props

  return (
    <Paper
      withBorder
      p="sm"
      style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}
    >
      <Text fw={600} size="sm" mb="xs">
        Add items
      </Text>
      <Group mb="xs">
        <Select
          data={categoryOptions}
          value={categoryFilter}
          onChange={setCategoryFilter}
          clearable
          searchable
          label="Category"
          placeholder="All categories"
          style={{ flex: 1 }}
        />
        <NumberInput
          label="Min price"
          value={minPriceFilter}
          onChange={setMinPriceFilter}
          min={0}
          placeholder="Any"
          w={120}
        />
        <NumberInput
          label="Max price"
          value={maxPriceFilter}
          onChange={setMaxPriceFilter}
          min={0}
          placeholder="Any"
          w={120}
        />
      </Group>
      <Group mb="xs" gap="xs">
        <Button variant="light" onClick={addRandomItem}>
          Add a random item
        </Button>
        <Button variant="light" onClick={addAllItems}>
          Add all
        </Button>
      </Group>
      <TextInput
        placeholder="Search by item name or ID..."
        value={search}
        onChange={(e) => setSearch(e.currentTarget.value)}
      />
      <ScrollArea
        style={{ flex: 1, minHeight: 0 }}
        mt="xs"
        offsetScrollbars
        scrollbarSize={10}
        viewportRef={listViewportRef}
        onScrollPositionChange={({ y }) => setListScrollTop(y)}
      >
        <Stack gap={4} pr={10}>
          <Group
            wrap="nowrap"
            px={4}
            style={{
              position: 'sticky',
              top: 0,
              zIndex: 2,
              backgroundColor: 'var(--mantine-color-body)',
            }}
          >
            <Button
              size="compact-xs"
              variant="subtle"
              c="dimmed"
              fw={600}
              onClick={() => toggleSort('name')}
              style={{ flex: 1 }}
              styles={{
                inner: { justifyContent: 'flex-start' },
                label: { textAlign: 'left', width: '100%' },
              }}
            >
              Name {sortColumn === 'name' ? (sortDirection === 'asc' ? '↑' : '↓') : ''}
            </Button>
            <Button
              size="compact-xs"
              variant="subtle"
              c="dimmed"
              fw={600}
              onClick={() => toggleSort('category')}
              w={100}
              styles={{
                inner: { justifyContent: 'flex-start' },
                label: { textAlign: 'left', width: '100%' },
              }}
            >
              Category {sortColumn === 'category' ? (sortDirection === 'asc' ? '↑' : '↓') : ''}
            </Button>
            <Button
              size="compact-xs"
              variant="subtle"
              c="dimmed"
              fw={600}
              onClick={() => toggleSort('unitBuy')}
              w={80}
              styles={{
                inner: { justifyContent: 'flex-start' },
                label: { textAlign: 'left', width: '100%' },
              }}
            >
              Price {sortColumn === 'unitBuy' ? (sortDirection === 'asc' ? '↑' : '↓') : ''}
            </Button>
          </Group>
          <Box style={{ position: 'relative', height: searchResults.length * LIST_ROW_HEIGHT }}>
            {virtualItems.map((it: ItemIndexEntry, localIdx: number) => {
              const idx = virtualRange.start + localIdx
              const selected = selectedItemsDraft.includes(it.id)
              const rowClass = `${styles.row} ${selected ? styles.rowSelected : styles.rowUnselected} ${
                !selected && idx % 2 === 1 ? styles.rowOdd : ''
              }`
              return (
                <UnstyledButton
                  key={it.id}
                  onClick={() => toggleItem(it.id)}
                  className={rowClass}
                  style={{
                    top: idx * LIST_ROW_HEIGHT,
                    height: LIST_ROW_HEIGHT,
                  }}
                >
                  <Group justify="space-between" wrap="nowrap" px={4} h="100%">
                    <Text size="sm" lineClamp={1} c={selected ? 'white' : undefined} style={{ flex: 1 }}>
                      {it.name}
                    </Text>
                    <Text size="sm" c={selected ? 'white' : 'dimmed'} w={100} ta="left" lineClamp={1}>
                      {it.category ?? '-'}
                    </Text>
                    <Text size="sm" c={selected ? 'white' : 'dimmed'} w={80} ta="right">
                      {typeof it.unitBuy === 'number' ? `$${it.unitBuy}` : '-'}
                    </Text>
                  </Group>
                </UnstyledButton>
              )
            })}
          </Box>
          {searchResults.length === 0 && (
            <Text size="xs" c="dimmed">
              No items match this filter.
            </Text>
          )}
        </Stack>
      </ScrollArea>
    </Paper>
  )
}
