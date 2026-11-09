const fs = require('fs')
const path = require('path')

import { CE_EVENT_FRAGMENT_BASENAMES } from '../ceGenerator'
import { resolveCrazyCratesForServer } from '../crateResolve'
import { buildCrateYamlFromTemplate } from '../crateYamlFromTemplate'
import {
  generateDiscordSrvConfigContent,
  readDiscordSrvMessagesContent,
  readDiscordSrvTemplatePaths,
} from '../discordSrvGenerator'
import { buildDetectionSites, renderDetectionSitesYaml } from '../detectionSites'
import { renderExplorationConfigYaml } from '../explorationConfig'
import { buildExplorationTotals, renderExplorationTotalsYaml } from '../explorationTotals'
import { buildLocationIndex, renderLocationIndexYaml } from '../locationIndex'
import { renderMilestonesDocument } from '../milestonesYaml'
import { renderStructureCountersYaml } from '../structureCounters'
import { resolveMilestoneRewardsForServer } from '../milestoneRewardsResolve'
import { CE_CONFIG_FILE_ID } from '../shared/ceFileCatalog'
import { resolveConfigServerName } from '../shared/resolveConfigServerName'
import { sanitizeServerName } from '../shared/stringFormatters'
import type {
  BuildTarget,
  PluginType,
  PreviewBuildInputs,
  PreviewChangesResult,
  PreviewFileDiffResult,
  PreviewPluginResult,
  ServerProfile,
} from '../types'
import {
  CONFIG_FILENAMES,
  PLUGIN_OUTPUT_RELATIVE,
  getCEEventFragmentFlatName,
  getCEEventFragmentPropagatedRelativePath,
} from '../utils/configPathResolver'
import {
  CRAZY_CRATES_MAIN_TEMPLATE,
  getCrazyCratesBundledTemplatePath,
} from '../utils/crazyCratesBundledConfig'
import { getGriefPreventionBundledConfigPath } from '../utils/griefPreventionBundledConfig'
import { getGuideBooksSourceDir } from '../utils/guideBooksDir'
import {
  LUCKPERMS_BUNDLED_EXPORT_FILENAME,
  getLuckPermsBundledExportPath,
} from '../utils/luckPermsBundledExport'
import {
  getPlaceholderApiBundledRoot,
  listPlaceholderApiBundledRelativePaths,
} from '../utils/placeholderApiBundledDir'
import {
  getVoteSitesFooterPath,
  getVoteSitesHeaderPath,
  getVotingPluginConfigPath,
} from '../utils/votingPluginBundledDir'
import { generateVoteSitesYaml } from '../voteSitesGenerator'
import { createBuildSession, type BuildSession } from './buildSession'
import { crazyCratesFlatName, crazyCratesPropagatedRelativePath } from './crazyCratesFileVersions'
import { ecoreFlatName, ecorePropagatedRelativePath } from './ecoreFileVersions'
import {
  CRAZYCRATES_CONFIG_FILE_ID,
  crazyCratesCrateFileId,
} from '../shared/crazyCratesFileCatalog'
import { buildPluginContent, validatePluginDiff, type BuildInputs } from './buildPluginConfig'
import {
  diffPlannedFiles,
  previewOutputRelative,
  unifiedDiffForPlannedFile,
  type PlannedPreviewFile,
} from './previewCompare'
import { discordSrvRequiredFieldsError, mergeDiscordSrvSettings } from './emitters/discordSrvValidation'
import { guideBooksToWrite } from './emitters/guideBookSelection'
import { mcTebexSubdomainError } from './emitters/mcValidation'
import { resolveUserVoteSitesForProfile, votingPluginVoteSitesError } from './emitters/votingPluginValidation'

/** Same order as the Build Config plugin list. */
const PREVIEW_PLUGIN_IDS = [
  'aa',
  'bookgui',
  'discordsrv',
  'essentials',
  'cw',
  'ce',
  'explorationcore',
  'crazycrates',
  'lm',
  'lmcd',
  'luckperms',
  'mc',
  'placeholderapi',
  'votingplugin',
  'tab',
  'griefprevention',
] as const

