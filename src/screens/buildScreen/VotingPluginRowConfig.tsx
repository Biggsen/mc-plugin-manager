import { useState } from 'react'
import { Button, Checkbox, Group, Stack, Text, TextInput } from '@mantine/core'
import type { VotingPluginVoteSite } from '../../types'
import { normalizeVoteSiteIdInput } from '../../utils/votingPluginVoteSite'

export interface VotingPluginConfigState {
  voteSites: VotingPluginVoteSite[]
  includeTestSite: boolean
}

interface VotingPluginRowConfigProps {
  voteSites: VotingPluginVoteSite[]
  includeTestSite: boolean
  onPersistVotingPlugin: (config: VotingPluginConfigState) => Promise<void>
}

function parseSiteDraft(siteIdRaw: string, serviceSiteRaw: string, voteUrlRaw: string) {
  return {
    siteId: normalizeVoteSiteIdInput(siteIdRaw),
    serviceSite: serviceSiteRaw.trim(),
    voteUrl: voteUrlRaw.trim(),
  }
}

export function VotingPluginRowConfig({
  voteSites,
  includeTestSite,
  onPersistVotingPlugin,
}: VotingPluginRowConfigProps) {
  const [draftSiteId, setDraftSiteId] = useState('')
  const [draftServiceSite, setDraftServiceSite] = useState('')
  const [draftVoteUrl, setDraftVoteUrl] = useState('')
  const [editingIndex, setEditingIndex] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isEditing = editingIndex !== null

  function clearDraft() {
    setDraftSiteId('')
    setDraftServiceSite('')
    setDraftVoteUrl('')
    setEditingIndex(null)
    setError(null)
  }

  async function persist(next: VotingPluginConfigState) {
    setSaving(true)
    setError(null)
    try {
      await onPersistVotingPlugin(next)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setSaving(false)
    }
  }

  function validateDraft(): VotingPluginVoteSite | null {
    const { siteId, serviceSite, voteUrl } = parseSiteDraft(draftSiteId, draftServiceSite, draftVoteUrl)
    if (!siteId || !serviceSite || !voteUrl) {
      setError('Site ID, Service site, and Vote URL are required')
      return null
    }
    const duplicate = voteSites.some(
      (s, i) => i !== editingIndex && normalizeVoteSiteIdInput(s.siteId) === siteId
    )
    if (duplicate) {
      setError('Site ID must be unique')
      return null
    }
    return { siteId, serviceSite, voteUrl }
  }

  function startEdit(index: number) {
    const site = voteSites[index]
    if (!site) return
    setEditingIndex(index)
    setDraftSiteId(site.siteId)
    setDraftServiceSite(site.serviceSite)
    setDraftVoteUrl(site.voteUrl)
    setError(null)
  }

  async function saveSite() {
    const site = validateDraft()
    if (!site) return

    if (editingIndex !== null) {
      await persist({
        voteSites: voteSites.map((row, i) => (i === editingIndex ? site : row)),
        includeTestSite,
      })
      clearDraft()
      return
    }

    await persist({
      voteSites: [...voteSites, site],
      includeTestSite,
    })
    setDraftSiteId('')
    setDraftServiceSite('')
    setDraftVoteUrl('')
    setError(null)
  }

  async function removeSite(index: number) {
    if (editingIndex === index) {
      clearDraft()
    } else if (editingIndex !== null && editingIndex > index) {
      setEditingIndex(editingIndex - 1)
    }
    await persist({
      voteSites: voteSites.filter((_, i) => i !== index),
      includeTestSite,
    })
  }

  async function toggleIncludeTestSite(checked: boolean) {
    await persist({ voteSites, includeTestSite: checked })
  }

  const hasEmitSites = voteSites.length > 0 || includeTestSite

  return (
    <Stack gap="sm">
      <Text size="xs" c="dimmed">
        Site ID is the VoteSites.yml key (no spaces or dots). Service site must match the incoming
        vote service name. Enabled, vote delay, and display item use bundled defaults.
      </Text>
      {!hasEmitSites && (
        <Text size="sm" c="dimmed">
          No vote sites yet.
        </Text>
      )}
      {includeTestSite && (
        <Group gap="xs" wrap="nowrap">
          <Text size="sm" c="dimmed" style={{ fontStyle: 'italic' }}>
            test
          </Text>
          <Text size="xs" c="dimmed">
            (test / VoteURL — included for testing)
          </Text>
        </Group>
      )}
      {voteSites.map((site, index) => (
        <Group key={`${site.siteId}-${index}`} align="flex-start" wrap="nowrap">
          <Stack gap={2} flex={1} miw={0}>
            <Text size="sm" fw={500}>
              {site.siteId}
            </Text>
            <Text size="sm">{site.serviceSite}</Text>
            <Text size="xs" c="dimmed" style={{ wordBreak: 'break-all' }}>
              {site.voteUrl}
            </Text>
          </Stack>
          <Group gap={4} wrap="nowrap" style={{ flexShrink: 0 }}>
            <Button
              variant="subtle"
              size="compact-xs"
              onClick={() => startEdit(index)}
              disabled={saving || (isEditing && editingIndex !== index)}
            >
              Edit
            </Button>
            <Button
              variant="subtle"
              color="red"
              size="compact-xs"
              onClick={() => void removeSite(index)}
              disabled={saving}
            >
              Remove
            </Button>
          </Group>
        </Group>
      ))}
      <Group align="flex-end" gap="sm" wrap="nowrap">
        <TextInput
          label="Site ID"
          placeholder="minecraft_mp"
          value={draftSiteId}
          onChange={(e) => setDraftSiteId(e.currentTarget.value)}
          size="sm"
          flex={1}
          miw={100}
        />
        <TextInput
          label="Service site"
          placeholder="minecraft-mp.com"
          value={draftServiceSite}
          onChange={(e) => setDraftServiceSite(e.currentTarget.value)}
          size="sm"
          flex={1}
          miw={120}
        />
        <TextInput
          label="Vote URL"
          placeholder="https://minecraft-mp.com/server/348141/vote/"
          value={draftVoteUrl}
          onChange={(e) => setDraftVoteUrl(e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void saveSite()
          }}
          size="sm"
          flex={2}
          miw={160}
        />
        <Button
          size="sm"
          variant="light"
          onClick={() => void saveSite()}
          loading={saving}
          style={{ flexShrink: 0 }}
        >
          {isEditing ? 'Save' : 'Add site'}
        </Button>
        {isEditing && (
          <Button
            size="sm"
            variant="default"
            onClick={clearDraft}
            disabled={saving}
            style={{ flexShrink: 0 }}
          >
            Cancel
          </Button>
        )}
      </Group>
      <Checkbox
        label="Include test site"
        description="Adds ServiceSite test / VoteURL VoteURL for votifier testing"
        checked={includeTestSite}
        onChange={(e) => void toggleIncludeTestSite(e.currentTarget.checked)}
        disabled={saving}
        size="sm"
      />
      {error && (
        <Text size="xs" c="red">
          {error}
        </Text>
      )}
    </Stack>
  )
}
