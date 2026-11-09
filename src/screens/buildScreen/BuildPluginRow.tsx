import { type Dispatch, type SetStateAction } from 'react'
import { Checkbox, Collapse, Group, Paper, Stack, Text, TextInput, UnstyledButton } from '@mantine/core'
import type { BuildTarget, DiscordSrvSettings, VotingPluginVoteSite } from '../../types'
import { voteSiteRowReady } from '../../utils/votingPluginVoteSite'
import { VotingPluginRowConfig } from './VotingPluginRowConfig'
import {
  BUILD_DEPENDENCY_SECTION_LABELS,
  type BuildDependencySection,
  type BuildPluginId,
} from './buildScreenConstants'
import { CE_FILES, type CeFileId } from './ceFileCatalog'
import { crazyCratesFileChecked, type CrazyCratesFileRow } from './crazyCratesFileCatalog'
import { ECORE_FILES, type EcoreFileId } from './ecoreFileCatalog'
import { GUIDE_BOOKS, type GuideBookFilename } from './guideBookCatalog'

type BuildPluginEntry = (typeof import('./buildScreenConstants').BUILD_PLUGINS)[number]

export interface BuildPluginRowProps {
  plugin: BuildPluginEntry
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  lastGeneratedLabel: string
  expanded: boolean
  onToggleExpand: () => void
  onOpenSection?: (section: BuildDependencySection) => void
  buildTarget: BuildTarget
  discordSrv: DiscordSrvSettings
  setDiscordSrv: Dispatch<SetStateAction<DiscordSrvSettings>>
  persistDiscordSrv: (target: BuildTarget, next: DiscordSrvSettings) => Promise<void>
  mcTebexSubdomain: string
  setMcTebexSubdomain: (value: string) => void
  voteSites: VotingPluginVoteSite[]
  includeTestSite: boolean
  onPersistVotingPlugin: (config: { voteSites: VotingPluginVoteSite[]; includeTestSite: boolean }) => Promise<void>
  guideBookSelection: Record<GuideBookFilename, boolean>
  onGuideBookSelectionChange: (filename: GuideBookFilename, checked: boolean) => void
  guideBookVersionLabels: Record<GuideBookFilename, string>
  ceFileSelection: Record<CeFileId, boolean>
  onCeFileSelectionChange: (id: CeFileId, checked: boolean) => void
  ceFileVersionLabels: Record<CeFileId, string>
  ecoreFileSelection: Record<EcoreFileId, boolean>
  onEcoreFileSelectionChange: (id: EcoreFileId, checked: boolean) => void
  ecoreFileVersionLabels: Record<EcoreFileId, string>
  crazyCratesFiles: CrazyCratesFileRow[] | null
  crazyCratesFileSelection: Record<string, boolean>
  onCrazyCratesFileSelectionChange: (id: string, checked: boolean) => void
  crazyCratesFileVersionLabels: Record<string, string>
}

function discordSrvIncomplete(d: DiscordSrvSettings): boolean {
  return (
    !d.botToken?.trim() ||
    !d.globalChannelId?.trim() ||
    !d.statusChannelId?.trim() ||
    !d.discordInviteUrl?.trim()
  )
}

function readinessHint(
  pluginId: BuildPluginId,
  checked: boolean,
  discordSrv: DiscordSrvSettings,
  mcTebexSubdomain: string,
  voteSites: VotingPluginVoteSite[],
  includeTestSite: boolean
): string | null {
  if (!checked) return null
  if (pluginId === 'discordsrv' && discordSrvIncomplete(discordSrv)) {
    return 'Required fields missing'
  }
  if (pluginId === 'mc' && !mcTebexSubdomain.trim()) {
    return 'Tebex subdomain required'
  }
  if (pluginId === 'votingplugin') {
    const hasSites = voteSites.some(voteSiteRowReady)
    if (!hasSites && !includeTestSite) {
      return 'At least one vote site required'
    }
  }
  return null
}

