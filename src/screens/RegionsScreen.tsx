import {
  Accordion,
  Badge,
  Button,
  Stack,
  Text,
  Group,
  List,
  Paper,
  Tabs,
} from '@mantine/core'
import {
  IconMapPin,
  IconBuildingCommunity,
  IconHeart,
  IconBolt,
  IconGhost,
  IconSettings,
  IconLeaf,
  IconList,
  IconBuilding,
  IconDroplet,
  IconDownload,
} from '@tabler/icons-react'
import type { ServerProfile, RegionRecord, RegionCoords } from '../types'
import { formatRegionLabel } from '@shared/stringFormatters'
import {
  buildRegionExportDocument,
  downloadJsonDocument,
  suggestedRegionExportFilename,
} from '../utils/regionExport'

type RegionGroupKey =
  | 'regions'
  | 'villages'
  | 'hearts'
  | 'nerves'
  | 'souls'
  | 'structures'
  | 'water'
  | 'nether_regions'
  | 'nether_hearts'
  | 'end_regions'
  | 'end_hearts'
  | 'system'

const REGION_GROUPS: { key: RegionGroupKey; label: string; icon: React.ReactNode }[] = [
  { key: 'regions', label: 'Regions', icon: <IconMapPin size={18} /> },
  { key: 'villages', label: 'Villages', icon: <IconBuildingCommunity size={18} /> },
  { key: 'hearts', label: 'Hearts', icon: <IconHeart size={18} /> },
  { key: 'nerves', label: 'Nerves', icon: <IconBolt size={18} /> },
  { key: 'souls', label: 'Souls', icon: <IconGhost size={18} /> },
  { key: 'structures', label: 'Structures', icon: <IconBuilding size={18} /> },
  { key: 'water', label: 'Water', icon: <IconDroplet size={18} /> },
  { key: 'nether_regions', label: 'Nether Regions', icon: <IconMapPin size={18} /> },
  { key: 'nether_hearts', label: 'Nether Hearts', icon: <IconHeart size={18} /> },
  { key: 'end_regions', label: 'End Regions', icon: <IconMapPin size={18} /> },
  { key: 'end_hearts', label: 'End Hearts', icon: <IconHeart size={18} /> },
  { key: 'system', label: 'System', icon: <IconSettings size={18} /> },
]

function getRegionGroup(region: RegionRecord): RegionGroupKey | null {
  if (region.kind === 'system') return 'system'
  if (region.kind === 'structure') return 'structures'
  if (region.kind === 'water') return 'water'
  if (region.kind === 'soul') return 'souls'
  if (region.world === 'nether') {
    return region.kind === 'heart' ? 'nether_hearts' : 'nether_regions'
  }
  if (region.world === 'end') {
    return region.kind === 'heart' ? 'end_hearts' : 'end_regions'
  }
  if (region.world === 'overworld') {
    if (region.kind === 'village') return 'villages'
    if (region.kind === 'heart') return 'hearts'
    if (region.kind === 'nerve') return 'nerves'
    if (region.kind === 'region') return 'regions'
  }
  return null
}

function kindIcon(kind: RegionRecord['kind']) {
  switch (kind) {
    case 'system':
      return <IconSettings size={16} />
    case 'village':
      return <IconBuildingCommunity size={16} />
    case 'heart':
      return <IconHeart size={16} />
    case 'nerve':
      return <IconBolt size={16} />
    case 'soul':
      return <IconGhost size={16} />
    case 'structure':
      return <IconBuilding size={16} />
    case 'water':
      return <IconDroplet size={16} />
    default:
      return <IconMapPin size={16} />
  }
}

function kindColor(kind: RegionRecord['kind']): string {
  switch (kind) {
    case 'system':
      return 'gray'
    case 'village':
      return 'teal'
    case 'heart':
      return 'red'
    case 'nerve':
      return 'violet'
    case 'soul':
      return 'grape'
    case 'structure':
      return 'orange'
    case 'water':
      return 'cyan'
    default:
      return 'blue'
  }
}

function formatRegionCoords(coords: RegionCoords): string {
  const parts = [`x: ${coords.x}`, `z: ${coords.z}`]
  if (coords.y !== undefined) parts.splice(1, 0, `y: ${coords.y}`)
  return parts.join(', ')
}

