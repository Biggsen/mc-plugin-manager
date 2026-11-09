import {
  Alert,
  Button,
  Checkbox,
  Group,
  Stack,
  Text,
  TextInput,
} from '@mantine/core'
import { IconFolderOpen } from '@tabler/icons-react'
import { BUILD_PLUGINS } from './buildScreenConstants'
import { OutputPathPresetSelect } from './OutputPathPresetSelect'
import { PreviewChangesModal, previewPageSummary } from './PreviewChangesResult'
import { usePreviewChanges } from './usePreviewChanges'
import type { BuildScreenModel } from './useBuildScreen'

const PLUGIN_LABELS = Object.fromEntries(BUILD_PLUGINS.map((plugin) => [plugin.id, plugin.label]))

type OutputSlice = Pick<
  BuildScreenModel,
  | 'server'
  | 'buildTarget'
  | 'discordSrv'
  | 'mcTebexSubdomain'
  | 'voteSites'
  | 'includeTestSite'
  | 'pluginOptions'
  | 'setPluginOptions'
  | 'ceFileSelection'
  | 'setCeFileSelection'
  | 'guideBookSelection'
  | 'setGuideBookSelection'
  | 'ecoreFileSelection'
  | 'setEcoreFileSelection'
  | 'crazyCratesFiles'
  | 'crazyCratesFileSelection'
  | 'setCrazyCratesFileSelection'
  | 'outDir'
  | 'handleOpenOutputFolder'
  | 'openFolderError'
  | 'setOpenFolderError'
  | 'savedOutputPaths'
  | 'selectOutputDirectory'
  | 'propagateToPluginFolders'
  | 'outputPresetsReady'
  | 'buildNote'
  | 'setBuildNote'
  | 'testBuild'
  | 'setTestBuild'
  | 'regenerate'
  | 'setRegenerate'
  | 'validationError'
  | 'setValidationError'
  | 'isBuilding'
  | 'handleBuild'
  | 'buildResult'
>

