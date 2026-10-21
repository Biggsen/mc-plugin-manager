/**
 * Build plugin config: generate content for each plugin type and optionally run validation + write.
 * Used by the build-configs IPC handler to avoid repeated per-plugin blocks.
 */
const fs = require('fs')
const path = require('path')
const yaml = require('yaml')
const {
  resolveConfigPath,
  CONFIG_FILENAMES,
  PLUGIN_OUTPUT_RELATIVE,
} = require('../utils/configPathResolver')
const { writeTextDual } = require('./dualWrite')
const { ensureBuildDirectory } = require('../storage')
const { generateAACommands, generateAACustom, mergeAAConfig } = require('../aaGenerator')
const { resolveMilestoneRewardsForServer } = require('../milestoneRewardsResolve')
const {
  generateOwnedCEEvents,
  buildCEConfigBundle,
  getStartRegionAachId,
  CE_EVENT_FRAGMENT_BASENAMES,
} = require('../ceGenerator')
const { generateOwnedTABSections, mergeTABConfig } = require('../tabGenerator')
const { generateOwnedLMRules, mergeLMConfig } = require('../lmGenerator')
const { resolveDropTablesForServer, allLibraryTableNames } = require('../dropTableResolve')
const {
  generateOwnedLMCustomDropTables,
  mergeLMCustomDropsConfig,
} = require('../lmCustomDropsGenerator')
const { generateMCConfig } = require('../mcGenerator')
const { generateCWConfig } = require('../cwGenerator')
const {
  validateAADiff,
  validateCEDiff,
  validateTABDiff,
  validateLMDiff,
  validateLMCustomDropsDiff,
} = require('../diffValidator')
const { prependGeneratorVersionHeader } = require('../utils/generatorVersionHeader')

import type { PluginType, ServerProfile, BuildTarget } from '../types'
import type { BuildSession } from './buildSession'
import { resolveConfigServerName } from '../shared/resolveConfigServerName'
import { planCeFileEmit, writePlannedCeFiles } from './ceFileVersions'

export interface BuildInputs {
  generateAA?: boolean
  generateCE?: boolean
  generateTAB?: boolean
  generateLM?: boolean
  generateLMCustomDrops?: boolean
  generateMC?: boolean
  generateCW?: boolean
  mcTebexSubdomain?: string
  /** When set, only these ConditionalEvents file ids are written. Omitted means every file. */
  ceFiles?: string[]
  buildTarget?: BuildTarget
  outDir: string
  propagateToPluginFolders?: boolean
}

export interface ConfigSource {
  path: string
  isDefault: boolean
}

export interface BuildPluginContext {
  serverId: string
  buildId: string
  serverNameSanitized: string
  propagate: boolean
  /** Defaults to `serverId` if omitted (e.g. stale dist-electron). */
  profileId?: string
  /** Defaults to `new Date().toISOString()` if omitted. */
  generatedAt?: string
  /** Defaults to `1` if omitted — run `npm run build:electron` so buildHandlers passes the real serial. */
  nextGeneratorVersion?: number
  /** Passed through to generator header `build-note=` when non-empty after sanitize. */
  buildNote?: string
  /** When true, header includes `emit=test`. */
  testEmit?: boolean
  /** Reprint stored per-file serials and skip saving them. Independent of `testEmit`. */
  reuseStoredVersion?: boolean
}

function resolveDiscordInviteUrl(profile: ServerProfile): string {
  const target: BuildTarget = profile.build?.buildTarget === 'live' ? 'live' : 'next'
  return String(
    profile.discordSrvByTarget?.[target]?.discordInviteUrl ??
      profile.discordSrv?.discordInviteUrl ??
      ''
  ).trim()
}

/** Region has lore book or description text. */
function serverProfileHasLore(profile: ServerProfile): boolean {
  return (profile.regions || []).some(
    (r: { loreBookDescription?: string; description?: string }) =>
      Boolean((r.loreBookDescription ?? r.description)?.trim())
  )
}