type PreviewPluginId = (typeof PREVIEW_PLUGIN_IDS)[number]

interface PlanContext {
  profile: ServerProfile
  session: BuildSession
  inputs: BuildInputs
  propagate: boolean
  serverName: string
  configServerName: string
  buildTarget: BuildTarget
  discordSrv: PreviewBuildInputs['discordSrv']
}

function planned(relativePath: string, body: string | Buffer, fileId?: string): PlannedPreviewFile {
  return {
    relativePath: relativePath.replace(/\\/g, '/'),
    body,
    ...(fileId ? { fileId } : {}),
  }
}

function placed(
  ctx: PlanContext,
  flatName: string,
  propagatedRelativePath: string,
  body: string | Buffer,
  fileId?: string
): PlannedPreviewFile {
  return planned(previewOutputRelative(ctx.propagate, flatName, propagatedRelativePath), body, fileId)
}

function dedupeLast(files: PlannedPreviewFile[]): PlannedPreviewFile[] {
  const byPath = new Map<string, PlannedPreviewFile>()
  for (const file of files) byPath.set(file.relativePath, file)
  return [...byPath.values()]
}

function essentialsTemplatesBase(): string {
  const electron = require('electron')
  return electron.app.isPackaged
    ? path.join(electron.app.getAppPath(), 'dist-electron', 'assets', 'templates')
    : path.join(__dirname, '..', 'assets', 'templates')
}

function hasLore(profile: ServerProfile): boolean {
  return (profile.regions || []).some((region) => Boolean((region.loreBookDescription ?? region.description)?.trim()))
}

function planRunPlugin(type: PluginType, ctx: PlanContext): PlannedPreviewFile[] {
  if (type === 'mc') {
    const error = mcTebexSubdomainError(ctx.inputs)
    if (error) throw new Error(error)
  }
  const built = buildPluginContent(type, ctx.profile, ctx.inputs, ctx.session)
  const validation = validatePluginDiff(type, built.configPath, built.content, built.ownedDropTables)
  if (!validation.valid) {
    throw new Error(validation.error || `${type.toUpperCase()} diff validation failed`)
  }
  if (type === 'ce') {
    if (!built.ceEventFragments) {
      throw new Error('ConditionalEvents event fragments were not generated')
    }
    const files = [
      placed(
        ctx,
        `${ctx.serverName}-${CONFIG_FILENAMES.ce}`,
        PLUGIN_OUTPUT_RELATIVE.ce,
        built.content,
        CE_CONFIG_FILE_ID
      ),
    ]
    for (const basename of CE_EVENT_FRAGMENT_BASENAMES) {
      const body = built.ceEventFragments[basename]
      if (typeof body !== 'string') {
        throw new Error(`ConditionalEvents fragment missing: ${basename}`)
      }
      files.push(
        placed(
          ctx,
          getCEEventFragmentFlatName(ctx.serverName, basename),
          getCEEventFragmentPropagatedRelativePath(basename),
          body,
          basename
        )
      )
    }
    return files
  }
  return [
    placed(ctx, `${ctx.serverName}-${CONFIG_FILENAMES[type]}`, PLUGIN_OUTPUT_RELATIVE[type], built.content),
  ]
}

function planBookGui(ctx: PlanContext): PlannedPreviewFile[] {
  const guideBooksDir = getGuideBooksSourceDir()
  const bookFiles = fs.readdirSync(guideBooksDir).filter((filename: string) => filename.endsWith('.yml'))
  const books = guideBooksToWrite(bookFiles, undefined, hasLore(ctx.profile))
  if (books.length === 0) {
    throw new Error('BookGUI requires at least one guide book that can be written')
  }
  return books.map((filename: string) => {
    const content = fs.readFileSync(path.join(guideBooksDir, filename), 'utf-8')
    const substituted = content.replace(/\{SERVER_NAME\}/g, ctx.configServerName)
    // BookGUI always lands in BookGUI/books, including when plugin folders are not propagated.
    return planned(`BookGUI/books/${filename}`, substituted, filename)
  })
}