export function BuildOutputPanel({
  onOpenBuildSettings,
  ...props
}: OutputSlice & { onOpenBuildSettings?: () => void }) {
  const {
    outDir,
    handleOpenOutputFolder,
    openFolderError,
    setOpenFolderError,
    savedOutputPaths,
    selectOutputDirectory,
    propagateToPluginFolders,
    outputPresetsReady,
    buildNote,
    setBuildNote,
    testBuild,
    setTestBuild,
    regenerate,
    setRegenerate,
    validationError,
    setValidationError,
    isBuilding,
    handleBuild,
    buildResult,
    server,
    buildTarget,
    discordSrv,
    mcTebexSubdomain,
    voteSites,
    includeTestSite,
    pluginOptions,
    setPluginOptions,
    ceFileSelection,
    setCeFileSelection,
    guideBookSelection,
    setGuideBookSelection,
    ecoreFileSelection,
    setEcoreFileSelection,
    crazyCratesFiles,
    crazyCratesFileSelection,
    setCrazyCratesFileSelection,
  } = props

  const preview = usePreviewChanges({
    serverId: server.id,
    outDir,
    propagateToPluginFolders,
    buildTarget,
    discordSrv,
    mcTebexSubdomain,
    voteSites,
    includeTestSite,
    pluginOptions,
    setPluginOptions,
    ceFileSelection,
    setCeFileSelection,
    guideBookSelection,
    setGuideBookSelection,
    ecoreFileSelection,
    setEcoreFileSelection,
    crazyCratesFileIds: (crazyCratesFiles ?? []).map((file) => file.id),
    crazyCratesFileSelection,
    setCrazyCratesFileSelection,
    buildResult,
    setValidationError,
  })
  const previewSummary =
    preview.previewResult?.success && preview.previewResult.plugins
      ? previewPageSummary(preview.previewResult.plugins)
      : null

  return (
    <>
      <Stack gap="xs">
        <Text size="sm" fw={600}>
          Output directory <Text component="span" c="red">*</Text>
        </Text>
        {!outputPresetsReady && savedOutputPaths.length === 0 ? (
          <Text size="sm" c="dimmed">
            Loading output folders...
          </Text>
        ) : savedOutputPaths.length === 0 ? (
          <Group gap="sm">
            <Text size="sm" c="dimmed">
              No output folders are saved for this server.
            </Text>
            {onOpenBuildSettings && (
              <Button variant="default" onClick={onOpenBuildSettings}>
                Open Build settings
              </Button>
            )}
          </Group>
        ) : (
          <Group gap="sm" align="flex-end">
            <OutputPathPresetSelect
              showLabel={false}
              presets={savedOutputPaths}
              value={outDir}
              onChange={(path) => void selectOutputDirectory(path)}
              placeholder="Select an output folder..."
              flex={1}
              disabled={!outputPresetsReady}
            />
            <Button
              variant="default"
              leftSection={<IconFolderOpen size={16} />}
              onClick={() => void handleOpenOutputFolder()}
              disabled={!outDir.trim()}
            >
              Open folder
            </Button>
          </Group>
        )}
        {outDir.trim() && savedOutputPaths.length > 0 && (
          <Text size="xs" c="dimmed" lineClamp={1}>
            {outDir}
          </Text>
        )}
        {openFolderError && (
          <Alert color="red" title="Could not open folder" onClose={() => setOpenFolderError(null)} withCloseButton>
            {openFolderError}
          </Alert>
        )}
        <Text size="xs" c="dimmed">
          {propagateToPluginFolders
            ? 'Files will be written to plugin subfolders under the output directory (e.g. output/AdvancedAchievements/config.yml).'
            : 'Generated files will be written to this directory with server-prefixed names.'}
        </Text>
      </Stack>

      <Stack gap="xs">
        <TextInput
          label="Build note"
          description={
            testBuild
              ? 'Optional for test builds. Shown in build history and in generated config headers when set.'
              : 'Required. One line; shown in history and added as build-note= in generated configs.'
          }
          placeholder="e.g. Fix TAB footer for nether hub"
          value={buildNote}
          onChange={(e) => setBuildNote(e.currentTarget.value)}
        />
        <Checkbox
          label="Test build (no version bump)"
          checked={testBuild}
          onChange={(e) => {
            const next = e.currentTarget.checked
            setTestBuild(next)
            if (next) {
              setRegenerate(false)
              setValidationError(null)
            }
          }}
        />
        <Checkbox
          label="Regenerate"
          checked={regenerate}
          onChange={(e) => {
            const next = e.currentTarget.checked
            setRegenerate(next)
            if (next) setTestBuild(false)
          }}
        />
        <Text size="xs" c="dimmed">
          {testBuild
            ? 'Test builds reuse the current generator version, add emit=test to headers, and do not bump stored serials.'
            : regenerate
              ? 'Regenerate reprints each selected plugin at its stored serial and leaves the counters alone. Headers stay a normal release.'
              : 'A normal build bumps stored serials. Test builds add emit=test without bumping. Regenerate reprints the stored serials with a normal header.'}
        </Text>
      </Stack>

      {validationError && (
        <Alert color="red" title="Validation Error">
          {validationError}
        </Alert>
      )}

      <Group>
        <Button
          variant="default"
          onClick={() => void preview.handlePreview()}
          loading={preview.isPreviewing}
          disabled={!outDir.trim() || isBuilding}
        >
          Preview changes
        </Button>
        <Button
          onClick={() => void handleBuild()}
          loading={isBuilding}
          disabled={preview.isPreviewing || (!testBuild && !buildNote.trim())}
        >
          {testBuild ? 'Build Test Configs' : regenerate ? 'Regenerate Configs' : 'Build New Configs'}
        </Button>
      </Group>

      {preview.previewError && (
        <Alert color="red" title="Preview failed">
          <Text size="sm">{preview.previewError}</Text>
        </Alert>
      )}

      {previewSummary && (
        <Alert color={previewSummary.color} title="Preview">
          <Group justify="space-between" align="center" wrap="nowrap">
            <Text size="sm">{previewSummary.text}</Text>
            <Button variant="subtle" size="compact-sm" onClick={preview.openPreview}>
              View changes
            </Button>
          </Group>
        </Alert>
      )}

      {preview.previewResult?.success && preview.previewResult.plugins && preview.previewResult.previewId && (
        <PreviewChangesModal
          opened={preview.opened}
          previewId={preview.previewResult.previewId}
          onClose={preview.closePreview}
          plugins={preview.previewResult.plugins}
          pluginLabels={PLUGIN_LABELS}
          onSelectChanged={preview.selectPreviewChanges}
          onLoadDiff={preview.loadFileDiff}
          ignoreTrailingWhitespace={preview.ignoreTrailingWhitespace}
          ignoreTrailingWhitespaceDisabled={preview.isPreviewing}
          onIgnoreTrailingWhitespaceChange={preview.handleIgnoreTrailingWhitespaceChange}
        />
      )}

      {buildResult && (
        <Alert
          color={buildResult.success ? 'green' : 'red'}
          title={buildResult.success ? '✓ Build successful!' : '✗ Build failed'}
        >
          {buildResult.success ? (
            buildResult.buildId && (
              <Text size="sm">
                Build ID: {buildResult.buildId}
                <br />
                Output directory: {outDir}
              </Text>
            )
          ) : (
            <>
              {buildResult.error && (
                <>
                  <Text size="sm">{buildResult.error}</Text>
                  {buildResult.buildId && (
                    <Text size="xs" mt="xs">
                      Build ID: {buildResult.buildId}
                    </Text>
                  )}
                </>
              )}
            </>
          )}
        </Alert>
      )}
    </>
  )
}
