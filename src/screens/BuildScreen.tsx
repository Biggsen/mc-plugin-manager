import { Stack, Text } from '@mantine/core'
import type { ServerProfile } from '../types'
import { BuildOutputPanel } from './buildScreen/BuildOutputPanel'
import { BuildPluginTogglesPanel } from './buildScreen/BuildPluginTogglesPanel'
import { BuildReportPanel } from './buildScreen/BuildReportPanel'
import type { BuildDependencySection } from './buildScreen/buildScreenConstants'
import { useBuildScreen } from './buildScreen/useBuildScreen'

interface BuildScreenProps {
  server: ServerProfile
  /** Called after build success or DiscordSRV persist so parent state matches saved profile (survives tab unmount). */
  onServerUpdate?: (server: ServerProfile) => void
  /** Jump to a server data section (Regions, Onboarding, etc.) from plugin dependency links. */
  onOpenSection?: (section: BuildDependencySection) => void
  /** Open the Build settings page to add or rename output folders. */
  onOpenBuildSettings?: () => void
}

export function BuildScreen({ server, onServerUpdate, onOpenSection, onOpenBuildSettings }: BuildScreenProps) {
  const build = useBuildScreen({ server, onServerUpdate })

  return (
    <Stack gap="xl">
      <Text size="sm" c="dimmed">
        Generate or include config files for the selected plugins. Bundled defaults are used for each plugin
        template.
      </Text>

      <BuildPluginTogglesPanel
        onOpenSection={onOpenSection}
        buildTarget={build.buildTarget}
        setBuildTarget={build.setBuildTarget}
        pluginOptions={build.pluginOptions}
        setPluginOptions={build.setPluginOptions}
        getLastGeneratedVersionLabel={build.getLastGeneratedVersionLabel}
        discordSrv={build.discordSrv}
        setDiscordSrv={build.setDiscordSrv}
        expandedPluginId={build.expandedPluginId}
        setExpandedPluginId={build.setExpandedPluginId}
        persistDiscordSrv={build.persistDiscordSrv}
        mcTebexSubdomain={build.mcTebexSubdomain}
        setMcTebexSubdomain={build.setMcTebexSubdomain}
        voteSites={build.voteSites}
        includeTestSite={build.includeTestSite}
        persistVotingPlugin={build.persistVotingPlugin}
        guideBookSelection={build.guideBookSelection}
        setGuideBookSelection={build.setGuideBookSelection}
        getGuideBookVersionLabel={build.getGuideBookVersionLabel}
        ceFileSelection={build.ceFileSelection}
        setCeFileSelection={build.setCeFileSelection}
        getCeFileVersionLabel={build.getCeFileVersionLabel}
        ecoreFileSelection={build.ecoreFileSelection}
        setEcoreFileSelection={build.setEcoreFileSelection}
        getEcoreFileVersionLabel={build.getEcoreFileVersionLabel}
        crazyCratesFiles={build.crazyCratesFiles}
        crazyCratesFileSelection={build.crazyCratesFileSelection}
        setCrazyCratesFileSelection={build.setCrazyCratesFileSelection}
        getCrazyCratesFileVersionLabel={build.getCrazyCratesFileVersionLabel}
      />
      <BuildOutputPanel {...build} onOpenBuildSettings={onOpenBuildSettings} />
      <BuildReportPanel {...build} />
    </Stack>
  )
}
