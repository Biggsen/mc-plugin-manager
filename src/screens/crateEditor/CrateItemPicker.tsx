import {
  Anchor,
  Box,
  Button,
  Collapse,
  Group,
  NumberInput,
  Paper,
  ScrollArea,
  Select,
  Text,
  TextInput,
  UnstyledButton,
} from '@mantine/core'
import { CRATE_VIRTUAL_KEY_PRESETS } from '@shared/crateKeyPresets'
import styles from '../DropTableEditorScreen.module.css'
import { LIST_ROW_HEIGHT } from './crateEditorUtils'
import type { CrateEditorModel } from './useCrateEditor'
import type { ItemIndexEntry } from '../../types'

type PickerSlice = Pick<
  CrateEditorModel,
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
  | 'listViewportRef'
  | 'setListScrollTop'
  | 'searchResults'
  | 'virtualItems'
  | 'virtualRange'
  | 'selectedIds'
  | 'addItem'
  | 'addKeyPrize'
  | 'addedVirtualKeyIds'
  | 'keysSectionOpen'
  | 'setKeysSectionOpen'
  | 'openKeyValuesModal'
>

export function CrateItemPicker(props: PickerSlice) {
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
    listViewportRef,
    setListScrollTop,
    searchResults,
    virtualItems,
    virtualRange,
    selectedIds,
    addItem,
    addKeyPrize,
    addedVirtualKeyIds,
    keysSectionOpen,
    setKeysSectionOpen,
    openKeyValuesModal,
  } = props

  return (
    <Paper withBorder p="sm" style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>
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
          placeholder="All"
          style={{ flex: 1 }}
        />
        <NumberInput label="Min $" value={minPriceFilter} onChange={setMinPriceFilter} min={0} w={90} />
        <NumberInput label="Max $" value={maxPriceFilter} onChange={setMaxPriceFilter} min={0} w={90} />
      </Group>
      <Group mb="xs" gap="xs">
        <Button variant="light" onClick={addRandomItem}>
          Random item
        </Button>
        <Button variant="light" onClick={addAllItems}>
          Add all
        </Button>
      </Group>
      <Group justify="space-between" align="center" mb="xs" wrap="nowrap">
        <UnstyledButton type="button" onClick={() => setKeysSectionOpen((open) => !open)}>
          <Text size="sm" fw={600}>
            Keys {keysSectionOpen ? '▾' : '▸'}
          </Text>
        </UnstyledButton>
        <Anchor size="sm" onClick={openKeyValuesModal}>
          Set values
        </Anchor>
      </Group>
      <Collapse in={keysSectionOpen}>
        <Group gap="xs" mb="xs">
          {CRATE_VIRTUAL_KEY_PRESETS.map((preset) => {
            const added = addedVirtualKeyIds.has(preset.id)
            return (
              <Button
                key={preset.id}
                variant={added ? 'filled' : 'light'}
                size="compact-sm"
                onClick={() => addKeyPrize(preset.id)}
                aria-pressed={added}
              >
                {preset.buttonLabel}
              </Button>
            )
          })}
        </Group>
      </Collapse>
      <TextInput
        placeholder="Search by name or ID..."
        value={search}
        onChange={(e) => setSearch(e.currentTarget.value)}
        mb="xs"
      />
      <ScrollArea
        style={{ flex: 1, minHeight: 0 }}
        offsetScrollbars
        viewportRef={listViewportRef}
        onScrollPositionChange={({ y }) => setListScrollTop(y)}
      >
        <Box style={{ position: 'relative', height: searchResults.length * LIST_ROW_HEIGHT }}>
          {virtualItems.map((it: ItemIndexEntry, localIdx: number) => {
            const idx = virtualRange.start + localIdx
            const selected = selectedIds.has(it.id)
            const rowClass = `${styles.row} ${selected ? styles.rowSelected : styles.rowUnselected} ${
              !selected && idx % 2 === 1 ? styles.rowOdd : ''
            }`
            return (
              <UnstyledButton
                key={it.id}
                onClick={() => addItem(it.id)}
                className={rowClass}
                style={{ top: idx * LIST_ROW_HEIGHT, height: LIST_ROW_HEIGHT }}
              >
                <Group justify="space-between" wrap="nowrap" px={4} h="100%">
                  <Text size="sm" lineClamp={1} style={{ flex: 1 }}>
                    {it.name}
                  </Text>
                  <Text size="xs" c="dimmed" w={70}>
                    {typeof it.unitBuy === 'number' ? `$${it.unitBuy}` : '-'}
                  </Text>
                </Group>
              </UnstyledButton>
            )
          })}
        </Box>
      </ScrollArea>
    </Paper>
  )
}
