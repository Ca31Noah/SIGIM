import { BadRequestException } from '@nestjs/common'

/** Coherence checks for the settings that drive the priority engine. */
export function validateSettingValue(key: string, value: unknown): void {
  const record = (value ?? {}) as Record<string, unknown>
  if (key === 'priority_weights') {
    const fields = [
      'riskToPeople',
      'communityImpact',
      'severity',
      'locationExposure',
      'reportedUrgency',
    ]
    let sum = 0
    for (const field of fields) {
      const weight = Number(record[field])
      if (!Number.isFinite(weight) || weight < 0 || weight > 1) {
        throw new BadRequestException(
          `La ponderación '${field}' debe ser un número entre 0 y 1`,
        )
      }
      sum += weight
    }
    if (Math.abs(sum - 1) > 0.001) {
      throw new BadRequestException(
        'Las ponderaciones del motor deben sumar 1 (100%)',
      )
    }
  }
  if (key === 'priority_thresholds') {
    const p1 = Number(record.P1)
    const p2 = Number(record.P2)
    const p3 = Number(record.P3)
    if (
      ![p1, p2, p3].every(
        (threshold) =>
          Number.isFinite(threshold) && threshold >= 0 && threshold <= 100,
      ) ||
      !(p1 > p2 && p2 > p3)
    ) {
      throw new BadRequestException(
        'Los umbrales deben estar entre 0 y 100 y cumplir P1 > P2 > P3',
      )
    }
  }
  if (key === 'anonymous_reports_allowed') {
    if (typeof record.allowed !== 'boolean') {
      throw new BadRequestException("'allowed' debe ser verdadero o falso")
    }
  }
  if (key === 'priority_urban_center') {
    for (const field of ['latitude', 'longitude', 'radiusKm']) {
      if (!Number.isFinite(Number(record[field]))) {
        throw new BadRequestException(`'${field}' debe ser numérico`)
      }
    }
  }
}
