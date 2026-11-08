import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  CRATE_VIRTUAL_KEY_PRESETS,
  createVirtualKeyPrizeEntry,
  isVirtualKeyPrize,
  normalizeVirtualKeyPrizeEntry,
  resolveVirtualKeyId,
} from '@shared/crateKeyPresets'
import type {
  CrateLibraryDeleteResult,
  CrateLibraryEntry,
  CratePrizeEntry,
  CratePrizeOverride,
  CrateVirtualKeyId,
  VirtualCrateKeyValues,
  EnchantIndexEntry,
  ItemEnchantMeta,
  ItemIndexEntry,
} from '../../types'
import {
  DEFAULT_WEIGHT,
  LIST_ROW_HEIGHT,
  LIST_OVERSCAN_ROWS,
  buildPrizesCopyListText,
  catalogStackSize,
  clamp,
  cloneCratePrizeEntries,
  computePrizePoolStats,
  emptyKeyValuesDraft,
  enchantConflictsWithSet,
  getEntryWeight,
  getPrizeValueNumber,
  isEnchantedBookCatalogId,
  keyValuesDraftFromStored,
  materialIdFromItemId,
  normalizeItemId,
  sanitizeOutputStem,
  type PrizeSortColumn,
} from './crateEditorUtils'

export interface UseCrateEditorOptions {
  crateId?: string
  onBack: () => void
  onSaved: (crateId: string) => void
}

