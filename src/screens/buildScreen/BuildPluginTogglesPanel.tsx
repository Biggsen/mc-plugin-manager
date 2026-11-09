import { memo } from 'react'
import { Checkbox, Stack, Text } from '@mantine/core'
import type { VotingPluginVoteSite } from '../../types'
import { voteSiteRowReady } from '../../utils/votingPluginVoteSite'
import { BUILD_PLUGINS, type BuildDependencySection, type BuildPluginId } from './buildScreenConstants'
import { CE_FILES, type CeFileId } from './ceFileCatalog'
import { ECORE_FILES, type EcoreFileId } from './ecoreFileCatalog'
import { GUIDE_BOOKS, type GuideBookFilename } from './guideBookCatalog'
import { BuildPluginRow } from './BuildPluginRow'
import type { BuildScreenModel } from './useBuildScreen'

type PluginTogglesSlice = Pick<
  BuildScreenModel,
  | 'buildTarget'
  | 'setBuildTarget'
  | 'pluginOptions'
  | 'setPluginOptions'
  | 'getLastGeneratedVersionLabel'
  | 'discordSrv'
  | 'setDiscordSrv'
  | 'expandedPluginId'
  | 'setExpandedPluginId'
  | 'persistDiscordSrv'
  | 'mcTebexSubdomain'
  | 'setMcTebexSubdomain'
  | 'voteSites'
  | 'includeTestSite'
  | 'persistVotingPlugin'
  | 'guideBookSelection'
  | 'setGuideBookSelection'
  | 'getGuideBookVersionLabel'
  | 'ceFileSelection'
  | 'setCeFileSelection'
  | 'getCeFileVersionLabel'
  | 'ecoreFileSelection'
  | 'setEcoreFileSelection'
  | 'getEcoreFileVersionLabel'
  | 'crazyCratesFiles'
  | 'crazyCratesFileSelection'
  | 'setCrazyCratesFileSelection'
  | 'getCrazyCratesFileVersionLabel'
>

interface BuildPluginTogglesPanelProps extends PluginTogglesSlice {
  onOpenSection?: (section: BuildDependencySection) => void
}

function pluginNeedsConfig(
  id: BuildPluginId,
  discordSrv: PluginTogglesSlice['discordSrv'],
  tebex: string,
  voteSites: VotingPluginVoteSite[],
  includeTestSite: boolean
): boolean {
  if (id === 'discordsrv') {
    return (
      !discordSrv.botToken?.trim() ||
      !discordSrv.globalChannelId?.trim() ||
      !discordSrv.statusChannelId?.trim() ||
      !discordSrv.discordInviteUrl?.trim()
    )
  }
  if (id === 'mc') return !tebex.trim()
  if (id === 'votingplugin') {
    const hasSites = voteSites.some(voteSiteRowReady)
    return !hasSites && !includeTestSite
  }
  return false
}