/**
 * Generate config content for a single plugin. Does not validate or write.
 * CE also returns `ceEventFragments` for `ConditionalEvents/events/*.yml`.
 */
export function buildPluginContent(
  type: PluginType,
  profile: ServerProfile,
  inputs: BuildInputs,
  session: BuildSession
): {
  content: string
  configPath: string
  isDefault: boolean
  ceEventFragments?: Record<string, string>
  warnings?: string[]
  ownedDropTables?: string[]
} {
  const configPath = resolveConfigPath(type)
  const isDefault = true
  const configServerName = resolveConfigServerName(profile)

  switch (type) {
    case 'aa': {
      const newCommands = generateAACommands(profile.regions)
      const templateContent = fs.readFileSync(configPath, 'utf-8')
      const templateConfig = yaml.parse(templateContent)
      const milestoneResolved = resolveMilestoneRewardsForServer(profile, session)
      const newCustom = generateAACustom(
        profile.regions,
        templateConfig,
        profile.regionsMeta?.structureFamilies,
        configServerName,
        milestoneResolved?.categories
      )
      const content = mergeAAConfig(configPath, newCommands, newCustom)
      return { content, configPath, isDefault }
    }
    case 'ce': {
      const ownedEvents = generateOwnedCEEvents(
        profile.regions,
        profile.onboarding,
        profile.regionsMeta?.levelledMobs?.regionBands,
        profile.regionsMeta?.structureFamilies,
        profile.spawnCenter
      )
      const bundle = buildCEConfigBundle(configPath, ownedEvents, profile.regions || [])
      let content = bundle.mainYaml
      const ceEventFragments: Record<string, string> = {}
      const startAach = getStartRegionAachId(profile.onboarding, profile.regions)
      for (const basename of CE_EVENT_FRAGMENT_BASENAMES) {
        let body = bundle.eventFragmentYamls[basename]
        body = body.replace(/\{SERVER_NAME\}/g, configServerName)
        body = body.replace(/\{START_REGION_AACH\}/g, startAach)
        ceEventFragments[basename] = body
      }
      content = content.replace(/\{SERVER_NAME\}/g, configServerName)
      content = content.replace(/\{START_REGION_AACH\}/g, startAach)
      return { content, configPath, isDefault, ceEventFragments }
    }
    case 'tab': {
      const discordInvite = resolveDiscordInviteUrl(profile)
      const ownedTABSections = generateOwnedTABSections(
        profile.regions,
        configServerName,
        discordInvite
      )
      const content = mergeTABConfig(configPath, ownedTABSections)
      return { content, configPath, isDefault }
    }
    case 'lm': {
      const ownedLMRules = generateOwnedLMRules(profile.regions, profile.regionsMeta?.levelledMobs)
      const content = mergeLMConfig(configPath, ownedLMRules)
      return {
        content,
        configPath,
        isDefault,
      }
    }
    case 'mc': {
      const hasLore = serverProfileHasLore(profile)
      const content = generateMCConfig(
        configPath,
        configServerName,
        String(inputs.mcTebexSubdomain ?? profile.build?.mcTebexSubdomain ?? ''),
        profile.regions || [],
        hasLore,
        profile.spawnCenter,
        profile.onboarding
      )
      return { content, configPath, isDefault }
    }
    case 'lmcd': {
      const { resolved, warnings: resolveWarnings } = resolveDropTablesForServer(profile, session)
      const generated = generateOwnedLMCustomDropTables(resolved)
      const ownedDropTables = allLibraryTableNames(session)
      const content = mergeLMCustomDropsConfig(configPath, generated, ownedDropTables)
      return {
        content,
        configPath,
        isDefault,
        warnings: [...session.itemIndexWarnings, ...resolveWarnings, ...generated.warnings],
        ownedDropTables,
      }
    }
    case 'cw': {
      const discordInvite = resolveDiscordInviteUrl(profile)
      const hasLore = serverProfileHasLore(profile)
      const content = generateCWConfig(configPath, discordInvite, hasLore)
      return { content, configPath, isDefault }
    }
    default: {
      const _: never = type
      throw new Error(`Unknown plugin type: ${type}`)
    }
  }
}