function DiscordSrvRowConfig({
  buildTarget,
  discordSrv,
  setDiscordSrv,
  persistDiscordSrv,
}: Pick<
  BuildPluginRowProps,
  'buildTarget' | 'discordSrv' | 'setDiscordSrv' | 'persistDiscordSrv'
>) {
  return (
    <Stack gap="sm">
      <Text size="xs" c="dimmed">
        Values are written into generated config.yml. Console channel ID may be left empty to disable the
        console channel.
      </Text>
      <Text size="xs" fw={600}>
        Editing target: {buildTarget.toUpperCase()}
      </Text>
      <TextInput
        label="Bot token"
        type="password"
        value={discordSrv.botToken ?? ''}
        onChange={(e) => {
          const botToken = e.currentTarget.value
          setDiscordSrv((prev) => ({ ...prev, botToken }))
        }}
        onBlur={(e) =>
          void persistDiscordSrv(buildTarget, { ...discordSrv, botToken: e.currentTarget.value })
        }
      />
      <TextInput
        label="Global channel ID"
        value={discordSrv.globalChannelId ?? ''}
        onChange={(e) => {
          const globalChannelId = e.currentTarget.value
          setDiscordSrv((prev) => ({ ...prev, globalChannelId }))
        }}
        onBlur={(e) =>
          void persistDiscordSrv(buildTarget, { ...discordSrv, globalChannelId: e.currentTarget.value })
        }
      />
      <TextInput
        label="Status channel ID"
        value={discordSrv.statusChannelId ?? ''}
        onChange={(e) => {
          const statusChannelId = e.currentTarget.value
          setDiscordSrv((prev) => ({ ...prev, statusChannelId }))
        }}
        onBlur={(e) =>
          void persistDiscordSrv(buildTarget, { ...discordSrv, statusChannelId: e.currentTarget.value })
        }
      />
      <TextInput
        label="Console channel ID (optional)"
        value={discordSrv.consoleChannelId ?? ''}
        onChange={(e) => {
          const consoleChannelId = e.currentTarget.value
          setDiscordSrv((prev) => ({ ...prev, consoleChannelId }))
        }}
        onBlur={(e) =>
          void persistDiscordSrv(buildTarget, { ...discordSrv, consoleChannelId: e.currentTarget.value })
        }
      />
      <TextInput
        label="Discord invite URL"
        value={discordSrv.discordInviteUrl ?? ''}
        onChange={(e) => {
          const discordInviteUrl = e.currentTarget.value
          setDiscordSrv((prev) => ({ ...prev, discordInviteUrl }))
        }}
        onBlur={(e) =>
          void persistDiscordSrv(buildTarget, {
            ...discordSrv,
            discordInviteUrl: e.currentTarget.value,
          })
        }
      />
    </Stack>
  )
}

function MyCommandRowConfig({
  mcTebexSubdomain,
  setMcTebexSubdomain,
}: Pick<BuildPluginRowProps, 'mcTebexSubdomain' | 'setMcTebexSubdomain'>) {
  return (
    <TextInput
      label="Tebex subdomain"
      description="Used for /store URL as https://[subdomain].tebex.io"
      placeholder="e.g. charidh"
      value={mcTebexSubdomain}
      onChange={(e) => setMcTebexSubdomain(e.currentTarget.value)}
    />
  )
}

