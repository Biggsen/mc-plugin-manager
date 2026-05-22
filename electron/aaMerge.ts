const yaml = require('yaml')

import type { AAMilestoneCategorySlots, AAMilestoneReward } from './types'
import { rewardDisplayFromCeExecuteLine } from './shared/ceRewardTokens'

export function normalizeExecuteToLines(execute: unknown): string[] {
  if (Array.isArray(execute)) return execute.map(String)
  if (typeof execute === 'string') return [execute]
  return []
}

const LEGEND_ALERT_TEMPLATE =
  'say §6PLAYER§7 has become [ARTICLE] §6[DISPLAYNAME]§7!'

export function indefiniteArticleFor(displayName: string): 'a' | 'an' {
  const firstWord = displayName.trim().split(/\s+/u)[0]?.toLowerCase() ?? ''
  if (firstWord.length === 0) return 'a'
  return /^[aeiou]/u.test(firstWord) ? 'an' : 'a'
}

export function appendLegendAlertExecute(entry: any): void {
  const displayName = typeof entry?.DisplayName === 'string' ? entry.DisplayName.trim() : ''
  if (!displayName || !/\bLegend$/u.test(displayName)) return
  const article = indefiniteArticleFor(displayName)
  const alertLine = LEGEND_ALERT_TEMPLATE
    .replace('[ARTICLE]', article)
    .replace('[DISPLAYNAME]', displayName.toUpperCase())
  if (!entry.Reward || typeof entry.Reward !== 'object') {
    entry.Reward = {}
  }
  if (!entry.Reward.Command || typeof entry.Reward.Command !== 'object') {
    entry.Reward.Command = { Execute: [] }
  }
  const execute = normalizeExecuteToLines(entry.Reward.Command.Execute)
  if (!execute.includes(alertLine)) {
    execute.push(alertLine)
  }
  entry.Reward.Command.Execute = execute
}

export function appendLegendAlertsInCustom(customSection: any): void {
  if (!customSection || typeof customSection !== 'object') return
  for (const category of Object.keys(customSection)) {
    if (category === 'blacksmiths_discovered' || category === 'total_discovered') continue
    const categoryEntries = customSection[category]
    if (!categoryEntries || typeof categoryEntries !== 'object') continue
    for (const tierKey of Object.keys(categoryEntries)) {
      const entry = categoryEntries[tierKey]
      if (!entry || typeof entry !== 'object') continue
      appendLegendAlertExecute(entry)
    }
  }
}

/**
 * When template Reward.Command has Execute but no Display, derive Display from CE call lines.
 * Skips if Display is already set, or if any Execute line is not a recognized ce call pattern.
 */
export function aaRewardFromSlot(slot: AAMilestoneReward): Record<string, unknown> {
  const reward: Record<string, unknown> = {}
  if (slot.experience !== undefined) reward.Experience = slot.experience
  if (slot.items !== undefined) reward.Item = slot.items
  if (slot.command?.execute?.length) {
    const cmd: Record<string, unknown> = { Execute: slot.command.execute }
    if (slot.command.display?.trim()) cmd.Display = slot.command.display.trim()
    reward.Command = cmd
  }
  return reward
}

export function applyMilestoneRewardToEntry(entry: Record<string, unknown>, slot: AAMilestoneReward): void {
  entry.Reward = aaRewardFromSlot(slot)
  ensureRewardCommandDisplayFromCeCalls(entry)
  appendLegendAlertExecute(entry)
}

export function overlayNamedMilestoneReward(
  entry: Record<string, unknown>,
  slots: AAMilestoneCategorySlots | undefined,
  role: keyof AAMilestoneCategorySlots
): void {
  const slot = slots?.[role]
  if (!slot) return
  applyMilestoneRewardToEntry(entry, slot)
}

export function ensureRewardCommandDisplayFromCeCalls(entry: any): void {
  const cmd = entry?.Reward?.Command
  if (!cmd?.Execute) return
  if (cmd.Display != null && String(cmd.Display).trim() !== '') return
  const lines = normalizeExecuteToLines(cmd.Execute)
  if (lines.length === 0) return
  const parts: string[] = []
  for (const line of lines) {
    const d = rewardDisplayFromCeExecuteLine(line)
    if (d == null) return
    parts.push(d)
  }
  cmd.Display = parts.join(' and ')
}

export type AACommandsSection = {
  [commandId: string]: Record<string, unknown>
}

/**
 * Merge AA Commands and Custom sections into existing AA config
 * Replaces Commands section entirely and merges Custom section (owned categories only)
 */
export function mergeAAConfig(
  existingConfigPath: string,
  newCommands: AACommandsSection,
  newCustom?: { [category: string]: { [tier: number]: any } }
): string {
  const fs = require('fs')
  const content = fs.readFileSync(existingConfigPath, 'utf-8')
  const config = yaml.parse(content)

  config.Commands = newCommands

  if (newCustom) {
    if (!config.Custom) {
      config.Custom = {}
    }
    for (const category of Object.keys(newCustom).sort()) {
      config.Custom[category] = newCustom[category]
    }
  }
  appendLegendAlertsInCustom(config.Custom)

  const { YAML_STRINGIFY_OPTIONS } = require('./utils/yamlOptions')
  return yaml.stringify(config, YAML_STRINGIFY_OPTIONS)
}
