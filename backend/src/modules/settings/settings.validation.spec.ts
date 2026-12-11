import { describe, expect, it } from 'vitest'
import { validateSettingValue } from './settings.validation'

const validWeights = {
  riskToPeople: 0.35,
  communityImpact: 0.25,
  severity: 0.2,
  locationExposure: 0.1,
  reportedUrgency: 0.1,
}

describe('validateSettingValue', () => {
  it('accepts priority weights that sum 100%', () => {
    expect(() =>
      validateSettingValue('priority_weights', validWeights),
    ).not.toThrow()
  })

  it('rejects priority weights that do not sum 100%', () => {
    expect(() =>
      validateSettingValue('priority_weights', {
        ...validWeights,
        riskToPeople: 0.5,
      }),
    ).toThrow(/sumar/)
  })

  it('rejects an out-of-range weight', () => {
    expect(() =>
      validateSettingValue('priority_weights', {
        ...validWeights,
        severity: 1.5,
      }),
    ).toThrow()
  })

  it('accepts ordered thresholds', () => {
    expect(() =>
      validateSettingValue('priority_thresholds', { P1: 75, P2: 50, P3: 25 }),
    ).not.toThrow()
  })

  it('rejects unordered or out-of-range thresholds', () => {
    expect(() =>
      validateSettingValue('priority_thresholds', { P1: 40, P2: 60, P3: 25 }),
    ).toThrow(/P1 > P2 > P3/)
    expect(() =>
      validateSettingValue('priority_thresholds', { P1: 120, P2: 50, P3: 25 }),
    ).toThrow()
  })

  it('requires a boolean for anonymous reports', () => {
    expect(() =>
      validateSettingValue('anonymous_reports_allowed', { allowed: true }),
    ).not.toThrow()
    expect(() =>
      validateSettingValue('anonymous_reports_allowed', { allowed: 'yes' }),
    ).toThrow()
  })

  it('validates the urban center coordinates', () => {
    expect(() =>
      validateSettingValue('priority_urban_center', {
        latitude: -0.46,
        longitude: -76.98,
        radiusKm: 3,
      }),
    ).not.toThrow()
    expect(() =>
      validateSettingValue('priority_urban_center', {
        latitude: 'x',
        longitude: -76.98,
        radiusKm: 3,
      }),
    ).toThrow()
  })

  it('ignores keys without specific rules', () => {
    expect(() =>
      validateSettingValue('institution', { name: 'GADMFO' }),
    ).not.toThrow()
  })
})
