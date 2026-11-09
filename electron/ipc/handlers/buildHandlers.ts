const { ipcMain } = require('electron')
const { existsSync } = require('fs')
const {
  loadServerProfile,
  saveServerProfile,
  saveBuildReport,
  loadBuildReport,
  listBuildSummaries,
} = require('../../storage')
const { computeRegionCounts, computeRegionStats } = require('../../utils/regionStats')
const { sanitizeServerName } = require('../../shared/stringFormatters')
const { validateBuildNoteInput } = require('../../utils/buildNotes')
const { createBuildEmitContext } = require('../../build/buildEmitContext')
const {
  emitRunPluginBuild,
  emitMcBuild,
  emitDiscordSrv,
  emitEssentials,
  emitBookGui,
  emitGriefPrevention,
  emitCrazyCrates,
  emitLuckPermsCopy,
  emitPlaceholderApiBundle,
  emitVotingPlugin,
  emitExplorationTotals,
  emptyGeneratedFlags,
} = require('../../build/emitters')

import { previewBuildChanges, previewCachedFileDiff } from '../../build/previewChanges'
import type {
  BuildResult,
  BuildReport,
  BuildTarget,
  PreviewBuildInputs,
  PreviewChangesResult,
  PreviewFileDiffResult,
} from '../../types'
import type { BuildHandlerInputs } from '../../build/buildHandlerInputs'
import type { EmitterResult } from '../../build/emitters/types'
import type { GeneratedFlags } from '../../build/emitters/generatedFlags'
import { resolveConfigServerName } from '../../shared/resolveConfigServerName'

type ConfigSources = NonNullable<BuildResult['configSources']>
type GeneratedKey = keyof GeneratedFlags

function applyEmitter(
  result: EmitterResult,
  buildId: string,
  generatedKey: GeneratedKey,
  generated: GeneratedFlags,
  configSources: ConfigSources,
  warnings: string[]
): BuildResult | null {
  if (!result.success) {
    return { success: false, error: result.error, buildId }
  }
  generated[generatedKey] = true
  if (result.configSource) {
    configSources[generatedKey] = result.configSource
  }
  if (result.warnings?.length) {
    warnings.push(...result.warnings)
  }
  return null
}

function anyPluginSelected(inputs: BuildHandlerInputs): boolean {
  return Boolean(
    inputs.generateAA ||
      inputs.generateBookGUI ||
      inputs.generateCE ||
      inputs.generateTAB ||
      inputs.generateLM ||
      inputs.generateLMCustomDrops ||
      inputs.generateMC ||
      inputs.generateCW ||
      inputs.generateEssentials ||
      inputs.generateDiscordSRV ||
      inputs.generateGriefPrevention ||
      inputs.generateCrazyCrates ||
      inputs.generateLuckPerms ||
      inputs.generatePlaceholderAPI ||
      inputs.generateVotingPlugin ||
      inputs.generateExplorationCore
  )
}