function RegionPanel({
  region,
  levelledMobsDifficulty,
}: {
  region: RegionRecord
  levelledMobsDifficulty?: string
}) {
  return (
    <Stack gap="md">
      <div>
        <Text size="xs" tt="uppercase" fw={600} c="dimmed" mb={4}>
          Discovery
        </Text>
        <Group gap="xl">
          <Text size="sm">
            Method: <strong>{region.discover.method}</strong>
          </Text>
          {region.kind === 'structure' && region.structureType && (
            <Text size="sm">
              Structure type: <strong>{region.structureType}</strong>
            </Text>
          )}
          <Text size="sm">
            RecipeId (legacy): <strong>{region.discover.recipeId}</strong>
          </Text>
          {region.discover.commandIdOverride && (
            <Text size="sm">
              Command ID override: <strong>{region.discover.commandIdOverride}</strong>
            </Text>
          )}
          {region.coords && (
            <Text size="sm">
              Coords: <strong>{formatRegionCoords(region.coords)}</strong>
            </Text>
          )}
        </Group>
      </div>

      {region.description && (
        <div>
          <Text size="xs" tt="uppercase" fw={600} c="dimmed" mb={4}>
            Description
          </Text>
          <Text size="sm" className="pre-wrap">{region.description}</Text>
        </div>
      )}

      {region.category && (
        <div>
          <Text size="xs" tt="uppercase" fw={600} c="dimmed" mb={4}>
            Category
          </Text>
          <Text size="sm">{region.category}</Text>
        </div>
      )}

      {levelledMobsDifficulty && (
        <div>
          <Text size="xs" tt="uppercase" fw={600} c="dimmed" mb={4}>
            LevelledMobs Difficulty
          </Text>
          <Text size="sm">{levelledMobsDifficulty}</Text>
        </div>
      )}

      {(region.activationItem ||
        region.activationStructure ||
        region.locationClue ||
        region.activationClue) && (
        <div>
          <Text size="xs" tt="uppercase" fw={600} c="dimmed" mb={4}>
            Activation
          </Text>
          <Stack gap={4}>
            {region.activationItem && (
              <Text size="sm">
                Item:{' '}
                <Text component="code" size="sm">
                  {region.activationItem.id}
                </Text>
                {region.activationItem.name !== region.activationItem.id && ` — ${region.activationItem.name}`}
              </Text>
            )}
            {region.activationStructure && (
              <Text size="sm">
                Structure: <strong>{region.activationStructure}</strong>
              </Text>
            )}
            {region.locationClue && (
              <Text size="sm" className="pre-wrap">
                Location clue: {region.locationClue}
              </Text>
            )}
            {region.activationClue && (
              <Text size="sm" className="pre-wrap">
                Activation clue: {region.activationClue}
              </Text>
            )}
          </Stack>
        </div>
      )}

      {region.items && region.items.length > 0 && (
        <div>
          <Text size="xs" tt="uppercase" fw={600} c="dimmed" mb={4}>
            Items
          </Text>
          <List size="sm" spacing="xs">
            {region.items.map((item, i) => (
              <List.Item key={i}>
                <Text component="code" size="sm">
                  {item.id}
                </Text>
                {item.name !== item.id && ` — ${item.name}`}
              </List.Item>
            ))}
          </List>
        </div>
      )}

      {region.theme && region.theme.length > 0 && (
        <div>
          <Text size="xs" tt="uppercase" fw={600} c="dimmed" mb={4}>
            Theme
          </Text>
          <Group gap="md">
            {region.theme.map((t, i) => (
              <Badge key={i} size="sm" variant="outline">
                {t.a} + {t.b}
              </Badge>
            ))}
          </Group>
        </div>
      )}

      {region.biomes && region.biomes.length > 0 && (
        <div>
          <Text size="xs" tt="uppercase" fw={600} c="dimmed" mb={4}>
            Biomes
          </Text>
          <Group gap="sm">
            {region.biomes.map((b, i) => (
              <Group key={i} gap={4}>
                <IconLeaf size={14} />
                <Text size="sm">
                  {b.biome}: {b.percentage}%
                </Text>
              </Group>
            ))}
          </Group>
        </div>
      )}
    </Stack>
  )
}

