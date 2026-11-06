import { useEffect, useRef, useState } from 'react'
import { Stack, Text, Textarea } from '@mantine/core'
import { isRetiredCeRewardCall } from '@shared/retiredCeRewardCalls'
import type { AAMilestoneReward } from '../types'

function visibleCommandLines(execute: string[] | undefined): string[] {
  const lines: string[] = []
  for (const line of execute ?? []) {
    const trimmed = line.trim()
    if (!trimmed || isRetiredCeRewardCall(trimmed)) continue
    lines.push(trimmed)
  }
  return lines
}

function parseOtherCommandLines(text: string): string[] {
  return text
    .split('\n')
    .map((l) => l.trim())
    .filter((line) => line.length > 0 && !isRetiredCeRewardCall(line))
}

/** Stable key for comparing saved command vs last emit (avoids reference-equality hydration bugs). */
export function commandSnapshot(command: AAMilestoneReward['command'] | undefined): string {
  return JSON.stringify({
    execute: command?.execute ?? [],
    display: command?.display ?? '',
  })
}

function buildCommandPayload(lines: string[]): AAMilestoneReward['command'] | undefined {
  if (lines.length === 0) return undefined
  return { execute: lines }
}

interface MilestoneRewardCommandsEditorProps {
  command: AAMilestoneReward['command']
  onChange: (command: AAMilestoneReward['command'] | undefined) => void
}

export function MilestoneRewardCommandsEditor({ command, onChange }: MilestoneRewardCommandsEditorProps) {
  const [otherCommandsText, setOtherCommandsText] = useState('')
  const lastEmittedSnapshotRef = useRef<string>('')

  useEffect(() => {
    const incomingSnap = commandSnapshot(command)
    if (incomingSnap === lastEmittedSnapshotRef.current) return

    const lines = visibleCommandLines(command?.execute)
    setOtherCommandsText(lines.join('\n'))

    const droppedRetired = (command?.execute ?? []).some((line) => isRetiredCeRewardCall(line.trim()))
    if (!droppedRetired) {
      lastEmittedSnapshotRef.current = incomingSnap
      return
    }

    const next = buildCommandPayload(lines)
    lastEmittedSnapshotRef.current = commandSnapshot(next)
    onChange(next)
  }, [command, onChange])

  function emit(text: string) {
    const next = buildCommandPayload(parseOtherCommandLines(text))
    lastEmittedSnapshotRef.current = commandSnapshot(next)
    onChange(next)
  }

  return (
    <Stack gap="xs">
      <Text size="sm" fw={500}>
        Commands
      </Text>
      <Textarea
        label="Commands (one per line; use PLAYER)"
        description="LuckPerms or other commands. Use the Claimblocks field for claimblocks."
        minRows={3}
        autosize
        size="xs"
        value={otherCommandsText}
        onChange={(e) => {
          const text = e.currentTarget.value
          setOtherCommandsText(text)
          emit(text)
        }}
      />
    </Stack>
  )
}