function planDiscord(ctx: PlanContext): PlannedPreviewFile[] {
  const merged = mergeDiscordSrvSettings({
    inputs: { discordSrv: ctx.discordSrv },
    profile: ctx.profile,
    buildTarget: ctx.buildTarget,
  })
  const error = discordSrvRequiredFieldsError(merged)
  if (error) throw new Error(error)
  const { configPath, messagesPath } = readDiscordSrvTemplatePaths()
  return [
    placed(
      ctx,
      `${ctx.serverName}-discordsrv-config.yml`,
      path.join('DiscordSRV', 'config.yml'),
      generateDiscordSrvConfigContent(configPath, merged)
    ),
    placed(
      ctx,
      `${ctx.serverName}-discordsrv-messages.yml`,
      path.join('DiscordSRV', 'messages.yml'),
      readDiscordSrvMessagesContent(messagesPath)
    ),
  ]
}

function planEssentials(ctx: PlanContext): PlannedPreviewFile[] {
  const templatesBase = essentialsTemplatesBase()
  const configTemplate = path.join(templatesBase, 'essentials-config.yml')
  const rulesTemplate = path.join(templatesBase, 'essentials-rules.txt')
  if (!fs.existsSync(configTemplate) || !fs.existsSync(rulesTemplate)) {
    throw new Error(`Bundled EssentialsX templates not found in: ${templatesBase}`)
  }
  return [
    placed(
      ctx,
      `${ctx.serverName}-essentials-config.yml`,
      path.join('essentials', 'config.yml'),
      fs.readFileSync(configTemplate, 'utf-8')
    ),
    placed(
      ctx,
      `${ctx.serverName}-essentials-rules.txt`,
      path.join('essentials', 'rules.txt'),
      fs.readFileSync(rulesTemplate, 'utf-8')
    ),
  ]
}

function planExploration(ctx: PlanContext): PlannedPreviewFile[] {
  const totals = renderExplorationTotalsYaml(
    buildExplorationTotals(ctx.profile.regions ?? [], ctx.profile.regionsMeta?.structureFamilies)
  )
  const milestoneResolved = resolveMilestoneRewardsForServer(ctx.profile, ctx.session)
  const milestones = renderMilestonesDocument({
    regions: ctx.profile.regions ?? [],
    structureFamilies: ctx.profile.regionsMeta?.structureFamilies,
    serverName: ctx.configServerName,
    slotsByCategory: milestoneResolved?.categories,
  })
  return [
    placed(
      ctx,
      ecoreFlatName(ctx.serverName, 'config'),
      ecorePropagatedRelativePath('config'),
      renderExplorationConfigYaml(ctx.configServerName),
      'config'
    ),
    placed(
      ctx,
      ecoreFlatName(ctx.serverName, 'totals'),
      ecorePropagatedRelativePath('totals'),
      totals,
      'totals'
    ),
    placed(
      ctx,
      ecoreFlatName(ctx.serverName, 'location-index'),
      ecorePropagatedRelativePath('location-index'),
      renderLocationIndexYaml(
        buildLocationIndex(ctx.profile.regions ?? [], ctx.profile.regionsMeta?.levelledMobs?.regionBands)
      ),
      'location-index'
    ),
    placed(
      ctx,
      ecoreFlatName(ctx.serverName, 'structure-counters'),
      ecorePropagatedRelativePath('structure-counters'),
      renderStructureCountersYaml(ctx.profile.regionsMeta?.structureFamilies),
      'structure-counters'
    ),
    placed(
      ctx,
      ecoreFlatName(ctx.serverName, 'milestones'),
      ecorePropagatedRelativePath('milestones'),
      milestones.yaml,
      'milestones'
    ),
    placed(
      ctx,
      ecoreFlatName(ctx.serverName, 'detection-sites'),
      ecorePropagatedRelativePath('detection-sites'),
      renderDetectionSitesYaml(buildDetectionSites(ctx.profile.regions ?? []).sites),
      'detection-sites'
    ),
  ]
}

