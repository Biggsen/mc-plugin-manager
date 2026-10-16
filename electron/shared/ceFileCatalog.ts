/** Main `ConditionalEvents/config.yml`, separate from the event fragments. */
export const CE_CONFIG_FILE_ID = 'config'

/** ConditionalEvents files that can be written on their own, in emit order. */
export const CE_FILES = [
  { id: CE_CONFIG_FILE_ID, label: 'Config' },
  { id: 'server-core', label: 'Server core' },
  { id: 'overworld-regions', label: 'Overworld regions' },
  { id: 'overworld-villages', label: 'Overworld villages' },
  { id: 'overworld-hearts', label: 'Overworld hearts' },
  { id: 'overworld-nerves', label: 'Overworld nerves' },
  { id: 'overworld-structures', label: 'Overworld structures' },
  { id: 'nether-regions', label: 'Nether regions' },
  { id: 'nether-hearts', label: 'Nether hearts' },
  { id: 'enchantments', label: 'Enchantments' },
  { id: 'potions', label: 'Potions' },
] as const

export type CeFileId = (typeof CE_FILES)[number]['id']

export const CE_FILE_IDS: readonly CeFileId[] = CE_FILES.map((file) => file.id)
