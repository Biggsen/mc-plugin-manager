import type { BuildReport } from '../../types'

export type GeneratedFlags = BuildReport['generated']

export function emptyGeneratedFlags(): GeneratedFlags {
  return {
    aa: false,
    bookgui: false,
    ce: false,
    tab: false,
    lm: false,
    lmcd: false,
    mc: false,
    cw: false,
    essentials: false,
    discordsrv: false,
    griefprevention: false,
    crazycrates: false,
    luckperms: false,
    placeholderapi: false,
    worldguardregions: false,
    worldguardregionsnether: false,
  }
}