function planCrazyCrates(ctx: PlanContext): PlannedPreviewFile[] {
  const files: PlannedPreviewFile[] = [
    placed(
      ctx,
      crazyCratesFlatName(ctx.serverName, CRAZYCRATES_CONFIG_FILE_ID),
      crazyCratesPropagatedRelativePath(CRAZYCRATES_CONFIG_FILE_ID),
      fs.readFileSync(getCrazyCratesBundledTemplatePath(CRAZY_CRATES_MAIN_TEMPLATE), 'utf-8'),
      CRAZYCRATES_CONFIG_FILE_ID
    ),
  ]
  const { crates } = resolveCrazyCratesForServer(ctx.profile)
  for (const row of crates) {
    const fileId = crazyCratesCrateFileId(row.outputStem)
    const { yaml: crateYaml } = buildCrateYamlFromTemplate({
      libraryEntry: row.libraryEntry ?? null,
      legacyStem: row.legacyStem,
      itemIndex: ctx.session.itemIndex,
    })
    files.push(
      placed(
        ctx,
        crazyCratesFlatName(ctx.serverName, fileId),
        crazyCratesPropagatedRelativePath(fileId),
        crateYaml,
        fileId
      )
    )
  }
  return files
}

function planLuckPerms(ctx: PlanContext): PlannedPreviewFile[] {
  return [
    placed(
      ctx,
      `${ctx.serverName}-luckperms-${LUCKPERMS_BUNDLED_EXPORT_FILENAME}`,
      path.join('LuckPerms', LUCKPERMS_BUNDLED_EXPORT_FILENAME),
      fs.readFileSync(getLuckPermsBundledExportPath())
    ),
  ]
}

function planPlaceholderApi(ctx: PlanContext): PlannedPreviewFile[] {
  const bundledRoot = getPlaceholderApiBundledRoot()
  const files: PlannedPreviewFile[] = []
  for (const rel of listPlaceholderApiBundledRelativePaths()) {
    const srcPath = path.join(bundledRoot, rel)
    const flatName = `${ctx.serverName}-placeholderapi-${rel.replace(/[/\\]/g, '-')}`
    const propagated = path.join('PlaceholderAPI', rel)
    const ext = path.extname(rel).toLowerCase()
    const body = ext === '.yml' || ext === '.yaml' ? fs.readFileSync(srcPath, 'utf-8') : fs.readFileSync(srcPath)
    files.push(placed(ctx, flatName, propagated, body))
  }
  return dedupeLast(files)
}

function planVoting(ctx: PlanContext): PlannedPreviewFile[] {
  const error = votingPluginVoteSitesError(ctx.profile)
  if (error) throw new Error(error)
  const voteSitesBody = generateVoteSitesYaml(
    resolveUserVoteSitesForProfile(ctx.profile),
    fs.readFileSync(getVoteSitesHeaderPath(), 'utf-8'),
    fs.readFileSync(getVoteSitesFooterPath(), 'utf-8'),
    { includeTestSite: Boolean(ctx.profile.votingPlugin?.includeTestSite) }
  )
  return [
    placed(
      ctx,
      `${ctx.serverName}-votingplugin-config.yml`,
      path.join('VotingPlugin', 'Config.yml'),
      fs.readFileSync(getVotingPluginConfigPath(), 'utf-8')
    ),
    placed(
      ctx,
      `${ctx.serverName}-votingplugin-votesites.yml`,
      path.join('VotingPlugin', 'VoteSites.yml'),
      voteSitesBody
    ),
  ]
}

function planGriefPrevention(ctx: PlanContext): PlannedPreviewFile[] {
  return [
    placed(
      ctx,
      `${ctx.serverName}-griefpreventiondata-config.yml`,
      path.join('GriefPreventionData', 'config.yml'),
      fs.readFileSync(getGriefPreventionBundledConfigPath(), 'utf-8')
    ),
  ]
}

