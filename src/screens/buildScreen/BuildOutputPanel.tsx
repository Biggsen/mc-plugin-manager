import { useEffect, useMemo, useState } from 'react'
import {
  Alert,
  Button,
  Checkbox,
  Group,
  Select,
  Stack,
  Text,
  TextInput,
} from '@mantine/core'
import { IconFolderOpen } from '@tabler/icons-react'
import {
  BUILD_PLUGINS,
  derivePresetNameFromPath,
  getOutputPathPresetLabel,
} from './buildScreenConstants'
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
  | 'outDir'
  | 'setOutDir'
  | 'handleSelectOutputDir'
  | 'handleOpenOutputFolder'
  | 'openFolderError'
  | 'setOpenFolderError'
  | 'savedOutputPaths'
  | 'upsertSavedOutputPath'
  | 'removeSavedOutputPath'
  | 'propagateToPluginFolders'
  | 'setPropagateToPluginFolders'
  | 'buildNote'
  | 'setBuildNote'
  | 'testBuild'
  | 'setTestBuild'
  | 'validationError'
  | 'setValidationError'
  | 'isBuilding'
  | 'handleBuild'
  | 'buildResult'
>

export function BuildOutputPanel(props: OutputSlice) {
  const {
    outDir,
    setOutDir,
    handleSelectOutputDir,
    handleOpenOutputFolder,
    openFolderError,
    setOpenFolderError,
    savedOutputPaths,
    upsertSavedOutputPath,
    removeSavedOutputPath,
    propagateToPluginFolders,
    setPropagateToPluginFolders,
    buildNote,
    setBuildNote,
    testBuild,
    setTestBuild,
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
    buildResult,
    setValidationError,
  })
  const previewSummary =
    preview.previewResult?.success && preview.previewResult.plugins
      ? previewPageSummary(preview.previewResult.plugins)
      : null

  const [presetName, setPresetName] = useState('')

  const savedPathOptions = useMemo(
    () =>
      savedOutputPaths.map((preset) => ({
        value: preset.path,
        label: getOutputPathPresetLabel(preset),
      })),
    [savedOutputPaths]
  )

  useEffect(() => {
    const match = savedOutputPaths.find((preset) => preset.path === outDir)
    if (match) {
      setPresetName(match.name?.trim() || derivePresetNameFromPath(match.path))
      return
    }
    if (outDir.trim()) {
      setPresetName(derivePresetNameFromPath(outDir))
      return
    }
    setPresetName('')
  }, [outDir, savedOutputPaths])

  return (
    <>
      <Stack gap="xs">
        <Text size="sm" fw={600}>
          Output Directory <Text component="span" c="red">*</Text>
        </Text>
        <Group gap="sm">
          <TextInput
            value={outDir}
            onChange={(e) => setOutDir(e.currentTarget.value)}
            placeholder="Select output directory..."
            readOnly
            flex={1}
          />
          <Button variant="default" onClick={() => void handleSelectOutputDir()}>
            Browse...
          </Button>
          <Button
            variant="default"
            leftSection={<IconFolderOpen size={16} />}
            onClick={() => void handleOpenOutputFolder()}
            disabled={!outDir.trim()}
          >
            Open folder
          </Button>
        </Group>
        {openFolderError && (
          <Alert color="red" title="Could not open folder" onClose={() => setOpenFolderError(null)} withCloseButton>
            {openFolderError}
          </Alert>
        )}
        <Select
          label="Saved paths"
          placeholder="Select a saved output path..."
          value={savedOutputPaths.some((preset) => preset.path === outDir) ? outDir : null}
          data={savedPathOptions}
          onChange={(value) => {
            if (!value) return
            setOutDir(value)
            upsertSavedOutputPath(value)
          }}
          clearable
          searchable
          filter={({ options, search }) => {
            const query = search.trim().toLowerCase()
            if (!query) return options
            return options.filter((option) => {
              if (!('value' in option)) return false
              const preset = savedOutputPaths.find((item) => item.path === option.value)
              const haystack = [
                option.label,
                preset?.path,
                preset?.name,
              ]
                .filter(Boolean)
                .join(' ')
                .toLowerCase()
              return haystack.includes(query)
            })
          }}
          renderOption={({ option }) => {
            const preset = savedOutputPaths.find((item) => item.path === option.value)
            return (
              <Stack gap={0} py={2}>
                <Text size="sm" fw={500} lineClamp={1}>
                  {option.label}
                </Text>
                {preset && (
                  <Text size="xs" c="dimmed" lineClamp={1}>
                    {preset.path}
                  </Text>
                )}
              </Stack>
            )
          }}
        />
        <Group gap="sm" align="end">
          <TextInput
            label="Preset name"
            description="Shown in the saved paths list instead of the full path."
            placeholder="e.g. Teledosi · live workspace"
            value={presetName}
            onChange={(e) => setPresetName(e.currentTarget.value)}
            flex={1}
          />
          <Button
            variant="default"
            onClick={() => upsertSavedOutputPath(outDir, presetName)}
            disabled={!outDir.trim()}
          >
            Save current
          </Button>
          <Button
            variant="subtle"
            color="red"
            onClick={() => removeSavedOutputPath(outDir)}
            disabled={!savedOutputPaths.some((preset) => preset.path === outDir)}
          >
            Remove
          </Button>
        </Group>
        <Checkbox
          label="Propagate to plugin folders"
          checked={propagateToPluginFolders}
          onChange={(e) => setPropagateToPluginFolders(e.currentTarget.checked)}
        />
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
            if (next) setValidationError(null)
          }}
        />
        <Text size="xs" c="dimmed">
          Test builds reuse the current generator version, add emit=test to headers, and do not bump stored
          serials—useful for iterating before a real release.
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
          Build Configs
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
