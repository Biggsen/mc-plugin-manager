const { existsSync, readFileSync, writeFileSync, mkdirSync } = require('fs')
const { randomUUID } = require('crypto')

import type {
  AAMilestoneCategoryKey,
  AAMilestoneCategorySlots,
  AAMilestoneReward,
  MilestoneRewardsLibraryEntry,
} from './types'
import { liftClaimblocks, milestoneRewardIsEmpty } from './shared/claimblocksReward'
import {
  EXPLORATION_MILESTONE_TEMPLATES,
  type ExplorationTemplateEntry,
} from './shared/explorationMilestoneTemplates'
import { getDataDirectory } from './storage'

const FILE_NAME = 'milestone-rewards-library.json'

interface LibraryFileShape {
  version: number
  profiles: MilestoneRewardsLibraryEntry[]
}

const VALID_CATEGORY_KEYS = new Set<AAMilestoneCategoryKey>([
  'villages_discovered',
  'regions_discovered',
  'hearts_discovered',
  'nerves_discovered',
  'souls_discovered',
  'nether_regions_discovered',
  'nether_hearts_discovered',
  'structures_found',
])

type SlotKey = keyof AAMilestoneCategorySlots

const LIBRARY_SLOT_KEYS: Record<
  Exclude<AAMilestoneCategoryKey, 'structures_found'>,
  Partial<Record<SlotKey, string>>
> = {
  villages_discovered: { first: '1', half: '_half', all: '_all' },
  regions_discovered: { first: '2', half: '_half', all: '_all' },
  hearts_discovered: { first: '1', half: '_half', all: '_all' },
  nerves_discovered: { first: '1', half: '_half', all: '_all' },
  souls_discovered: { first: '1', half: '_half', all: '_all' },
  nether_regions_discovered: { first: '1', half: '4', all: '8' },
  nether_hearts_discovered: { first: '1', half: '4', all: '8' },
}

const STRUCTURES_DEFAULT_CLAIM: Record<'quarter' | 'half' | 'threeQuarter' | 'all', number> = {
  quarter: 200,
  half: 200,
  threeQuarter: 200,
  all: 500,
}

function getLibraryPath(): string {
  return require('path').join(getDataDirectory(), FILE_NAME)
}

function slotFromTemplate(entry: ExplorationTemplateEntry): AAMilestoneReward | undefined {
  const reward: AAMilestoneReward = {}
  if (entry.reward.experience !== undefined) reward.experience = entry.reward.experience
  if (entry.reward.claimblocks !== undefined) reward.claimblocks = entry.reward.claimblocks
  if (entry.reward.items !== undefined) {
    reward.items = Array.isArray(entry.reward.items) ? [...entry.reward.items] : entry.reward.items
  }
  if (entry.reward.execute.length > 0) {
    reward.command = { execute: [...entry.reward.execute] }
  }
  if (milestoneRewardIsEmpty(reward)) return undefined
  return reward
}

export function defaultMilestoneCategorySlots(): Partial<
  Record<AAMilestoneCategoryKey, AAMilestoneCategorySlots>
> {
  const categories: Partial<Record<AAMilestoneCategoryKey, AAMilestoneCategorySlots>> = {}
  for (const key of Object.keys(LIBRARY_SLOT_KEYS) as Array<keyof typeof LIBRARY_SLOT_KEYS>) {
    const template = EXPLORATION_MILESTONE_TEMPLATES[key]
    const slots: AAMilestoneCategorySlots = {}
    for (const [slot, templateKey] of Object.entries(LIBRARY_SLOT_KEYS[key]) as [SlotKey, string][]) {
      const entry = template?.[templateKey]
      if (!entry) continue
      const reward = slotFromTemplate(entry)
      if (reward) slots[slot] = reward
    }
    if (Object.keys(slots).length > 0) categories[key] = slots
  }
  categories.structures_found = {
    quarter: { claimblocks: STRUCTURES_DEFAULT_CLAIM.quarter },
    half: { claimblocks: STRUCTURES_DEFAULT_CLAIM.half },
    threeQuarter: { claimblocks: STRUCTURES_DEFAULT_CLAIM.threeQuarter },
    all: { claimblocks: STRUCTURES_DEFAULT_CLAIM.all },
  }
  return categories
}

function isValidReward(row: unknown): row is AAMilestoneReward {
  if (!row || typeof row !== 'object') return false
  const r = row as Record<string, unknown>
  if (r.experience !== undefined && (typeof r.experience !== 'number' || !Number.isFinite(r.experience))) {
    return false
  }
  if (
    r.claimblocks !== undefined &&
    (typeof r.claimblocks !== 'number' || !Number.isInteger(r.claimblocks) || r.claimblocks < 0)
  ) {
    return false
  }
  if (r.items !== undefined) {
    if (typeof r.items === 'string') {
      if (!r.items.trim()) return false
    } else if (!Array.isArray(r.items) || !r.items.every((x) => typeof x === 'string' && x.trim())) {
      return false
    }
  }
  if (r.command !== undefined) {
    if (typeof r.command !== 'object' || r.command === null) return false
    const c = r.command as Record<string, unknown>
    if (!Array.isArray(c.execute) || !c.execute.every((x) => typeof x === 'string')) return false
    if (c.display !== undefined && typeof c.display !== 'string') return false
  }
  return true
}

