import { describe, it, expect } from 'vitest'
import { mcTebexSubdomainError } from './mcValidation'
import {
  mergeDiscordSrvSettings,
  discordSrvRequiredFieldsError,
} from './discordSrvValidation'
import { testEmitContext } from './testFixtures'

describe('emitter validation', () => {
  describe('mcTebexSubdomainError', () => {
    it('returns error when Tebex subdomain is missing', () => {
      expect(mcTebexSubdomainError({ mcTebexSubdomain: '  ' })).toContain('Tebex subdomain')
      expect(mcTebexSubdomainError({ mcTebexSubdomain: 'shop' })).toBeNull()
    })
  })

  describe('discordSrvRequiredFieldsError', () => {
    it('fails when required Discord fields are missing', () => {
      const ctx = testEmitContext({ inputs: { outDir: '/tmp/out', discordSrv: {} } })
      const merged = mergeDiscordSrvSettings({
        inputs: ctx.inputs,
        profile: ctx.profile,
        buildTarget: ctx.buildTarget,
      })
      const error = discordSrvRequiredFieldsError(merged)
      expect(error).toContain('DiscordSRV requires')
      expect(error).toContain('bot token')
      expect(error).toContain('global channel ID')
      expect(error).toContain('Discord invite URL')
    })
  })
})