function planPlugin(id: PreviewPluginId, ctx: PlanContext): PlannedPreviewFile[] {
  switch (id) {
    case 'aa':
    case 'ce':
    case 'tab':
    case 'lm':
    case 'lmcd':
    case 'mc':
    case 'cw':
      return planRunPlugin(id, ctx)
    case 'bookgui':
      return planBookGui(ctx)
    case 'discordsrv':
      return planDiscord(ctx)
    case 'essentials':
      return planEssentials(ctx)
    case 'explorationcore':
      return planExploration(ctx)
    case 'crazycrates':
      return planCrazyCrates(ctx)
    case 'luckperms':
      return planLuckPerms(ctx)
    case 'placeholderapi':
      return planPlaceholderApi(ctx)
    case 'votingplugin':
      return planVoting(ctx)
    case 'griefprevention':
      return planGriefPrevention(ctx)
    default: {
      const _exhaustive: never = id
      throw new Error(`Unknown plugin: ${_exhaustive}`)
    }
  }
}

function prepareProfile(profile: ServerProfile, inputs: PreviewBuildInputs): ServerProfile {
  const clone = structuredClone(profile)
  const buildTarget: BuildTarget = inputs.buildTarget === 'live' ? 'live' : 'next'
  clone.build = {
    ...(clone.build ?? { outputDirectory: inputs.outDir }),
    buildTarget,
    ...(inputs.mcTebexSubdomain !== undefined ? { mcTebexSubdomain: inputs.mcTebexSubdomain.trim() } : {}),
  }
  if (inputs.voteSites || inputs.includeTestSite !== undefined) {
    clone.votingPlugin = {
      voteSites: inputs.voteSites ?? clone.votingPlugin?.voteSites ?? [],
      includeTestSite: inputs.includeTestSite ?? Boolean(clone.votingPlugin?.includeTestSite),
    }
  }
  if (inputs.discordSrv) {
    const merged = mergeDiscordSrvSettings({
      inputs: { discordSrv: inputs.discordSrv },
      profile: clone,
      buildTarget,
    })
    clone.discordSrvByTarget = {
      ...(clone.discordSrvByTarget ?? {}),
      [buildTarget]: merged,
    }
  }
  return clone
}

function errorMessage(error: unknown): string {
  return error instanceof Error && error.message ? error.message : 'Preview failed'
}

interface CachedPluginPlan {
  id: PreviewPluginId
  planned?: PlannedPreviewFile[]
  error?: string
}

interface PreviewBodyCache {
  key: string
  previewId: string
  outDir: string
  plugins: CachedPluginPlan[]
  files: Map<string, PlannedPreviewFile>
}

let previewSerial = 0
let previewBodyCache: PreviewBodyCache | null = null

function nextPreviewId(): string {
  previewSerial += 1
  return String(previewSerial)
}

/** Everything that changes generated file bodies. Trailing-whitespace is compared later. */
function previewGenerationKey(profile: ServerProfile, inputs: PreviewBuildInputs): string | null {
  try {
    return JSON.stringify({
      profile,
      outDir: String(inputs.outDir ?? '').trim(),
      propagateToPluginFolders: Boolean(inputs.propagateToPluginFolders),
      buildTarget: inputs.buildTarget === 'live' ? 'live' : 'next',
      discordSrv: inputs.discordSrv ?? null,
      mcTebexSubdomain: inputs.mcTebexSubdomain?.trim() ?? '',
      voteSites: inputs.voteSites ?? null,
      includeTestSite: inputs.includeTestSite ?? null,
    })
  } catch {
    return null
  }
}

function rememberPlans(key: string, previewId: string, outDir: string, plugins: CachedPluginPlan[]) {
  const files = new Map<string, PlannedPreviewFile>()
  for (const plugin of plugins) {
    if (!plugin.planned) continue
    for (const file of plugin.planned) files.set(file.relativePath, file)
  }
  previewBodyCache = { key, previewId, outDir, plugins, files }
}