export function validatePluginDiff(
  type: PluginType,
  configPath: string,
  content: string,
  ownedDropTables?: string[]
): { valid: boolean; error?: string } {
  switch (type) {
    case 'aa':
      return validateAADiff(configPath, content)
    case 'ce':
      return validateCEDiff(configPath, content)
    case 'tab':
      return validateTABDiff(configPath, content)
    case 'lm':
      return validateLMDiff(configPath, content)
    case 'lmcd':
      return validateLMCustomDropsDiff(configPath, content, ownedDropTables ?? [])
    case 'mc':
    case 'cw':
      return { valid: true }
    default: {
      const _: never = type
      return { valid: true }
    }
  }
}

/**
 * Generate content, validate diff, and write output for a single plugin.
 * Returns error message on failure; otherwise returns configSource.
 */
export function runPluginBuild(
  type: PluginType,
  profile: ServerProfile,
  inputs: BuildInputs,
  context: BuildPluginContext,
  session: BuildSession
):
  | { success: true; configSource: ConfigSource; warnings: string[]; ceFileVersions?: Record<string, number> }
  | { success: false; error: string } {
  try {
    const { content, configPath, isDefault, ceEventFragments, warnings, ownedDropTables } = buildPluginContent(
      type,
      profile,
      inputs,
      session
    )
    const validation = validatePluginDiff(type, configPath, content, ownedDropTables)
    if (!validation.valid) {
      return { success: false, error: validation.error || `${type.toUpperCase()} diff validation failed` }
    }
    const buildDir = ensureBuildDirectory(context.serverId, context.buildId)
    const generatedAt = context.generatedAt ?? new Date().toISOString()
    const profileId = context.profileId ?? context.serverId

    if (type === 'ce') {
      if (!ceEventFragments) {
        return { success: false, error: 'ConditionalEvents event fragments were not generated' }
      }
      const plan = planCeFileEmit(
        profile,
        inputs.ceFiles,
        Boolean(context.reuseStoredVersion ?? context.testEmit)
      )
      if ('error' in plan) {
        return { success: false, error: plan.error }
      }
      writePlannedCeFiles({
        versions: plan.versions,
        mainYaml: content,
        fragments: ceEventFragments,
        serverNameSanitized: context.serverNameSanitized,
        buildDir,
        outDir: inputs.outDir,
        propagate: context.propagate,
        profileId,
        buildId: context.buildId,
        generatedAt,
        buildNote: context.buildNote,
        testEmit: context.testEmit,
      })
      return {
        success: true,
        configSource: { path: configPath, isDefault },
        warnings: warnings ?? [],
        ceFileVersions: plan.versions,
      }
    }

    const nextRaw = context.nextGeneratorVersion
    const nextVersion =
      typeof nextRaw === 'number' && Number.isInteger(nextRaw) && nextRaw >= 1 ? nextRaw : 1
    const headerArgs = {
      plugin: type,
      profileId,
      buildId: context.buildId,
      nextVersion,
      generatedAt,
      buildNote: context.buildNote,
      testEmit: context.testEmit,
    }
    const contentToWrite = prependGeneratorVersionHeader(content, headerArgs)
    const flatName = `${context.serverNameSanitized}-${CONFIG_FILENAMES[type]}`
    writeTextDual({
      content: contentToWrite,
      flatName,
      buildDir,
      outDir: inputs.outDir,
      propagate: context.propagate,
      propagatedRelativePath: PLUGIN_OUTPUT_RELATIVE[type],
    })

    return {
      success: true,
      configSource: { path: configPath, isDefault },
      warnings: warnings ?? [],
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err)
    return { success: false, error: message }
  }
}
