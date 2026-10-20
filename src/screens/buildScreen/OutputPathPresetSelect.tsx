import { useMemo } from 'react'
import { Select, Stack, Text } from '@mantine/core'
import { getOutputPathPresetLabel, type OutputPathPreset } from './buildScreenConstants'

interface OutputPathPresetSelectProps {
  presets: OutputPathPreset[]
  value: string
  onChange: (path: string) => void
  label?: string
  placeholder?: string
  flex?: number
  showLabel?: boolean
  disabled?: boolean
}

export function OutputPathPresetSelect({
  presets,
  value,
  onChange,
  label = 'Saved paths',
  placeholder = 'Select a saved output path...',
  flex,
  showLabel = true,
  disabled = false,
}: OutputPathPresetSelectProps) {
  const options = useMemo(
    () =>
      presets.map((preset) => ({
        value: preset.path,
        label: getOutputPathPresetLabel(preset),
      })),
    [presets]
  )

  return (
    <Select
      label={showLabel ? label : undefined}
      disabled={disabled}
      placeholder={placeholder}
      value={presets.some((preset) => preset.path === value) ? value : null}
      data={options}
      flex={flex}
      onChange={(next) => {
        if (!next) return
        onChange(next)
      }}
      searchable
      filter={({ options: selectOptions, search }) => {
        const query = search.trim().toLowerCase()
        if (!query) return selectOptions
        return selectOptions.filter((option) => {
          if (!('value' in option)) return false
          const preset = presets.find((item) => item.path === option.value)
          const haystack = [option.label, preset?.path, preset?.name]
            .filter(Boolean)
            .join(' ')
            .toLowerCase()
          return haystack.includes(query)
        })
      }}
      renderOption={({ option }) => {
        const preset = presets.find((item) => item.path === option.value)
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
  )
}
