import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'
import path from 'node:path'
import { PrismaService } from '../../database/prisma.service.js'
import {
  generateIncidentCode,
  randomTrackingCode,
} from '../../common/utils/code-generator.js'
import { UPLOADS_ROOT } from '../../common/storage/evidence-storage.js'
import type { CreateCitizenReportDto } from './dto/create-citizen-report.dto.js'
import { IncidentPriorityService } from '../priority/incident-priority.service.js'
import { NotificationsService } from '../notifications/notifications.service.js'

interface UploadedEvidence {
  path: string
  originalname: string
  mimetype: string
  size: number
}

@Injectable()
export class CitizenReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly priorityEngine: IncidentPriorityService,
    private readonly notifications: NotificationsService,
  ) {}

  private async isAnonymousAllowed(): Promise<boolean> {
    const setting = await this.prisma.systemSetting.findUnique({
      where: { key: 'anonymous_reports_allowed' },
    })
    const value = setting?.value as { allowed?: boolean } | undefined
    return value?.allowed ?? true
  }

  private async generateTrackingCode(): Promise<string> {
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const code = randomTrackingCode()
      const exists = await this.prisma.incidentReport.findUnique({
        where: { trackingCode: code },
      })
      if (!exists) return code
    }
    throw new Error('No se pudo generar un código de seguimiento único')
  }

  async create(dto: CreateCitizenReportDto, files: UploadedEvidence[]) {
    const category = await this.prisma.category.findUnique({
      where: { id: dto.categoryId },
    })
    if (!category || !category.active) {
      throw new BadRequestException('La categoría no existe o está inactiva')
    }

    const isAnonymous = dto.isAnonymous ?? false
    if (isAnonymous && !(await this.isAnonymousAllowed())) {
      throw new BadRequestException(
        'La política municipal no permite reportes anónimos',
      )
    }

    const trackingCode = await this.generateTrackingCode()

    const outcome = await this.priorityEngine.assess({
      categoryName: category.name,
      title: dto.title,
      description: dto.description,
      problemType: dto.problemType,
      perceivedUrgency: dto.perceivedUrgency,
      latitude: dto.latitude,
      longitude: dto.longitude,
    })

    const result = await this.prisma.$transaction(async (tx) => {
      const report = await tx.incidentReport.create({
        data: {
          trackingCode,
          title: dto.title,
          description: dto.description,
          problemType: dto.problemType,
          categoryId: dto.categoryId,
          latitude: dto.latitude,
          longitude: dto.longitude,
          address: dto.address,
          perceivedUrgency: dto.perceivedUrgency ?? 1,
          isAnonymous,
          preliminaryScore: outcome.score,
          preliminaryPriority: outcome.suggestedPriority,
          reporterName: isAnonymous ? null : dto.reporterName,
          reporterEmail: isAnonymous ? null : dto.reporterEmail?.toLowerCase(),
          reporterPhone: isAnonymous ? null : dto.reporterPhone,
        },
      })

      const code = await generateIncidentCode(tx)
      const incident = await tx.incident.create({
        data: {
          code,
          title: dto.title,
          description: dto.description,
          categoryId: dto.categoryId,
          source: 'CIUDADANO',
          latitude: dto.latitude,
          longitude: dto.longitude,
          address: dto.address,
        },
      })

      await tx.incidentReport.update({
        where: { id: report.id },
        data: { incidentId: incident.id },
      })

      await this.priorityEngine.persist(tx, incident.id, outcome)

      if (files.length > 0) {
        await tx.incidentEvidence.createMany({
          data: files.map((file) => ({
            reportId: report.id,
            fileKey: path
              .relative(UPLOADS_ROOT, file.path)
              .split(path.sep)
              .join('/'),
            originalName: file.originalname,
            mimeType: file.mimetype,
            sizeBytes: file.size,
          })),
        })
      }

      await tx.incidentHistory.create({
        data: {
          incidentId: incident.id,
          action: 'CREAR_DESDE_REPORTE',
          changes: { trackingCode },
        },
      })

      return {
        trackingCode,
        incidentCode: incident.code,
        incidentId: incident.id,
        createdAt: report.createdAt,
        status: 'RECIBIDO',
        preliminaryPriority: outcome.suggestedPriority,
        emergencyWarning: outcome.emergencyWarning,
      }
    })

    await this.notifications.notifyRoles(['ADMIN', 'SUPERVISOR'], {
      type: 'NUEVO_REPORTE_CIUDADANO',
      title: 'Nuevo reporte ciudadano',
      message: `Se recibió el reporte ${result.trackingCode} (${result.incidentCode}) y requiere revisión.`,
      incidentId: result.incidentId,
    })
    if (outcome.suggestedPriority === 'P1') {
      await this.notifications.notifyRoles(['ADMIN', 'SUPERVISOR'], {
        type: 'INCIDENCIA_CRITICA',
        title: 'Reporte ciudadano crítico',
        message: `El reporte ${result.trackingCode} fue clasificado como P1 - CRÍTICA${
          outcome.specialRuleTriggered
            ? ` (${outcome.specialRuleTriggered})`
            : ''
        }. Requiere atención prioritaria.`,
        incidentId: result.incidentId,
      })
    }

    const { incidentId: _internalId, ...publicResult } = result
    return publicResult
  }

  private verifyContact(
    report: { reporterEmail: string | null; reporterPhone: string | null },
    email?: string,
    phone?: string,
  ): boolean {
    if (report.reporterEmail) {
      return email?.toLowerCase() === report.reporterEmail.toLowerCase()
    }
    if (report.reporterPhone) {
      const expected = report.reporterPhone.replace(/\D/g, '')
      const provided = (phone ?? '').replace(/\D/g, '')
      return (
        provided === expected ||
        (provided.length >= 4 && expected.endsWith(provided.slice(-4)))
      )
    }
    // Reporte anónimo: el código único es el mecanismo disponible.
    return true
  }

  async track(trackingCode: string, email?: string, phone?: string) {
    const report = await this.prisma.incidentReport.findUnique({
      where: { trackingCode: trackingCode.trim().toUpperCase() },
      include: {
        category: { select: { name: true } },
        incident: {
          include: {
            department: { select: { name: true } },
            publicUpdates: {
              where: { published: true },
              orderBy: { createdAt: 'asc' },
              select: { message: true, createdAt: true },
            },
            statusHistory: {
              orderBy: { changedAt: 'asc' },
              select: { toStatus: true, changedAt: true },
            },
          },
        },
      },
    })

    const notFound = new NotFoundException(
      'No se encontró un reporte con esos datos. Verifique el código y los datos de contacto.',
    )
    if (!report || !this.verifyContact(report, email, phone)) {
      throw notFound
    }

    const updates = report.incident?.publicUpdates ?? []
    const timeline = [
      ...(report.incident?.statusHistory ?? []).map((entry) => ({
        type: 'ESTADO' as const,
        status: entry.toStatus,
        message: null,
        createdAt: entry.changedAt,
      })),
      ...updates.map((entry) => ({
        type: 'ACTUALIZACION' as const,
        status: null,
        message: entry.message,
        createdAt: entry.createdAt,
      })),
    ].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())

    return {
      trackingCode: report.trackingCode,
      createdAt: report.createdAt,
      title: report.title,
      description: report.description,
      category: report.category.name,
      status: report.incident?.status ?? 'PENDIENTE',
      validatedPriority: report.incident?.validatedPriority ?? null,
      department: report.incident?.department?.name ?? null,
      updates,
      timeline,
      lastUpdatedAt: report.incident?.updatedAt ?? report.updatedAt,
    }
  }
}
