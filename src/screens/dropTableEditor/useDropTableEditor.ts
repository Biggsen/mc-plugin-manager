import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type {
  DropTableLibraryDeleteResult,
  DropTableItemOverride,
  DropTableSelectedEntry,
  ItemIndexEntry,
} from '../../types'
import {
  DEFAULT_ITEM_CHANCE,
  LEVEL_BANDS,
  LIST_OVERSCAN_ROWS,
  LIST_ROW_HEIGHT,
  clamp,
  inferLevelBand,
  normalizeItemId,
  parseAverageAmount,
  type ItemListSortColumn,
  type SelectedSortColumn,
} from './dropTableEditorUtils'

export interface UseDropTableEditorOptions {
  tableId?: string
  onBack: () => void
  onSaved: (tableId: string) => void
}

export function useDropTableEditor({ tableId, onBack, onSaved }: UseDropTableEditorOptions) {
  const [itemsIndex, setItemsIndex] = useState<ItemIndexEntry[]>([])
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [minPriceFilter, setMinPriceFilter] = useState<number | string>('')
  const [maxPriceFilter, setMaxPriceFilter] = useState<number | string>('')
  const [sortColumn, setSortColumn] = useState<ItemListSortColumn>('name')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc')
  const [selectedSortColumn, setSelectedSortColumn] = useState<SelectedSortColumn>('itemId')
  const [selectedSortDirection, setSelectedSortDirection] = useState<'asc' | 'desc'>('asc')
  const [visibleLevelFilter, setVisibleLevelFilter] = useState<string | null>(null)

  const [nameDraft, setNameDraft] = useState('')
  const [descDraft, setDescDraft] = useState('')
  const [selectedEntriesDraft, setSelectedEntriesDraft] = useState<DropTableSelectedEntry[]>([])

  const [loadError, setLoadError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [listScrollTop, setListScrollTop] = useState(0)
  const [listViewportHeight, setListViewportHeight] = useState(420)

  const selectedItemsDraft = useMemo(
    () => selectedEntriesDraft.map((entry) => entry.itemId),
    [selectedEntriesDraft]
  )

  const tableIdRef = useRef<string | undefined>(tableId)
  const listViewportRef = useRef<HTMLDivElement | null>(null)
  const autosaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastSavedSnapshotRef = useRef<string>('')
  const isHydratingRef = useRef(true)

  const itemById = useMemo(() => {
    const m = new Map<string, ItemIndexEntry>()
    for (const it of itemsIndex) m.set(it.id, it)
    return m
  }, [itemsIndex])

  const categoryOptions = useMemo(() => {
    const categories = new Set<string>()
    for (const it of itemsIndex) {
      if (it.category?.trim()) categories.add(it.category.trim())
    }
    return [...categories].sort((a, b) => a.localeCompare(b)).map((c) => ({ value: c, label: c }))
  }, [itemsIndex])

  const searchResults = useMemo(() => {
    const q = search.trim().toLowerCase()
    const minPrice =
      typeof minPriceFilter === 'number'
        ? minPriceFilter
        : minPriceFilter === ''
          ? undefined
          : Number(minPriceFilter)
    const maxPrice =
      typeof maxPriceFilter === 'number'
        ? maxPriceFilter
        : maxPriceFilter === ''
          ? undefined
          : Number(maxPriceFilter)
    const filtered = itemsIndex
      .filter((it) => {
        const matchesSearch =
          q.length < 1 ||
          it.name.toLowerCase().includes(q) ||
          it.id.toLowerCase().includes(q) ||
          it.rawKey.toLowerCase().includes(q)
        const matchesCategory =
          !categoryFilter || (it.category?.toLowerCase() ?? '') === categoryFilter.toLowerCase()
        const unitBuy = it.unitBuy
        const matchesMin =
          minPrice === undefined || (typeof unitBuy === 'number' && Number.isFinite(unitBuy) && unitBuy >= minPrice)
        const matchesMax =
          maxPrice === undefined || (typeof unitBuy === 'number' && Number.isFinite(unitBuy) && unitBuy <= maxPrice)
        return matchesSearch && matchesCategory && matchesMin && matchesMax
      })
    filtered.sort((a, b) => {
      let base = 0
      if (sortColumn === 'name') {
        base = a.name.localeCompare(b.name)
      } else if (sortColumn === 'category') {
        base = (a.category ?? '').localeCompare(b.category ?? '')
      } else {
        const av = a.unitBuy ?? Number.POSITIVE_INFINITY
        const bv = b.unitBuy ?? Number.POSITIVE_INFINITY
        base = av - bv
      }
      return sortDirection === 'asc' ? base : -base
    })
    return filtered
  }, [itemsIndex, search, categoryFilter, minPriceFilter, maxPriceFilter, sortColumn, sortDirection])

  const visibleSelectedEntries = useMemo(() => {
    if (!visibleLevelFilter) return selectedEntriesDraft
    const level = Number(visibleLevelFilter)
    if (!Number.isFinite(level)) return selectedEntriesDraft
    return selectedEntriesDraft.filter((entry) => inferLevelBand(entry.override?.minLevel, entry.override?.maxLevel) === level)
  }, [selectedEntriesDraft, visibleLevelFilter])

  const sortedSelectedEntries = useMemo(() => {
    const next = [...visibleSelectedEntries]
    next.sort((a, b) => {
      let base = 0
      if (selectedSortColumn === 'itemId') {
        base = a.itemId.localeCompare(b.itemId)
      } else if (selectedSortColumn === 'chance') {
        const aOverride = a.override?.chance
        const bOverride = b.override?.chance
        const av =
          typeof aOverride === 'number' && Number.isFinite(aOverride)
            ? aOverride
            : DEFAULT_ITEM_CHANCE
        const bv =
          typeof bOverride === 'number' && Number.isFinite(bOverride)
            ? bOverride
            : DEFAULT_ITEM_CHANCE
        base = av - bv
      } else if (selectedSortColumn === 'avgValue') {
        const avUnitBuy = itemById.get(a.itemId)?.unitBuy
        const bvUnitBuy = itemById.get(b.itemId)?.unitBuy
        const avAmount = parseAverageAmount(a.override?.amount)
        const bvAmount = parseAverageAmount(b.override?.amount)
        const av =
          typeof avUnitBuy === 'number' && Number.isFinite(avUnitBuy) && typeof avAmount === 'number'
            ? avUnitBuy * avAmount
            : Number.NEGATIVE_INFINITY
        const bv =
          typeof bvUnitBuy === 'number' && Number.isFinite(bvUnitBuy) && typeof bvAmount === 'number'
            ? bvUnitBuy * bvAmount
            : Number.NEGATIVE_INFINITY
        base = av - bv
      } else {
        const av = itemById.get(a.itemId)?.unitBuy ?? Number.POSITIVE_INFINITY
        const bv = itemById.get(b.itemId)?.unitBuy ?? Number.POSITIVE_INFINITY
        base = av - bv
      }
      return selectedSortDirection === 'asc' ? base : -base
    })
    return next
  }, [visibleSelectedEntries, selectedSortColumn, selectedSortDirection, itemById])

  const dropTableStats = useMemo(() => {
    const perLevel = LEVEL_BANDS.map((band) => {
      let levelChance = 0
      let itemCount = 0
      for (const row of selectedEntriesDraft) {
        const chance =
          typeof row.override?.chance === 'number' && Number.isFinite(row.override.chance)
            ? row.override.chance
            : DEFAULT_ITEM_CHANCE
        const minLevel = row.override?.minLevel
        const maxLevel = row.override?.maxLevel
        const normalizedMin =
          typeof minLevel === 'number' && Number.isFinite(minLevel) ? minLevel : Number.NEGATIVE_INFINITY
        const normalizedMax =
          typeof maxLevel === 'number' && Number.isFinite(maxLevel) ? maxLevel : Number.POSITIVE_INFINITY
        const overlapsBand = normalizedMin <= band.max && normalizedMax >= band.min
        if (overlapsBand) {
          levelChance += chance
          itemCount += 1
        }
      }
      const levelOverallChance = clamp(levelChance, 0, 1)
      return {
        level: band.level,
        itemCount,
        totalChance: levelChance,
        overallChance: levelOverallChance,
        oneInKills: levelOverallChance > 0 ? 1 / levelOverallChance : undefined,
      }
    })
    return { perLevel }
  }, [selectedEntriesDraft])

  const virtualRange = useMemo(() => {
    const start = Math.max(0, Math.floor(listScrollTop / LIST_ROW_HEIGHT) - LIST_OVERSCAN_ROWS)
    const visibleCount = Math.ceil(listViewportHeight / LIST_ROW_HEIGHT) + LIST_OVERSCAN_ROWS * 2
    const end = Math.min(searchResults.length, start + visibleCount)
    return { start, end }
  }, [listScrollTop, listViewportHeight, searchResults.length])

  const virtualItems = useMemo(
    () => searchResults.slice(virtualRange.start, virtualRange.end),
    [searchResults, virtualRange.start, virtualRange.end]
  )

  function buildSavePayload() {
    const legacyOverrides: Record<string, DropTableItemOverride> = {}
    for (const row of selectedEntriesDraft) {
      if (row.override && Object.keys(row.override).length > 0 && !(row.itemId in legacyOverrides)) {
        legacyOverrides[row.itemId] = row.override
      }
    }
    return {
      name: nameDraft,
      description: descDraft,
      selectedEntries: selectedEntriesDraft,
      selectedItems: selectedItemsDraft,
      itemOverrides: legacyOverrides,
    }
  }

  function snapshotPayload(payload: {
    name: string
    description: string
    selectedEntries: DropTableSelectedEntry[]
    selectedItems: string[]
    itemOverrides: Record<string, DropTableItemOverride>
  }): string {
    return JSON.stringify(payload)
  }

  function toggleSort(column: ItemListSortColumn) {
    if (sortColumn === column) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'))
      return
    }
    setSortColumn(column)
    setSortDirection('asc')
  }

  function toggleSelectedSort(column: SelectedSortColumn) {
    if (selectedSortColumn === column) {
      setSelectedSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'))
      return
    }
    setSelectedSortColumn(column)
    setSelectedSortDirection('asc')
  }

  const load = useCallback(async () => {
    setLoadError(null)
    try {
      const idx = await window.electronAPI.scanItemIndex()
      setItemsIndex(idx.items)

      if (tableId) {
        const lib = await window.electronAPI.listDropTableLibrary()
        const row = lib.find((t) => t.id === tableId)
        if (!row) {
          setLoadError('Drop table not found')
          return
        }
        setNameDraft(row.name)
        setDescDraft(row.description ?? '')
        const selectedEntries =
          Array.isArray(row.selectedEntries) && row.selectedEntries.length > 0
            ? row.selectedEntries
            : row.selectedItems.map((itemId, idx) => ({
                entryId: `${itemId}_${idx + 1}`,
                itemId,
                override: row.itemOverrides?.[itemId] ?? row.itemOverrides?.[itemId.toLowerCase()],
              }))
        setSelectedEntriesDraft(selectedEntries)
        lastSavedSnapshotRef.current = snapshotPayload({
          name: row.name,
          description: row.description ?? '',
          selectedEntries,
          selectedItems: [...row.selectedItems],
          itemOverrides: { ...(row.itemOverrides ?? {}) },
        })
      } else {
        lastSavedSnapshotRef.current = snapshotPayload({
          name: '',
          description: '',
          selectedEntries: [],
          selectedItems: [],
          itemOverrides: {},
        })
      }
      isHydratingRef.current = false
    } catch (e: unknown) {
      setLoadError(e instanceof Error ? e.message : String(e))
    } finally {
      isHydratingRef.current = false
    }
  }, [tableId])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    const viewportEl = listViewportRef.current
    if (!viewportEl) return
    const update = () => setListViewportHeight(viewportEl.clientHeight || 420)
    update()
    const ro = new ResizeObserver(update)
    ro.observe(viewportEl)
    return () => ro.disconnect()
  }, [])

  function addItem(rawId: string) {
    const id = normalizeItemId(rawId)
    if (!id || !itemById.has(id)) return
    const usedBands = new Set<number>()
    for (const row of selectedEntriesDraft) {
      if (row.itemId !== id) continue
      const band = inferLevelBand(row.override?.minLevel, row.override?.maxLevel)
      if (band) usedBands.add(band)
    }
    const nextBand = LEVEL_BANDS.find((band) => !usedBands.has(band.level))
    const override: DropTableItemOverride | undefined = nextBand
      ? { minLevel: nextBand.min, maxLevel: nextBand.max }
      : undefined
    setSelectedEntriesDraft((prev) => [
      ...prev,
      {
        entryId: `${id}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        itemId: id,
        override,
      },
    ])
  }

  function toggleItem(rawId: string) {
    addItem(rawId)
  }

  function addRandomItem() {
    const candidates = searchResults
    if (candidates.length === 0) {
      setLoadError('No available items to add from the current list')
      return
    }
    const pick = candidates[Math.floor(Math.random() * candidates.length)]
    addItem(pick.id)
  }

  function addAllItems() {
    const toAdd = searchResults.map((it) => it.id)
    if (toAdd.length === 0) {
      setLoadError('No available items to add from the current list')
      return
    }
    for (const id of toAdd) addItem(id)
  }

  function removeItem(entryId: string) {
    setSelectedEntriesDraft((prev) => prev.filter((x) => x.entryId !== entryId))
  }

  function setItemAmount(entryId: string, amount: string) {
    setSelectedEntriesDraft((prev) =>
      prev.map((row) => {
        if (row.entryId !== entryId) return row
        const trimmed = amount.trim()
        const nextOverride: DropTableItemOverride = { ...(row.override ?? {}) }
        if (trimmed.length > 0) nextOverride.amount = trimmed
        else delete nextOverride.amount
        return { ...row, override: Object.keys(nextOverride).length > 0 ? nextOverride : undefined }
      })
    )
  }

  function nudgeItemChance(entryId: string, delta: number) {
    const override = selectedEntriesDraft.find((row) => row.entryId === entryId)?.override
    const baseChance =
      typeof override?.chance === 'number' && Number.isFinite(override.chance)
        ? override.chance
        : DEFAULT_ITEM_CHANCE
    const nextChance = clamp(baseChance + delta, 0, 1)
    setSelectedEntriesDraft((prev) =>
      prev.map((row) =>
        row.entryId === entryId
          ? {
              ...row,
              override: {
                ...(row.override ?? {}),
                chance: Number(nextChance.toFixed(6)),
              },
            }
          : row
      )
    )
  }

  function nudgeLevelChance(level: 1 | 2 | 3 | 4 | 5, delta: number) {
    setSelectedEntriesDraft((prev) =>
      prev.map((row) => {
        const band = inferLevelBand(row.override?.minLevel, row.override?.maxLevel)
        if (band !== level) return row
        const baseChance =
          typeof row.override?.chance === 'number' && Number.isFinite(row.override.chance)
            ? row.override.chance
            : DEFAULT_ITEM_CHANCE
        const nextChance = clamp(baseChance + delta, 0, 1)
        return {
          ...row,
          override: {
            ...(row.override ?? {}),
            chance: Number(nextChance.toFixed(6)),
          },
        }
      })
    )
  }

  function setItemLevelBand(entryId: string, level: 1 | 2 | 3 | 4 | 5) {
    const band = LEVEL_BANDS.find((b) => b.level === level)
    if (!band) return
    setSelectedEntriesDraft((prev) =>
      prev.map((row) =>
        row.entryId === entryId
          ? {
              ...row,
              override: {
                ...(row.override ?? {}),
                minLevel: band.min,
                maxLevel: band.max,
              },
            }
          : row
      )
    )
  }

  async function handleSave(options?: { closeAfterSave?: boolean }) {
    const closeAfterSave = options?.closeAfterSave === true
    const payload = buildSavePayload()
    setIsSaving(true)
    setLoadError(null)
    try {
      const baseId = tableIdRef.current
      if (baseId) {
        await window.electronAPI.updateDropTable({
          id: baseId,
          ...payload,
        })
        lastSavedSnapshotRef.current = snapshotPayload(payload)
        if (closeAfterSave) onSaved(baseId)
      } else {
        const created = await window.electronAPI.createDropTable({
          name: payload.name,
          description: payload.description,
        })
        await window.electronAPI.updateDropTable({
          id: created.id,
          ...payload,
        })
        tableIdRef.current = created.id
        lastSavedSnapshotRef.current = snapshotPayload(payload)
        if (closeAfterSave) onSaved(created.id)
      }
    } catch (e: unknown) {
      setLoadError(e instanceof Error ? e.message : String(e))
    } finally {
      setIsSaving(false)
    }
  }

  useEffect(() => {
    if (isHydratingRef.current) return
    const payload = buildSavePayload()
    const snapshot = snapshotPayload(payload)
    if (snapshot === lastSavedSnapshotRef.current) return

    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current)
    autosaveTimerRef.current = setTimeout(() => {
      void handleSave()
    }, 500)

    return () => {
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current)
    }
  }, [nameDraft, descDraft, selectedEntriesDraft])

  async function handleDelete() {
    const id = tableIdRef.current
    if (!id) return
    setIsDeleting(true)
    setLoadError(null)
    try {
      const res: DropTableLibraryDeleteResult = await window.electronAPI.deleteDropTable(id)
      if (!res.ok) {
        setLoadError(res.error ?? 'Failed to delete table')
        return
      }
      onBack()
    } catch (e: unknown) {
      setLoadError(e instanceof Error ? e.message : String(e))
    } finally {
      setIsDeleting(false)
    }
  }

  return {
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
    sortedSelectedEntries,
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
  }
}

export type DropTableEditorModel = ReturnType<typeof useDropTableEditor>