function classifyPlans(
  plans: CachedPluginPlan[],
  outDir: string,
  ignoreTrailingWhitespace: boolean
): PreviewPluginResult[] {
  return plans.map((plugin) => {
    if (plugin.error || !plugin.planned) {
      return {
        id: plugin.id,
        status: 'error' as const,
        error: plugin.error || 'Preview failed',
        files: [],
      }
    }
    const files = diffPlannedFiles(outDir, plugin.planned, { ignoreTrailingWhitespace })
    return {
      id: plugin.id,
      status: files.length > 0 ? ('changed' as const) : ('unchanged' as const),
      files,
    }
  })
}

/**
 * Generate every plugin's output in memory and compare it with the output directory.
 * Does not write files, bump generator versions, or build unified diffs.
 * A repeat with the same inputs and a different whitespace flag reuses the cached bodies.
 */
export function previewBuildChanges(profile: ServerProfile, inputs: PreviewBuildInputs): PreviewChangesResult {
  const outDir = String(inputs.outDir ?? '').trim()
  if (!outDir) {
    return { success: false, error: 'Output directory must be set' }
  }
  if (!fs.existsSync(outDir) || !fs.statSync(outDir).isDirectory()) {
    previewBodyCache = null
    return { success: false, error: 'Output directory does not exist, so there is nothing to compare.' }
  }

  const ignoreTrailingWhitespace = inputs.ignoreTrailingWhitespace !== false
  const key = previewGenerationKey(profile, inputs)
  if (key && previewBodyCache?.key === key) {
    const previewId = nextPreviewId()
    previewBodyCache.previewId = previewId
    return {
      success: true,
      previewId,
      plugins: classifyPlans(previewBodyCache.plugins, outDir, ignoreTrailingWhitespace),
    }
  }

  let session: BuildSession
  try {
    session = createBuildSession()
  } catch (error: unknown) {
    return { success: false, error: errorMessage(error) }
  }

  const prepared = prepareProfile(profile, inputs)
  const buildTarget: BuildTarget = prepared.build.buildTarget === 'live' ? 'live' : 'next'
  const configServerName = resolveConfigServerName(prepared)
  const ctx: PlanContext = {
    profile: prepared,
    session,
    inputs: {
      outDir,
      propagateToPluginFolders: Boolean(inputs.propagateToPluginFolders),
      mcTebexSubdomain: prepared.build.mcTebexSubdomain,
      buildTarget,
    },
    propagate: Boolean(inputs.propagateToPluginFolders),
    serverName: sanitizeServerName(configServerName),
    configServerName,
    buildTarget,
    discordSrv: inputs.discordSrv,
  }

  const plans: CachedPluginPlan[] = []
  for (const id of PREVIEW_PLUGIN_IDS) {
    try {
      plans.push({ id, planned: planPlugin(id, ctx) })
    } catch (error: unknown) {
      plans.push({ id, error: errorMessage(error) })
    }
  }

  const previewId = nextPreviewId()
  rememberPlans(key ?? previewId, previewId, outDir, plans)
  return {
    success: true,
    previewId,
    plugins: classifyPlans(plans, outDir, ignoreTrailingWhitespace),
  }
}

/** Line diff for one file from the most recent preview with this id. */
export function previewCachedFileDiff(
  previewId: string,
  relativePath: string,
  ignoreTrailingWhitespace: boolean
): PreviewFileDiffResult {
  const cached = previewBodyCache
  if (!cached || cached.previewId !== previewId) {
    return { success: false, error: 'That preview expired. Run preview again.' }
  }
  const file = cached.files.get(relativePath)
  if (!file) {
    return { success: false, error: 'That file is not in this preview.' }
  }
  const unifiedDiff = unifiedDiffForPlannedFile(cached.outDir, file, { ignoreTrailingWhitespace })
  if (!unifiedDiff) {
    return { success: false, error: 'Binary files have no line diff.' }
  }
  return { success: true, unifiedDiff }
}
