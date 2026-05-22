import { describe, it, expect } from 'vitest'
import { join } from 'path'
import { tmpdir } from 'os'
import { mcTebexSubdomainError } from './mcValidation'
import {
  mergeDiscordSrvSettings,
  discordSrvRequiredFieldsError,
} from './discordSrvValidation'
import { worldGuardSourceValidationError } from './worldGuardValidation'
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

  describe('worldGuardSourceValidationError', () => {
    it('fails when overworld source path is empty', () => {
      expect(worldGuardSourceValidationError('', 'overworld')).toContain(
        'overworld regions.yml requires a source file'
      )
    })

    it('fails when overworld source file does not exist', () => {
      expect(worldGuardSourceValidationError('C:\\no-such-regions-overworld.yml', 'overworld')).toContain(
        'overworld regions source not found'
      )
    })

    it('fails when nether source path is empty', () => {
      expect(worldGuardSourceValidationError('   ', 'nether')).toContain(
        'nether regions.yml requires a source file'
      )
    })

    it('fails when nether source file does not exist', () => {
      expect(
        worldGuardSourceValidationError(join(tmpdir(), 'missing-nether-regions.yml'), 'nether')
      ).toContain('nether regions source not found')
    })
  })
})