export function useCrateEditor({ crateId, onBack, onSaved }: UseCrateEditorOptions) {
  const [itemsIndex, setItemsIndex] = useState<ItemIndexEntry[]>([])
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [minPriceFilter, setMinPriceFilter] = useState<number | string>('')
  const [maxPriceFilter, setMaxPriceFilter] = useState<number | string>('')
  const [nameDraft, setNameDraft] = useState('')
  const [descDraft, setDescDraft] = useState('')
  const [outputStemDraft, setOutputStemDraft] = useState('')
  const [accentDraft, setAccentDraft] = useState('gray')
  const [slotDraft, setSlotDraft] = useState<number | string>(13)
  const [guiItemDraft, setGuiItemDraft] = useState('chest')
  const [lore1Draft, setLore1Draft] = useState('<gray>A reward crate.')
  const [lore2Draft, setLore2Draft] = useState('<gray>Open to see what you find.')
  const [animationDraft, setAnimationDraft] = useState('Opening...')
  const [selectedEntriesDraft, setSelectedEntriesDraft] = useState<CratePrizeEntry[]>([])

  const [settingsModalOpen, setSettingsModalOpen] = useState(false)
  const [settingsModalError, setSettingsModalError] = useState<string | null>(null)
  const [modalOutputStem, setModalOutputStem] = useState('')
  const [modalAccent, setModalAccent] = useState('gray')
  const [modalSlot, setModalSlot] = useState<number | string>(13)
  const [modalGuiItem, setModalGuiItem] = useState('chest')
  const [modalLore1, setModalLore1] = useState('')
  const [modalLore2, setModalLore2] = useState('')
  const [modalAnimation, setModalAnimation] = useState('Opening...')

  const [enchantCatalog, setEnchantCatalog] = useState<EnchantIndexEntry[]>([])
  const [enchantItemsByMaterial, setEnchantItemsByMaterial] = useState<Record<string, ItemEnchantMeta>>({})

  const [prizeModalOpen, setPrizeModalOpen] = useState(false)
  const [prizeModalEntryId, setPrizeModalEntryId] = useState<string | null>(null)
  const [prizeModalAmountDraft, setPrizeModalAmountDraft] = useState('1')
  const [prizeModalEnchantsDraft, setPrizeModalEnchantsDraft] = useState<Record<string, number>>({})
  const [prizeModalError, setPrizeModalError] = useState<string | null>(null)
  const [virtualKeyValues, setVirtualKeyValues] = useState<VirtualCrateKeyValues>({})
  const [keyValuesModalOpen, setKeyValuesModalOpen] = useState(false)
  const [keyValuesDraft, setKeyValuesDraft] = useState<Record<CrateVirtualKeyId, string>>(emptyKeyValuesDraft)
  const [keyValuesModalError, setKeyValuesModalError] = useState<string | null>(null)
  const [keyValuesSaving, setKeyValuesSaving] = useState(false)
  const [copyListError, setCopyListError] = useState<string | null>(null)
  const [copyFromOpen, setCopyFromOpen] = useState(false)
  const [copyFromLoading, setCopyFromLoading] = useState(false)
  const [copyFromCrates, setCopyFromCrates] = useState<CrateLibraryEntry[]>([])
  const [copyFromSourceId, setCopyFromSourceId] = useState<string | null>(null)
  const [copyFromError, setCopyFromError] = useState<string | null>(null)
  const [deletePrizeEntryId, setDeletePrizeEntryId] = useState<string | null>(null)
  const [editingWeightEntryId, setEditingWeightEntryId] = useState<string | null>(null)
  const [editingWeightDraft, setEditingWeightDraft] = useState('')

  const [loadError, setLoadError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [listScrollTop, setListScrollTop] = useState(0)
  const [listViewportHeight, setListViewportHeight] = useState(420)
  const [prizeSortColumn, setPrizeSortColumn] = useState<PrizeSortColumn>('none')
  const [prizeSortDirection, setPrizeSortDirection] = useState<'asc' | 'desc'>('asc')
  const [keysSectionOpen, setKeysSectionOpen] = useState(true)

  const crateIdRef = useRef<string | undefined>(crateId)
  const listViewportRef = useRef<HTMLDivElement | null>(null)
  const autosaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastSavedSnapshotRef = useRef<string>('')
  const isHydratingRef = useRef(true)

  const itemById = useMemo(() => {
    const m = new Map<string, ItemIndexEntry>()
    for (const it of itemsIndex) m.set(it.id, it)
    return m
  }, [itemsIndex])

  const enchantsById = useMemo(() => {
    const m = new Map<string, EnchantIndexEntry>()
    for (const e of enchantCatalog) m.set(e.id, e)
    return m
  }, [enchantCatalog])

  const prizeModalRow = useMemo(
    () => selectedEntriesDraft.find((r) => r.entryId === prizeModalEntryId) ?? null,
    [selectedEntriesDraft, prizeModalEntryId]
  )

  const deletePrizeRow = useMemo(
    () => selectedEntriesDraft.find((r) => r.entryId === deletePrizeEntryId) ?? null,
    [selectedEntriesDraft, deletePrizeEntryId]
  )

  const prizeModalMaterialId = prizeModalRow ? materialIdFromItemId(prizeModalRow.itemId) : ''

  const prizeModalCanEnchant = useMemo(() => {
    if (!prizeModalRow) return false
    if (isVirtualKeyPrize(prizeModalRow)) return false
    if (isEnchantedBookCatalogId(prizeModalRow.itemId)) return false
    return Boolean(enchantItemsByMaterial[prizeModalMaterialId])
  }, [prizeModalRow, prizeModalMaterialId, enchantItemsByMaterial])

  const prizeModalIsVirtualKey = prizeModalRow != null && isVirtualKeyPrize(prizeModalRow)

  const compatibleEnchants = useMemo(() => {
    if (!prizeModalCanEnchant || !prizeModalMaterialId) return []
    const meta = enchantItemsByMaterial[prizeModalMaterialId]
    if (!meta) return []
    return enchantCatalog
      .filter((e) => meta.categories.includes(e.category))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [prizeModalCanEnchant, prizeModalMaterialId, enchantItemsByMaterial, enchantCatalog])

  const categoryOptions = useMemo(() => {
    const categories = new Set<string>()
    for (const it of itemsIndex) {
      if (it.category?.trim()) categories.add(it.category.trim())
    }
    return [...categories].sort((a, b) => a.localeCompare(b)).map((c) => ({ value: c, label: c }))
  }, [itemsIndex])

  const searchResults = useMemo(() => {
    const q = search.trim().toLowerCase()
    const minP = minPriceFilter === '' ? undefined : Number(minPriceFilter)
    const maxP = maxPriceFilter === '' ? undefined : Number(maxPriceFilter)
    let rows = itemsIndex
    if (categoryFilter) {
      rows = rows.filter((it) => (it.category ?? '').trim() === categoryFilter)
    }
    if (q) {
      rows = rows.filter(
        (it) => it.name.toLowerCase().includes(q) || it.id.toLowerCase().includes(q) || it.rawKey.toLowerCase().includes(q)
      )
    }
    if (minP !== undefined && Number.isFinite(minP)) {
      rows = rows.filter((it) => typeof it.unitBuy === 'number' && it.unitBuy >= minP)
    }
    if (maxP !== undefined && Number.isFinite(maxP)) {
      rows = rows.filter((it) => typeof it.unitBuy === 'number' && it.unitBuy <= maxP)
    }
    return [...rows].sort((a, b) => a.name.localeCompare(b.name))
  }, [itemsIndex, categoryFilter, search, minPriceFilter, maxPriceFilter])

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

  const selectedIds = useMemo(() => new Set(selectedEntriesDraft.map((e) => e.itemId)), [selectedEntriesDraft])

  const addedVirtualKeyIds = useMemo(() => {
    const ids = new Set<CrateVirtualKeyId>()
    for (const row of selectedEntriesDraft) {
      const keyId = resolveVirtualKeyId(row)
      if (keyId) ids.add(keyId)
    }
    return ids
  }, [selectedEntriesDraft])

  const totalPrizeWeight = useMemo(
    () => selectedEntriesDraft.reduce((sum, row) => sum + getEntryWeight(row), 0),
    [selectedEntriesDraft]
  )

  const prizePoolStats = useMemo(
    () => computePrizePoolStats(selectedEntriesDraft, itemById, virtualKeyValues),
    [selectedEntriesDraft, itemById, virtualKeyValues]
  )

  const sortedSelectedEntries = useMemo(() => {
    if (prizeSortColumn === 'none') return selectedEntriesDraft
    const next = [...selectedEntriesDraft]
    next.sort((a, b) => {
      let base = 0
      if (prizeSortColumn === 'value') {
        const av = getPrizeValueNumber(a, itemById, virtualKeyValues) ?? -1
        const bv = getPrizeValueNumber(b, itemById, virtualKeyValues) ?? -1
        base = av - bv
      } else if (prizeSortColumn === 'weight') {
        base = getEntryWeight(a) - getEntryWeight(b)
      } else if (prizeSortColumn === 'chance') {
        const total = totalPrizeWeight
        const ap = total > 0 ? getEntryWeight(a) / total : 0
        const bp = total > 0 ? getEntryWeight(b) / total : 0
        base = ap - bp
      }
      return prizeSortDirection === 'asc' ? base : -base
    })
    return next
  }, [selectedEntriesDraft, prizeSortColumn, prizeSortDirection, totalPrizeWeight, itemById, virtualKeyValues])

  function togglePrizeSort(column: PrizeSortColumn) {
    if (column === 'none') {
      setPrizeSortColumn('none')
      return
    }
    if (prizeSortColumn === column) {
      setPrizeSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setPrizeSortColumn(column)
      setPrizeSortDirection('asc')
    }
  }

  function prizeSortButtonLabel(column: Exclude<PrizeSortColumn, 'none'>): string {
    const labels: Record<Exclude<PrizeSortColumn, 'none'>, string> = {
      value: 'Value',
      weight: 'Weight',
      chance: 'Chance',
    }
    if (prizeSortColumn !== column) return labels[column]
    return `${labels[column]} ${prizeSortDirection === 'asc' ? '↑' : '↓'}`
  }

  function buildSavePayload() {
    const slotNum = typeof slotDraft === 'number' ? slotDraft : Number(slotDraft)
    const outputStem = outputStemDraft.trim() || sanitizeOutputStem(nameDraft)
    return {
      name: nameDraft,
      description: descDraft,
      outputStem,
      accentTag: accentDraft,
      crateSlot: Number.isFinite(slotNum) ? slotNum : 13,
      guiItem: guiItemDraft,
      loreLine1: lore1Draft,
      loreLine2: lore2Draft,
      animationTitle: animationDraft,
      selectedPrizeEntries: selectedEntriesDraft,
    }
  }

  function snapshotPayload(payload: ReturnType<typeof buildSavePayload>): string {
    return JSON.stringify(payload)
  }

  const load = useCallback(async () => {
    setLoadError(null)
    try {
      const [idx, enchantData, keyValues] = await Promise.all([
        window.electronAPI.scanItemIndex(),
        window.electronAPI.scanEnchantData(),
        window.electronAPI.getVirtualCrateKeyValues(),
      ])
      setItemsIndex(idx.items)
      setEnchantCatalog(enchantData.enchants)
      setEnchantItemsByMaterial(enchantData.items)
      setVirtualKeyValues(keyValues)

      if (crateId) {
        const lib = await window.electronAPI.listCrateLibrary()
        const row = lib.find((c) => c.id === crateId)
        if (!row) {
          setLoadError('Crate not found')
          return
        }
        setNameDraft(row.name)
        setDescDraft(row.description ?? '')
        setOutputStemDraft(row.outputStem)
        setAccentDraft(row.accentTag ?? 'gray')
        setSlotDraft(row.crateSlot ?? 13)
        setGuiItemDraft(row.guiItem ?? 'chest')
        setLore1Draft(row.loreLine1 ?? '<gray>A reward crate.')
        setLore2Draft(row.loreLine2 ?? '<gray>Open to see what you find.')
        setAnimationDraft(row.animationTitle ?? 'Opening...')
        const loadedPrizes = (row.selectedPrizeEntries ?? []).map((e) => normalizeVirtualKeyPrizeEntry(e))
        setSelectedEntriesDraft(loadedPrizes)
        lastSavedSnapshotRef.current = snapshotPayload({
          name: row.name,
          description: row.description ?? '',
          outputStem: row.outputStem,
          accentTag: row.accentTag ?? 'gray',
          crateSlot: row.crateSlot ?? 13,
          guiItem: row.guiItem ?? 'chest',
          loreLine1: row.loreLine1 ?? '',
          loreLine2: row.loreLine2 ?? '',
          animationTitle: row.animationTitle ?? '',
          selectedPrizeEntries: loadedPrizes,
        })
      } else {
        lastSavedSnapshotRef.current = snapshotPayload(buildSavePayload())
      }
    } catch (e: unknown) {
      setLoadError(e instanceof Error ? e.message : String(e))
    } finally {
      isHydratingRef.current = false
    }
  }, [crateId])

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
    setSelectedEntriesDraft((prev) => [
      ...prev,
      {
        entryId: `${id}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        itemId: id,
      },
    ])
  }

  function addRandomItem() {
    if (searchResults.length === 0) {
      setLoadError('No items match the current filter')
      return
    }
    const pick = searchResults[Math.floor(Math.random() * searchResults.length)]
    addItem(pick.id)
  }

  function addAllItems() {
    for (const it of searchResults) addItem(it.id)
  }

  function addKeyPrize(keyId: CrateVirtualKeyId) {
    setSelectedEntriesDraft((prev) => [...prev, createVirtualKeyPrizeEntry(keyId)])
  }

  function removeEntry(entryId: string) {
    setSelectedEntriesDraft((prev) => prev.filter((x) => x.entryId !== entryId))
  }

  function confirmRemovePrize() {
    if (!deletePrizeEntryId) return
    if (prizeModalEntryId === deletePrizeEntryId) {
      setPrizeModalOpen(false)
      setPrizeModalEntryId(null)
    }
    removeEntry(deletePrizeEntryId)
    setDeletePrizeEntryId(null)
  }

  function setEntryPrizeOverride(
    entryId: string,
    patch: {
      amount?: string
      enchantments?: Record<string, number> | null
    }
  ) {
    setSelectedEntriesDraft((prev) =>
      prev.map((row) => {
        if (row.entryId !== entryId) return row
        const nextOverride: CratePrizeOverride = { ...(row.override ?? {}) }
        if (patch.amount !== undefined) nextOverride.amount = patch.amount
        if (patch.enchantments === null) {
          delete nextOverride.enchantments
        } else if (patch.enchantments !== undefined) {
          if (Object.keys(patch.enchantments).length > 0) {
            nextOverride.enchantments = patch.enchantments
          } else {
            delete nextOverride.enchantments
          }
        }
        const hasOverride =
          nextOverride.weight !== undefined ||
          nextOverride.amount !== undefined ||
          nextOverride.displayName !== undefined ||
          (nextOverride.enchantments && Object.keys(nextOverride.enchantments).length > 0)
        return { ...row, override: hasOverride ? nextOverride : undefined }
      })
    )
  }

  function setEntryWeight(entryId: string, weight: number) {
    const next = clamp(Math.round(weight), 1, 10_000)
    setSelectedEntriesDraft((prev) =>
      prev.map((row) => {
        if (row.entryId !== entryId) return row
        return { ...row, override: { ...(row.override ?? {}), weight: next } }
      })
    )
  }

  function nudgeWeight(entryId: string, delta: number) {
    const row = selectedEntriesDraft.find((r) => r.entryId === entryId)
    const base = row ? getEntryWeight(row) : DEFAULT_WEIGHT
    setEntryWeight(entryId, base + delta)
  }

  function startEditWeight(entryId: string, current: number) {
    setEditingWeightEntryId(entryId)
    setEditingWeightDraft(String(current))
  }

  function cancelWeightEdit() {
    setEditingWeightEntryId(null)
    setEditingWeightDraft('')
  }

  function commitWeightEdit(entryId: string) {
    const trimmed = editingWeightDraft.trim()
    const parsed = Number(trimmed)
    if (!trimmed || !Number.isFinite(parsed) || parsed < 1) {
      cancelWeightEdit()
      return
    }
    setEntryWeight(entryId, parsed)
    cancelWeightEdit()
  }

  async function handleSave(options?: { closeAfterSave?: boolean }) {
    const closeAfterSave = options?.closeAfterSave === true
    const payload = buildSavePayload()
    if (!payload.name.trim()) {
      setLoadError('Crate name is required')
      return
    }
    if (!payload.outputStem.trim()) {
      setLoadError('Output stem is required')
      return
    }
    setIsSaving(true)
    setLoadError(null)
    try {
      const baseId = crateIdRef.current
      if (baseId) {
        await window.electronAPI.updateCrateLibraryEntry({ id: baseId, ...payload })
        lastSavedSnapshotRef.current = snapshotPayload(payload)
        if (closeAfterSave) onSaved(baseId)
      } else {
        const created = await window.electronAPI.createCrateLibraryEntry({
          name: payload.name,
          description: payload.description,
          outputStem: payload.outputStem,
        })
        await window.electronAPI.updateCrateLibraryEntry({ id: created.id, ...payload })
        crateIdRef.current = created.id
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
  }, [
    nameDraft,
    descDraft,
    outputStemDraft,
    accentDraft,
    slotDraft,
    guiItemDraft,
    lore1Draft,
    lore2Draft,
    animationDraft,
    selectedEntriesDraft,
  ])

  function openSettingsModal() {
    setSettingsModalError(null)
    setModalOutputStem(outputStemDraft)
    setModalAccent(accentDraft)
    setModalSlot(slotDraft)
    setModalGuiItem(guiItemDraft)
    setModalLore1(lore1Draft)
    setModalLore2(lore2Draft)
    setModalAnimation(animationDraft)
    setSettingsModalOpen(true)
  }

  function openPrizeModal(entryId: string) {
    const row = selectedEntriesDraft.find((r) => r.entryId === entryId)
    if (!row) return
    setPrizeModalEntryId(entryId)
    setPrizeModalAmountDraft(row.override?.amount !== undefined ? row.override.amount : '1')
    setPrizeModalEnchantsDraft(
      row.override?.enchantments ? { ...row.override.enchantments } : {}
    )
    setPrizeModalError(null)
    setPrizeModalOpen(true)
  }

  function openKeyValuesModal() {
    setKeyValuesDraft(keyValuesDraftFromStored(virtualKeyValues))
    setKeyValuesModalError(null)
    setKeyValuesModalOpen(true)
  }

  async function openCopyFromModal() {
    setCopyFromError(null)
    setCopyFromSourceId(null)
    setCopyFromLoading(true)
    try {
      const lib = await window.electronAPI.listCrateLibrary()
      const currentId = crateIdRef.current
      setCopyFromCrates(lib.filter((c) => c.id !== currentId))
      setCopyFromOpen(true)
    } catch (e: unknown) {
      setCopyFromError(e instanceof Error ? e.message : String(e))
      setCopyFromCrates([])
      setCopyFromOpen(true)
    } finally {
      setCopyFromLoading(false)
    }
  }

  function applyCopyFromCrate() {
    setCopyFromError(null)
    const source = copyFromCrates.find((c) => c.id === copyFromSourceId)
    if (!source) {
      setCopyFromError('Pick a crate')
      return
    }
    const prizes = source.selectedPrizeEntries ?? []
    if (prizes.length === 0) {
      setCopyFromError('That crate has no prizes')
      return
    }
    const cloned = cloneCratePrizeEntries(prizes)
    setSelectedEntriesDraft((prev) => [...prev, ...cloned])
    setCopyFromOpen(false)
    setCopyFromSourceId(null)
  }

  async function copyPrizesList() {
    setCopyListError(null)
    if (sortedSelectedEntries.length === 0) return
    const text = buildPrizesCopyListText(sortedSelectedEntries, itemById, virtualKeyValues)
    try {
      await navigator.clipboard.writeText(text)
    } catch (e: unknown) {
      setCopyListError(e instanceof Error ? e.message : String(e))
    }
  }

  async function applyKeyValuesModal() {
    setKeyValuesModalError(null)
    const parsed: VirtualCrateKeyValues = {}
    for (const preset of CRATE_VIRTUAL_KEY_PRESETS) {
      const trimmed = keyValuesDraft[preset.id].trim()
      if (!trimmed) continue
      const n = Number(trimmed)
      if (!Number.isFinite(n) || n < 0) {
        setKeyValuesModalError(`${preset.listLabel}: enter a number ≥ 0, or leave blank`)
        return
      }
      parsed[preset.id] = n
    }
    setKeyValuesSaving(true)
    try {
      const saved = await window.electronAPI.setVirtualCrateKeyValues(parsed)
      setVirtualKeyValues(saved)
      setKeyValuesModalOpen(false)
    } catch (e: unknown) {
      setKeyValuesModalError(e instanceof Error ? e.message : String(e))
    } finally {
      setKeyValuesSaving(false)
    }
  }

  function applyPrizeModal() {
    if (!prizeModalEntryId) return
    const row = selectedEntriesDraft.find((r) => r.entryId === prizeModalEntryId)
    setPrizeModalError(null)
    const trimmed = prizeModalAmountDraft.trim()
    if (!trimmed) {
      setPrizeModalError('Amount is required')
      return
    }
    if (row && isVirtualKeyPrize(row)) {
      if (!/^\d+$/.test(trimmed)) {
        setPrizeModalError('Virtual keys use a whole number amount (keys granted per win)')
        return
      }
      setEntryPrizeOverride(prizeModalEntryId, { amount: trimmed, enchantments: null })
      setPrizeModalOpen(false)
      setPrizeModalEntryId(null)
      return
    }
    const enchantments = { ...prizeModalEnchantsDraft }
    for (const id of Object.keys(enchantments)) {
      const conflict = enchantConflictsWithSet(id, enchantments, enchantsById)
      if (conflict) {
        setPrizeModalError(conflict)
        return
      }
    }
    setEntryPrizeOverride(prizeModalEntryId, {
      amount: trimmed,
      enchantments: Object.keys(enchantments).length > 0 ? enchantments : null,
    })
    setPrizeModalOpen(false)
    setPrizeModalEntryId(null)
  }

  function setPrizeModalToStack() {
    if (!prizeModalRow) return
    const stack = catalogStackSize(itemById.get(prizeModalRow.itemId))
    setPrizeModalAmountDraft(String(stack))
    setPrizeModalError(null)
  }

  function selectEnchantLevelInModal(enchantId: string, level: number) {
    const def = enchantsById.get(enchantId)
    if (!def) return
    const clamped = clamp(Math.round(level), 1, def.maxLevel)
    if (prizeModalEnchantsDraft[enchantId] === clamped) {
      setPrizeModalEnchantsDraft((prev) => {
        const next = { ...prev }
        delete next[enchantId]
        return next
      })
      setPrizeModalError(null)
      return
    }
    const next = { ...prizeModalEnchantsDraft, [enchantId]: clamped }
    const conflict = enchantConflictsWithSet(enchantId, next, enchantsById)
    if (conflict) {
      setPrizeModalError(conflict)
      return
    }
    setPrizeModalError(null)
    setPrizeModalEnchantsDraft(next)
  }

  function isEnchantLevelDisabled(enchantId: string, level: number): boolean {
    if (prizeModalEnchantsDraft[enchantId] === level) return false
    const next = { ...prizeModalEnchantsDraft, [enchantId]: level }
    return enchantConflictsWithSet(enchantId, next, enchantsById) != null
  }

  function applySettingsModal() {
    setSettingsModalError(null)
    const stem = modalOutputStem.trim()
    if (!stem) {
      setSettingsModalError('Output stem is required')
      return
    }
    const slotNum = typeof modalSlot === 'number' ? modalSlot : Number(modalSlot)
    if (!Number.isFinite(slotNum)) {
      setSettingsModalError('GUI slot must be a number')
      return
    }
    setOutputStemDraft(stem)
    setAccentDraft(modalAccent.trim() || 'gray')
    setSlotDraft(slotNum)
    setGuiItemDraft(modalGuiItem.trim() || 'chest')
    setLore1Draft(modalLore1)
    setLore2Draft(modalLore2)
    setAnimationDraft(modalAnimation.trim() || 'Opening...')
    setSettingsModalOpen(false)
  }

  async function handleDelete() {
    const id = crateIdRef.current
    if (!id) return
    setIsDeleting(true)
    try {
      const res: CrateLibraryDeleteResult = await window.electronAPI.deleteCrateLibraryEntry(id)
      if (!res.ok) {
        setLoadError(res.error ?? 'Failed to delete crate')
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
    outputStemDraft,
    accentDraft,
    slotDraft,
    crateIdRef,
    isSaving,
    isDeleting,
    handleSave,
    handleDelete,
    onBack,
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
    openSettingsModal,
    applySettingsModal,
    sanitizeOutputStem,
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
    openPrizeModal,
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
    openKeyValuesModal,
    applyKeyValuesModal,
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
    selectedEntriesDraft,
    sortedSelectedEntries,
    prizePoolStats,
    totalPrizeWeight,
    prizeSortColumn,
    togglePrizeSort,
    prizeSortButtonLabel,
    copyListError,
    copyPrizesList,
    copyFromOpen,
    setCopyFromOpen,
    copyFromLoading,
    copyFromCrates,
    copyFromSourceId,
    setCopyFromSourceId,
    copyFromError,
    openCopyFromModal,
    applyCopyFromCrate,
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
    isEnchantedBookCatalogId,
    getEntryWeight,
  }
}

export type CrateEditorModel = ReturnType<typeof useCrateEditor>