interface RegionsScreenProps {
  server: ServerProfile
}

export function RegionsScreen({ server }: RegionsScreenProps) {
  const regions = server.regions
  const regionBands = server.regionsMeta?.levelledMobs?.regionBands

  if (regions.length === 0) {
    return (
      <Paper p="xl" withBorder>
        <Text c="dimmed">No regions imported yet. Import regions-meta to populate this list.</Text>
      </Paper>
    )
  }

  const grouped = regions.reduce<Record<RegionGroupKey, RegionRecord[]>>(
    (acc, region) => {
      const group = getRegionGroup(region)
      if (group) {
        if (!acc[group]) acc[group] = []
        acc[group].push(region)
      }
      return acc
    },
    {} as Record<RegionGroupKey, RegionRecord[]>
  )

  function getSortLabel(region: RegionRecord): string {
    return formatRegionLabel(region).toLowerCase()
  }

  for (const key of Object.keys(grouped) as RegionGroupKey[]) {
    grouped[key]?.sort((a, b) => getSortLabel(a).localeCompare(getSortLabel(b)))
  }

  const activeGroups = REGION_GROUPS.filter((g) => grouped[g.key]?.length)

  function renderRegionList(regionList: RegionRecord[]) {
    return (
      <Accordion variant="separated" radius="md" multiple defaultValue={[]}>
        {regionList.map((region) => {
          const value = `${region.world}:${region.id}`
          const label = formatRegionLabel(region)

          return (
            <Accordion.Item key={value} value={value}>
              <Accordion.Control
                icon={kindIcon(region.kind)}
                aria-label={`${label} (${region.kind}, ${region.world})`}
              >
                <Group gap="sm">
                  <Text fw={500}>{label}</Text>
                  <Badge size="sm" variant="light" color={kindColor(region.kind)}>
                    {region.kind}
                  </Badge>
                  <Badge size="sm" variant="outline" color="dark">
                    {region.world}
                  </Badge>
                </Group>
              </Accordion.Control>
              <Accordion.Panel>
                <RegionPanel
                  region={region}
                  levelledMobsDifficulty={regionBands?.[region.id]}
                />
              </Accordion.Panel>
            </Accordion.Item>
          )
        })}
      </Accordion>
    )
  }

  function handleExportRegions() {
    const doc = buildRegionExportDocument(server)
    downloadJsonDocument(suggestedRegionExportFilename(server), doc)
  }

  return (
    <Stack gap="md">
      <Group justify="flex-end">
        <Button
          variant="light"
          leftSection={<IconDownload size={18} />}
          onClick={handleExportRegions}
        >
          Export regions (JSON)
        </Button>
      </Group>
    <Tabs defaultValue="all">
      <Tabs.List>
        <Tabs.Tab value="all" leftSection={<IconList size={16} />}>
          <Group gap="xs">
            All
            <Badge size="sm" variant="light" color="gray">
              {regions.length}
            </Badge>
          </Group>
        </Tabs.Tab>
        {activeGroups.map((group) => (
          <Tabs.Tab key={group.key} value={group.key} leftSection={group.icon}>
            <Group gap="xs">
              {group.label}
              <Badge size="sm" variant="light" color="gray">
                {grouped[group.key].length}
              </Badge>
            </Group>
          </Tabs.Tab>
        ))}
      </Tabs.List>

      <Tabs.Panel value="all" pt="md">
        <Stack gap="xl">
          {activeGroups.map((group) => (
            <Stack key={group.key} gap="sm">
              <Group gap="sm">
                {group.icon}
                <Text fw={600} size="lg">{group.label}</Text>
                <Badge size="sm" variant="light" color="gray">
                  {grouped[group.key].length}
                </Badge>
              </Group>
              {renderRegionList(grouped[group.key])}
            </Stack>
          ))}
        </Stack>
      </Tabs.Panel>

      {activeGroups.map((group) => (
        <Tabs.Panel key={group.key} value={group.key} pt="md">
          {renderRegionList(grouped[group.key])}
        </Tabs.Panel>
      ))}
    </Tabs>
    </Stack>
  )
}