export function BuildPluginRow(props: BuildPluginRowProps) {
  const {
    plugin,
    checked,
    onCheckedChange,
    lastGeneratedLabel,
    expanded,
    onToggleExpand,
    onOpenSection,
    buildTarget,
    discordSrv,
    setDiscordSrv,
    persistDiscordSrv,
    mcTebexSubdomain,
    setMcTebexSubdomain,
    voteSites,
    includeTestSite,
    onPersistVotingPlugin,
    guideBookSelection,
    onGuideBookSelectionChange,
    guideBookVersionLabels,
    ceFileSelection,
    onCeFileSelectionChange,
    ceFileVersionLabels,
    ecoreFileSelection,
    onEcoreFileSelectionChange,
    ecoreFileVersionLabels,
    crazyCratesFiles,
    crazyCratesFileSelection,
    onCrazyCratesFileSelectionChange,
    crazyCratesFileVersionLabels,
  } = props

  const hasBuildConfig = 'hasBuildConfig' in plugin && plugin.hasBuildConfig
  const usesSections = 'usesSections' in plugin ? plugin.usesSections : undefined
  const usesNote = 'usesSectionsNote' in plugin ? plugin.usesSectionsNote : undefined
  const hint = readinessHint(plugin.id, checked, discordSrv, mcTebexSubdomain, voteSites, includeTestSite)

  return (
    <Stack gap={4}>
      <Group wrap="nowrap" align="flex-start" gap="sm">
        <Checkbox
          checked={checked}
          onChange={(e) => onCheckedChange(e.currentTarget.checked)}
          aria-label={plugin.label}
          mt={2}
        />
        <Stack gap={2} flex={1} miw={0}>
          <Group gap={8} wrap="wrap">
            <Text size="sm">{plugin.label}</Text>
            {plugin.id !== 'bookgui' &&
              plugin.id !== 'ce' &&
              plugin.id !== 'explorationcore' &&
              plugin.id !== 'crazycrates' && (
              <Text size="xs" c="dimmed">
                Last generated: {lastGeneratedLabel}
              </Text>
            )}
            {hint && (
              <Text size="xs" c="orange">
                {hint}
              </Text>
            )}
          </Group>

          {checked && hasBuildConfig && (
            <UnstyledButton
              onClick={onToggleExpand}
              c="blue.6"
              td="underline"
              fz="xs"
              lh={1.3}
              style={{ alignSelf: 'flex-start' }}
            >
              {expanded ? 'Configure ▾' : 'Configure ▸'}
            </UnstyledButton>
          )}

          {checked && usesSections && usesSections.length > 0 && (
            <Group gap={4} wrap="wrap">
              <Text fz="xs" c="dimmed" lh={1.3}>
                Uses
              </Text>
              {usesSections.map((section, i) => (
                <Group key={section} gap={4}>
                  {i > 0 && (
                    <Text fz="xs" c="dimmed" lh={1.3}>
                      ,
                    </Text>
                  )}
                  {onOpenSection ? (
                    <UnstyledButton
                      onClick={() => onOpenSection(section)}
                      c="blue.6"
                      td="underline"
                      fz="xs"
                      lh={1.3}
                    >
                      {BUILD_DEPENDENCY_SECTION_LABELS[section]}
                      {section === 'regions' && usesNote ? ` (${usesNote})` : ''}
                    </UnstyledButton>
                  ) : (
                    <Text fz="xs" c="dimmed" lh={1.3}>
                      {BUILD_DEPENDENCY_SECTION_LABELS[section]}
                      {section === 'regions' && usesNote ? ` (${usesNote})` : ''}
                    </Text>
                  )}
                </Group>
              ))}
            </Group>
          )}

          {checked && plugin.id === 'bookgui' && (
            <Stack gap={4} mt={4}>
              <Text fz="xs" c="dimmed">
                Only checked books are written. The others keep their current version.
              </Text>
              {GUIDE_BOOKS.map((book) => (
                <Group key={book.filename} gap={8} wrap="nowrap">
                  <Checkbox
                    size="xs"
                    label={book.label}
                    checked={guideBookSelection[book.filename]}
                    onChange={(e) => onGuideBookSelectionChange(book.filename, e.currentTarget.checked)}
                  />
                  <Text size="xs" c="dimmed">
                    Last generated: {guideBookVersionLabels[book.filename]}
                  </Text>
                </Group>
              ))}
            </Stack>
          )}

          {checked && plugin.id === 'ce' && (
            <Stack gap={4} mt={4}>
              <Text fz="xs" c="dimmed">
                Only checked files are written. The others keep their current version.
              </Text>
              {CE_FILES.map((file) => (
                <Group key={file.id} gap={8} wrap="nowrap">
                  <Checkbox
                    size="xs"
                    label={file.label}
                    checked={ceFileSelection[file.id]}
                    onChange={(e) => onCeFileSelectionChange(file.id, e.currentTarget.checked)}
                  />
                  <Text size="xs" c="dimmed">
                    Last generated: {ceFileVersionLabels[file.id]}
                  </Text>
                </Group>
              ))}
            </Stack>
          )}

          {checked && plugin.id === 'explorationcore' && (
            <Stack gap={4} mt={4}>
              <Text fz="xs" c="dimmed">
                Only checked files are written. The others keep their current version.
              </Text>
              {ECORE_FILES.map((file) => (
                <Group key={file.id} gap={8} wrap="nowrap">
                  <Checkbox
                    size="xs"
                    label={file.label}
                    checked={ecoreFileSelection[file.id]}
                    onChange={(e) => onEcoreFileSelectionChange(file.id, e.currentTarget.checked)}
                  />
                  <Text size="xs" c="dimmed">
                    Last generated: {ecoreFileVersionLabels[file.id]}
                  </Text>
                </Group>
              ))}
            </Stack>
          )}

          {checked && plugin.id === 'crazycrates' && (
            <Stack gap={4} mt={4}>
              <Text fz="xs" c="dimmed">
                Only checked files are written. The others keep their current version.
              </Text>
              {crazyCratesFiles == null ? (
                <Text fz="xs" c="dimmed">
                  Loading crates...
                </Text>
              ) : (
                crazyCratesFiles.map((file) => (
                  <Group key={file.id} gap={8} wrap="nowrap">
                    <Checkbox
                      size="xs"
                      label={file.label}
                      checked={crazyCratesFileChecked(crazyCratesFileSelection, file.id)}
                      onChange={(e) => onCrazyCratesFileSelectionChange(file.id, e.currentTarget.checked)}
                    />
                    <Text size="xs" c="dimmed">
                      Last generated: {crazyCratesFileVersionLabels[file.id] ?? 'not generated yet'}
                    </Text>
                  </Group>
                ))
              )}
            </Stack>
          )}

          {hasBuildConfig && checked && (
            <Collapse in={expanded}>
              <Paper withBorder p="sm" mt={4} bg="dark.6">
                {plugin.id === 'discordsrv' && (
                  <DiscordSrvRowConfig
                    buildTarget={buildTarget}
                    discordSrv={discordSrv}
                    setDiscordSrv={setDiscordSrv}
                    persistDiscordSrv={persistDiscordSrv}
                  />
                )}
                {plugin.id === 'mc' && (
                  <MyCommandRowConfig
                    mcTebexSubdomain={mcTebexSubdomain}
                    setMcTebexSubdomain={setMcTebexSubdomain}
                  />
                )}
                {plugin.id === 'votingplugin' && (
                  <VotingPluginRowConfig
                    voteSites={voteSites}
                    includeTestSite={includeTestSite}
                    onPersistVotingPlugin={onPersistVotingPlugin}
                  />
                )}
              </Paper>
            </Collapse>
          )}
        </Stack>
      </Group>
    </Stack>
  )
}