export const BuildPluginTogglesPanel = memo(function BuildPluginTogglesPanel({
  onOpenSection,
  ...props
}: BuildPluginTogglesPanelProps) {
  const {
    buildTarget,
    setBuildTarget,
    pluginOptions,
    setPluginOptions,
    getLastGeneratedVersionLabel,
    discordSrv,
    setDiscordSrv,
    expandedPluginId,
    setExpandedPluginId,
    persistDiscordSrv,
    mcTebexSubdomain,
    setMcTebexSubdomain,
    voteSites,
    includeTestSite,
    persistVotingPlugin,
    guideBookSelection,
    setGuideBookSelection,
    getGuideBookVersionLabel,
    ceFileSelection,
    setCeFileSelection,
    getCeFileVersionLabel,
    ecoreFileSelection,
    setEcoreFileSelection,
    getEcoreFileVersionLabel,
    crazyCratesFiles,
    crazyCratesFileSelection,
    setCrazyCratesFileSelection,
    getCrazyCratesFileVersionLabel,
  } = props

  function handleCheckedChange(id: BuildPluginId, checked: boolean) {
    setPluginOptions((prev) => ({
      ...prev,
      [id]: { ...prev[id], generate: checked },
    }))
    if (!checked) {
      if (expandedPluginId === id) setExpandedPluginId(null)
      return
    }
    const plugin = BUILD_PLUGINS.find((p) => p.id === id)
    if (
      plugin &&
      'hasBuildConfig' in plugin &&
      plugin.hasBuildConfig &&
      pluginNeedsConfig(id, discordSrv, mcTebexSubdomain, voteSites, includeTestSite)
    ) {
      setExpandedPluginId(id)
    }
  }

  return (
    <Stack gap="xs">
      <Text size="sm" fw={600}>
        Build target
      </Text>
      <Checkbox
        label="Live build target (unchecked = next)"
        checked={buildTarget === 'live'}
        onChange={(e) => setBuildTarget(e.currentTarget.checked ? 'live' : 'next')}
      />
      <Text size="xs" c="dimmed">
        Select which environment receives DiscordSRV values for this build.
      </Text>
      <Text size="sm" fw={600}>
        Select Plugins to Generate:
      </Text>
      <Stack gap="sm">
        {BUILD_PLUGINS.map((p) => (
          <BuildPluginRow
            key={p.id}
            plugin={p}
            checked={pluginOptions[p.id].generate}
            onCheckedChange={(checked) => handleCheckedChange(p.id, checked)}
            lastGeneratedLabel={getLastGeneratedVersionLabel(p.id)}
            expanded={expandedPluginId === p.id}
            onToggleExpand={() =>
              setExpandedPluginId((current) => (current === p.id ? null : p.id))
            }
            onOpenSection={onOpenSection}
            buildTarget={buildTarget}
            discordSrv={discordSrv}
            setDiscordSrv={setDiscordSrv}
            persistDiscordSrv={persistDiscordSrv}
            mcTebexSubdomain={mcTebexSubdomain}
            setMcTebexSubdomain={setMcTebexSubdomain}
            voteSites={voteSites}
            includeTestSite={includeTestSite}
            onPersistVotingPlugin={persistVotingPlugin}
            guideBookSelection={guideBookSelection}
            onGuideBookSelectionChange={(filename: GuideBookFilename, checked: boolean) =>
              setGuideBookSelection((prev) => ({ ...prev, [filename]: checked }))
            }
            guideBookVersionLabels={Object.fromEntries(
              GUIDE_BOOKS.map((book) => [book.filename, getGuideBookVersionLabel(book.filename)])
            ) as Record<GuideBookFilename, string>}
            ceFileSelection={ceFileSelection}
            onCeFileSelectionChange={(id: CeFileId, checked: boolean) =>
              setCeFileSelection((prev) => ({ ...prev, [id]: checked }))
            }
            ceFileVersionLabels={Object.fromEntries(
              CE_FILES.map((file) => [file.id, getCeFileVersionLabel(file.id)])
            ) as Record<CeFileId, string>}
            ecoreFileSelection={ecoreFileSelection}
            onEcoreFileSelectionChange={(id: EcoreFileId, checked: boolean) =>
              setEcoreFileSelection((prev) => ({ ...prev, [id]: checked }))
            }
            ecoreFileVersionLabels={Object.fromEntries(
              ECORE_FILES.map((file) => [file.id, getEcoreFileVersionLabel(file.id)])
            ) as Record<EcoreFileId, string>}
            crazyCratesFiles={crazyCratesFiles}
            crazyCratesFileSelection={crazyCratesFileSelection}
            onCrazyCratesFileSelectionChange={(id: string, checked: boolean) =>
              setCrazyCratesFileSelection((prev) => ({ ...prev, [id]: checked }))
            }
            crazyCratesFileVersionLabels={Object.fromEntries(
              (crazyCratesFiles ?? []).map((file) => [file.id, getCrazyCratesFileVersionLabel(file.id)])
            )}
          />
        ))}
      </Stack>
      <Text size="sm" c="dimmed">
        Checked plugins use bundled defaults plus your server data. Plugins with Configure need build-time
        settings before you build.
      </Text>
    </Stack>
  )
})
