import {
  Badge,
  Button,
  Group,
  List,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from '@mantine/core'
import { BUILD_PLUGINS, PLUGIN_VERSION_KEY_BY_ID } from './buildScreenConstants'
import { CE_FILES } from './ceFileCatalog'
import { crazyCratesFileLabel } from './crazyCratesFileCatalog'
import { ECORE_FILES } from './ecoreFileCatalog'
import { GUIDE_BOOKS } from './guideBookCatalog'
import type { BuildScreenModel } from './useBuildScreen'

type ReportSlice = Pick<
  BuildScreenModel,
  'server' | 'buildReport' | 'pastBuilds' | 'loadBuildReport'
>

export function BuildReportPanel({ server, buildReport, pastBuilds, loadBuildReport }: ReportSlice) {
  return (
    <>
      {buildReport && (
        <Paper p="lg" withBorder>
          <Title order={3} mb="md">
            Build Report
          </Title>

          <Stack gap="xs" mb="md">
            <Text size="sm" c="dimmed">
              Build ID:{' '}
              <Text component="span" fw={600} c="dark">
                {buildReport.buildId}
              </Text>
            </Text>
            {buildReport.buildTarget && (
              <Text size="sm" c="dimmed">
                Target:{' '}
                <Text component="span" fw={600} c="dark">
                  {buildReport.buildTarget}
                </Text>
              </Text>
            )}
            <Text size="sm" c="dimmed">
              Timestamp: {new Date(buildReport.timestamp).toLocaleString()}
            </Text>
            {buildReport.testBuild && (
              <Badge color="orange" variant="light" size="sm" w="fit-content">
                Test build
              </Badge>
            )}
            {buildReport.regenerate && (
              <Badge color="blue" variant="light" size="sm" w="fit-content">
                Regenerate
              </Badge>
            )}
            {buildReport.buildNote && (
              <Text size="sm">
                <Text component="span" fw={600}>
                  Note:{' '}
                </Text>
                {buildReport.buildNote}
              </Text>
            )}
          </Stack>

          <Stack gap="md" mb="md">
            <Text size="sm" fw={600}>
              Region Counts:
            </Text>
            <SimpleGrid cols={{ base: 3, sm: 5 }} spacing="md">
              {[
                { label: 'Overworld', value: buildReport.regionCounts.overworld },
                { label: 'Nether', value: buildReport.regionCounts.nether },
                { label: 'Hearts', value: buildReport.regionCounts.hearts },
                { label: 'Villages', value: buildReport.regionCounts.villages },
                { label: 'Regions', value: buildReport.regionCounts.regions },
                { label: 'System', value: buildReport.regionCounts.system },
                { label: 'Structures', value: buildReport.regionCounts.structures },
                { label: 'Water', value: buildReport.regionCounts.water ?? 0 },
              ].map(({ label, value }) => (
                <Stack key={label} gap={4}>
                  <Text size="sm" c="dimmed">
                    {label}
                  </Text>
                  <Text size="lg" fw={700}>
                    {value}
                  </Text>
                </Stack>
              ))}
            </SimpleGrid>
          </Stack>

          <Stack gap="xs" mb="md">
            <Text size="sm" fw={600}>
              Generated:
            </Text>
            <Text size="sm">
              {(() => {
                const generated = BUILD_PLUGINS.filter((p) => buildReport.generated?.[p.id]).map((p) => {
                  if (p.id === 'bookgui') {
                    const written = buildReport.guideBookVersionsSnapshot
                    if (written && Object.keys(written).length > 0) {
                      const books = GUIDE_BOOKS.filter((book) => written[book.filename] != null)
                        .map((book) => `${book.label} v${written[book.filename]}`)
                        .join(', ')
                      return `✓ ${p.label} (${books})`
                    }
                  }
                  if (p.id === 'ce') {
                    const written = buildReport.ceFileVersionsSnapshot
                    if (written && Object.keys(written).length > 0) {
                      const files = CE_FILES.filter((file) => written[file.id] != null)
                        .map((file) => `${file.label} v${written[file.id]}`)
                        .join(', ')
                      return `✓ ${p.label} (${files})`
                    }
                  }
                  if (p.id === 'explorationcore') {
                    const written = buildReport.ecoreFileVersionsSnapshot
                    if (written && Object.keys(written).length > 0) {
                      const files = ECORE_FILES.filter((file) => written[file.id] != null)
                        .map((file) => `${file.label} v${written[file.id]}`)
                        .join(', ')
                      return `✓ ${p.label} (${files})`
                    }
                  }
                  if (p.id === 'crazycrates') {
                    const written = buildReport.crazyCratesFileVersionsSnapshot
                    if (written && Object.keys(written).length > 0) {
                      const files = Object.keys(written)
                        .sort((a, b) => {
                          if (a === 'config') return -1
                          if (b === 'config') return 1
                          return crazyCratesFileLabel(a).localeCompare(crazyCratesFileLabel(b))
                        })
                        .map((id) => `${crazyCratesFileLabel(id)} v${written[id]}`)
                        .join(', ')
                      return `✓ ${p.label} (${files})`
                    }
                  }
                  const versionKey = PLUGIN_VERSION_KEY_BY_ID[p.id]
                  const version =
                    buildReport.generatorVersionsSnapshot?.[versionKey] ?? server.generatorVersions?.[versionKey]
                  const versionLabel = Number.isFinite(version) ? ` (v${version})` : ''
                  return `✓ ${p.label}${versionLabel}`
                })
                return generated.length > 0 ? generated.join(' • ') : 'None'
              })()}
            </Text>
          </Stack>

          {buildReport.configSources && (
            <Stack gap="xs" mb="md">
              <Text size="sm" fw={600}>
                Config Sources:
              </Text>
              <Stack gap={4}>
                {BUILD_PLUGINS.map((p) => {
                  const src = buildReport.configSources?.[p.id]
                  if (!src) return null
                  return (
                    <Text key={p.id} size="sm">
                      <Text component="span" fw={600}>
                        {p.label}:
                      </Text>{' '}
                      {src.isDefault ? (
                        <Text component="span" c="green">
                          Bundled default
                        </Text>
                      ) : (
                        <Text component="span" c="dimmed">
                          {src.path}
                        </Text>
                      )}
                    </Text>
                  )
                })}
              </Stack>
            </Stack>
          )}

          {buildReport.computedCounts && (
            <Stack gap="md" mb="md">
              <Text size="sm" fw={600}>
                Computed Counts (TAB):
              </Text>
              <SimpleGrid cols={{ base: 2, sm: 3 }} spacing="md">
                {[
                  { label: 'Overworld Regions', value: buildReport.computedCounts.overworldRegions },
                  { label: 'Overworld Hearts', value: buildReport.computedCounts.overworldHearts },
                  { label: 'Overworld Nerves', value: buildReport.computedCounts.overworldNerves },
                  { label: 'Overworld Souls', value: buildReport.computedCounts.overworldSouls },
                  { label: 'Nether Regions', value: buildReport.computedCounts.netherRegions },
                  { label: 'Nether Hearts', value: buildReport.computedCounts.netherHearts },
                  { label: 'Villages', value: buildReport.computedCounts.villages },
                  { label: 'Total', value: buildReport.computedCounts.total },
                ].map(({ label, value }) => (
                  <Stack key={label} gap={4}>
                    <Text size="sm" c="dimmed">
                      {label}
                    </Text>
                    <Text size="lg" fw={700}>
                      {value}
                    </Text>
                  </Stack>
                ))}
              </SimpleGrid>
            </Stack>
          )}

          {buildReport.warnings && buildReport.warnings.length > 0 && (
            <Stack gap="xs" mb="md">
              <Text size="sm" fw={600} c="yellow.7">
                Warnings:
              </Text>
              <List size="sm" c="yellow.7">
                {buildReport.warnings.map((warning, i) => (
                  <List.Item key={i}>{warning}</List.Item>
                ))}
              </List>
            </Stack>
          )}

          {buildReport.errors && buildReport.errors.length > 0 && (
            <Stack gap="xs">
              <Text size="sm" fw={600} c="red">
                Errors:
              </Text>
              <List size="sm" c="red">
                {buildReport.errors.map((error, i) => (
                  <List.Item key={i}>{error}</List.Item>
                ))}
              </List>
            </Stack>
          )}
        </Paper>
      )}

      {pastBuilds.length > 0 && (
        <Paper p="md" withBorder>
          <Title order={3} mb="md">
            Past Builds
          </Title>
          <Stack gap="xs">
            {pastBuilds.map((item) => (
              <Button
                key={item.buildId}
                variant={buildReport?.buildId === item.buildId ? 'light' : 'default'}
                onClick={() => void loadBuildReport(item.buildId)}
                fullWidth
                justify="flex-start"
              >
                <Group gap="xs" wrap="nowrap" w="100%">
                  <Text size="sm" fw={600} style={{ wordBreak: 'break-all' }}>
                    {item.buildId}
                  </Text>
                  {item.testBuild && (
                    <Badge color="orange" variant="light" size="xs">
                      Test
                    </Badge>
                  )}
                  {item.regenerate && (
                    <Badge color="blue" variant="light" size="xs">
                      Regenerate
                    </Badge>
                  )}
                  {item.buildNote && (
                    <Text size="xs" c="dimmed" style={{ minWidth: 0 }} lineClamp={1}>
                      {item.buildNote}
                    </Text>
                  )}
                </Group>
              </Button>
            ))}
          </Stack>
        </Paper>
      )}
    </>
  )
}