export function registerBuildHandlers(): void {
  ipcMain.handle(
    'build-configs',
    async (
      _event: unknown,
      serverId: string,
      inputs: BuildHandlerInputs
    ): Promise<BuildResult> => {
      try {
        const profile = loadServerProfile(serverId)
        if (!profile) {
          return { success: false, error: `Server profile not found: ${serverId}` }
        }
        if (!anyPluginSelected(inputs)) {
          return {
            success: false,
            error:
              'At least one plugin (AA, BookGUI, CE, ExplorationCore, TAB, LM, LM CustomDrops, MC, CommandWhitelist, EssentialsX, DiscordSRV, GriefPreventionData, CrazyCrates, LuckPerms, PlaceholderAPI, or VotingPlugin) must be selected',
          }
        }
        if (!inputs.outDir || inputs.outDir.trim().length === 0) {
          return { success: false, error: 'Output directory must be set' }
        }

        const testBuild = Boolean(inputs.testBuild)
        const regenerate = Boolean(inputs.regenerate) && !testBuild
        const buildTarget: BuildTarget = inputs.buildTarget === 'live' ? 'live' : 'next'
        const buildNoteTrimmed = String(inputs.buildNote ?? '').trim()
        const buildNoteValidationError = validateBuildNoteInput(testBuild, inputs.buildNote)
        if (buildNoteValidationError) {
          return { success: false, error: buildNoteValidationError }
        }

        const fs = require('fs')
        if (!existsSync(inputs.outDir)) {
          fs.mkdirSync(inputs.outDir, { recursive: true })
        }

        profile.build.buildTarget = buildTarget

        const configServerName = resolveConfigServerName(profile)
        const serverNameSanitized = sanitizeServerName(configServerName)
        const buildId = `build-${Date.now()}`
        const timestamp = new Date().toISOString()
        const headerStampNote = testBuild ? (buildNoteTrimmed || undefined) : buildNoteTrimmed

        const ctx = createBuildEmitContext({
          serverId,
          buildId,
          profile,
          inputs,
          serverNameSanitized,
          configServerName,
          buildTarget,
          testBuild,
          regenerate,
          headerStampNote,
          propagate: Boolean(inputs.propagateToPluginFolders),
          timestamp,
        })

        const warnings: string[] = []
        const errors: string[] = []
        const regionCounts = computeRegionStats(profile.regions)
        const regionCountsForTAB = computeRegionCounts(profile.regions)
        const generated = emptyGeneratedFlags()
        const configSources: ConfigSources = {}

        const run = (
          enabled: boolean | undefined,
          key: GeneratedKey,
          emit: () => EmitterResult
        ): BuildResult | null => {
          if (!enabled) return null
          return applyEmitter(emit(), buildId, key, generated, configSources, warnings)
        }

        let guideBookVersionsWritten: Record<string, number> | undefined
        let ceFileVersionsWritten: Record<string, number> | undefined
        let ecoreFileVersionsWritten: Record<string, number> | undefined
        let crazyCratesFileVersionsWritten: Record<string, number> | undefined
        let fail =
          run(inputs.generateAA, 'aa', () => emitRunPluginBuild('aa', ctx)) ??
          run(inputs.generateCE, 'ce', () => {
            const result = emitRunPluginBuild('ce', ctx)
            if (result.success && result.ceFileVersions) {
              ceFileVersionsWritten = result.ceFileVersions
            }
            return result
          }) ??
          run(inputs.generateExplorationCore, 'explorationcore', () => {
            const result = emitExplorationTotals(ctx)
            if (result.success && result.ecoreFileVersions) {
              ecoreFileVersionsWritten = result.ecoreFileVersions
            }
            return result
          }) ??
          run(inputs.generateDiscordSRV, 'discordsrv', () => emitDiscordSrv(ctx)) ??
          run(inputs.generateTAB, 'tab', () => emitRunPluginBuild('tab', ctx)) ??
          run(inputs.generateLM, 'lm', () => emitRunPluginBuild('lm', ctx)) ??
          run(inputs.generateLMCustomDrops, 'lmcd', () => emitRunPluginBuild('lmcd', ctx)) ??
          run(inputs.generateMC, 'mc', () => emitMcBuild(ctx)) ??
          run(inputs.generateCW, 'cw', () => emitRunPluginBuild('cw', ctx)) ??
          run(inputs.generateEssentials, 'essentials', () => emitEssentials(ctx)) ??
          run(inputs.generateBookGUI, 'bookgui', () => {
            const result = emitBookGui(ctx)
            if (result.success && result.guideBookVersions) {
              guideBookVersionsWritten = result.guideBookVersions
            }
            return result
          }) ??
          run(inputs.generateGriefPrevention, 'griefprevention', () => emitGriefPrevention(ctx)) ??
          run(inputs.generateCrazyCrates, 'crazycrates', () => {
            const result = emitCrazyCrates(ctx)
            if (result.success && result.crazyCratesFileVersions) {
              crazyCratesFileVersionsWritten = result.crazyCratesFileVersions
            }
            return result
          }) ??
          run(inputs.generateLuckPerms, 'luckperms', () => emitLuckPermsCopy(ctx)) ??
          run(inputs.generatePlaceholderAPI, 'placeholderapi', () => emitPlaceholderApiBundle(ctx)) ??
          run(inputs.generateVotingPlugin, 'votingplugin', () => emitVotingPlugin(ctx))

        if (fail) return fail

        const gvSnap = profile.generatorVersions
        const report: BuildReport = {
          buildId,
          timestamp,
          buildTarget,
          testBuild,
          ...(regenerate ? { regenerate: true } : {}),
          ...(buildNoteTrimmed.length > 0 ? { buildNote: buildNoteTrimmed } : {}),
          regionCounts,
          computedCounts: regionCountsForTAB,
          generated,
          configSources,
          warnings,
          errors,
          ...(gvSnap && Object.keys(gvSnap).length > 0
            ? { generatorVersionsSnapshot: { ...gvSnap } }
            : {}),
          ...(guideBookVersionsWritten && Object.keys(guideBookVersionsWritten).length > 0
            ? { guideBookVersionsSnapshot: { ...guideBookVersionsWritten } }
            : {}),
          ...(ceFileVersionsWritten && Object.keys(ceFileVersionsWritten).length > 0
            ? { ceFileVersionsSnapshot: { ...ceFileVersionsWritten } }
            : {}),
          ...(ecoreFileVersionsWritten && Object.keys(ecoreFileVersionsWritten).length > 0
            ? { ecoreFileVersionsSnapshot: { ...ecoreFileVersionsWritten } }
            : {}),
          ...(crazyCratesFileVersionsWritten && Object.keys(crazyCratesFileVersionsWritten).length > 0
            ? { crazyCratesFileVersionsSnapshot: { ...crazyCratesFileVersionsWritten } }
            : {}),
        }
        saveBuildReport(serverId, buildId, report)

        profile.build.lastBuildId = buildId
        profile.build.buildTarget = buildTarget
        profile.build.outputDirectory = inputs.outDir
        if (typeof inputs.propagateToPluginFolders === 'boolean') {
          profile.build.propagateToPluginFolders = inputs.propagateToPluginFolders
        }
        if (inputs.discordSrv !== undefined) {
          profile.discordSrvByTarget = {
            ...(profile.discordSrvByTarget ?? {}),
            [buildTarget]: {
              ...(profile.discordSrvByTarget?.[buildTarget] ?? {}),
              ...inputs.discordSrv,
            },
          }
        }
        saveServerProfile(profile)

        return { success: true, buildId, configSources }
      } catch (error: unknown) {
        const err = error as Error
        return {
          success: false,
          error: err.message || 'Unknown error during build',
        }
      }
    }
  )

  ipcMain.handle(
    'preview-build-changes',
    async (
      _event: unknown,
      serverId: string,
      inputs: PreviewBuildInputs
    ): Promise<PreviewChangesResult> => {
      const profile = loadServerProfile(serverId)
      if (!profile) {
        return { success: false, error: `Server profile not found: ${serverId}` }
      }
      return previewBuildChanges(profile, inputs)
    }
  )

  ipcMain.handle(
    'preview-build-file-diff',
    async (
      _event: unknown,
      previewId: string,
      relativePath: string,
      ignoreTrailingWhitespace: boolean
    ): Promise<PreviewFileDiffResult> => {
      return previewCachedFileDiff(previewId, relativePath, ignoreTrailingWhitespace !== false)
    }
  )

  ipcMain.handle(
    'read-build-report',
    async (_event: unknown, serverId: string, buildId: string): Promise<BuildReport | null> => {
      return loadBuildReport(serverId, buildId)
    }
  )

  ipcMain.handle(
    'list-builds',
    async (_event: unknown, serverId: string) => {
      return listBuildSummaries(serverId)
    }
  )
}