function sanitizeReward(raw: unknown): AAMilestoneReward | undefined {
  if (!isValidReward(raw)) return undefined
  const out: AAMilestoneReward = {}
  if (raw.experience !== undefined) out.experience = raw.experience
  if (raw.claimblocks !== undefined) out.claimblocks = raw.claimblocks
  if (raw.items !== undefined) {
    if (typeof raw.items === 'string') {
      const s = raw.items.trim()
      if (s) out.items = s
    } else {
      const items = raw.items.map((s) => s.trim()).filter(Boolean)
      if (items.length) out.items = items
    }
  }
  if (raw.command?.execute?.length) {
    const execute = [...new Set(raw.command.execute.map((s) => s.trim()).filter(Boolean))]
    if (execute.length) {
      out.command = { execute }
      const d = raw.command.display?.trim()
      if (d) out.command.display = d
    }
  }
  const lifted = liftClaimblocks(out)
  if (milestoneRewardIsEmpty(lifted)) return undefined
  return lifted
}

function sanitizeCategorySlots(raw: unknown): AAMilestoneCategorySlots {
  if (!raw || typeof raw !== 'object') return {}
  const r = raw as Record<string, unknown>
  const out: AAMilestoneCategorySlots = {}
  for (const key of ['first', 'half', 'all', 'quarter', 'threeQuarter'] as SlotKey[]) {
    if (r[key] !== undefined) {
      const reward = sanitizeReward(r[key])
      if (reward) out[key] = reward
    }
  }
  return out
}

export function sanitizeMilestoneCategories(
  raw: unknown
): Partial<Record<AAMilestoneCategoryKey, AAMilestoneCategorySlots>> {
  if (!raw || typeof raw !== 'object') return {}
  const out: Partial<Record<AAMilestoneCategoryKey, AAMilestoneCategorySlots>> = {}
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!VALID_CATEGORY_KEYS.has(k as AAMilestoneCategoryKey)) continue
    const slots = sanitizeCategorySlots(v)
    if (Object.keys(slots).length > 0) {
      out[k as AAMilestoneCategoryKey] = slots
    }
  }
  return out
}

function isValidLibraryEntry(row: unknown): row is MilestoneRewardsLibraryEntry {
  if (!row || typeof row !== 'object') return false
  const r = row as Record<string, unknown>
  return (
    typeof r.id === 'string' &&
    typeof r.name === 'string' &&
    typeof r.createdAt === 'string' &&
    typeof r.updatedAt === 'string' &&
    (r.categories === undefined || typeof r.categories === 'object')
  )
}

function normalizeEntry(row: MilestoneRewardsLibraryEntry): MilestoneRewardsLibraryEntry {
  return {
    ...row,
    name: row.name.trim(),
    categories: sanitizeMilestoneCategories(row.categories),
  }
}

function readProfilesFromDisk(): MilestoneRewardsLibraryEntry[] {
  const p = getLibraryPath()
  if (!existsSync(p)) return []
  try {
    const raw = JSON.parse(readFileSync(p, 'utf-8')) as unknown
    if (!raw || typeof raw !== 'object') return []
    const obj = raw as Record<string, unknown>
    if (Array.isArray(obj.profiles)) {
      return obj.profiles.filter(isValidLibraryEntry).map(normalizeEntry)
    }
    return []
  } catch (e) {
    console.error('Failed to load milestone rewards library:', e)
    return []
  }
}

export function saveMilestoneRewardsLibrary(profiles: MilestoneRewardsLibraryEntry[]): void {
  const dataDir = getDataDirectory()
  if (!existsSync(dataDir)) {
    mkdirSync(dataDir, { recursive: true })
  }
  const payload: LibraryFileShape = { version: 1, profiles }
  writeFileSync(getLibraryPath(), JSON.stringify(payload, null, 2), 'utf-8')
}

export function ensureDefaultMilestoneRewardsProfile(): MilestoneRewardsLibraryEntry[] {
  let profiles = readProfilesFromDisk()
  if (profiles.length > 0) return profiles

  const iso = new Date().toISOString()
  const entry: MilestoneRewardsLibraryEntry = {
    id: randomUUID(),
    name: 'Default (bundled)',
    categories: defaultMilestoneCategorySlots(),
    createdAt: iso,
    updatedAt: iso,
  }
  profiles = [entry]
  saveMilestoneRewardsLibrary(profiles)
  return profiles
}

export function loadMilestoneRewardsLibrary(): MilestoneRewardsLibraryEntry[] {
  return ensureDefaultMilestoneRewardsProfile()
}

export function getMilestoneRewardsLibraryPath(): string {
  return getLibraryPath()
}
