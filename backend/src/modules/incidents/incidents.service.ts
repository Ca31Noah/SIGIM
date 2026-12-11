import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { PrismaService } from '../../database/prisma.service.js'
import { UPLOADS_ROOT } from '../../common/storage/evidence-storage.js'
import { generateIncidentCode } from '../../common/utils/code-generator.js'
import type { AuthUser } from '../../common/types/auth-user.js'
import type { CreateIncidentDto } from './dto/create-incident.dto.js'
import type { UpdateIncidentDto } from './dto/update-incident.dto.js'
import type { IncidentQueryDto } from './dto/incident-query.dto.js'
import type { ChangeStatusDto } from './dto/change-status.dto.js'
import type { ValidatePriorityDto } from './dto/validate-priority.dto.js'
import type { AssignIncidentDto } from './dto/assign-incident.dto.js'

const userBrief = {
  select: { id: true, fullName: true, email: true },
} satisfies Prisma.UserDefaultArgs

function endOfDay(value: string): Date {
  return value.includes('T')
    ? new Date(value)
    : new Date(`${value}T23:59:59.999Z`)
}

@Injectable()
export class IncidentsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: IncidentQueryDto) {
    const and: Prisma.IncidentWhereInput[] = []
    if (query.search) {
      and.push({
        OR: [
          { title: { contains: query.search, mode: 'insensitive' } },
          { code: { contains: query.search, mode: 'insensitive' } },
          { description: { contains: query.search, mode: 'insensitive' } },
        ],
      })
    }
    if (query.priority) {
      and.push({
        OR: [
          { validatedPriority: query.priority },
          { validatedPriority: null, suggestedPriority: query.priority },
        ],
      })
    }

    const where: Prisma.IncidentWhereInput = {
      AND: and,
      ...(query.status ? { status: query.status } : {}),
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.departmentId ? { departmentId: query.departmentId } : {}),
      ...(query.from || query.to
        ? {
            createdAt: {
              ...(query.from ? { gte: new Date(query.from) } : {}),
              ...(query.to ? { lte: endOfDay(query.to) } : {}),
            },
          }
        : {}),
    }

    const page = query.page ?? 1
    const pageSize = query.pageSize ?? 10

    const [total, items] = await Promise.all([
      this.prisma.incident.count({ where }),
      this.prisma.incident.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          code: true,
          title: true,
          status: true,
          source: true,
          suggestedPriority: true,
          validatedPriority: true,
          priorityValidationStatus: true,
          address: true,
          latitude: true,
          longitude: true,
          createdAt: true,
          assignedAt: true,
          resolvedAt: true,
          category: { select: { id: true, name: true, color: true } },
          department: { select: { id: true, name: true } },
          assignee: { select: { id: true, fullName: true } },
        },
      }),
    ])

    return {
      data: items.map((item) => ({
        ...item,
        latitude: Number(item.latitude),
        longitude: Number(item.longitude),
      })),
      meta: {
        total,
        page,
        pageSize,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
      },
    }
  }

  async findOne(id: string) {
    const incident = await this.prisma.incident.findUnique({
      where: { id },
      include: {
        category: true,
        department: true,
        assignee: userBrief,
        validatedBy: userBrief,
        registeredBy: userBrief,
        originReport: {
          select: { id: true, trackingCode: true, createdAt: true },
        },
        priorityAssessments: { orderBy: { evaluatedAt: 'desc' } },
        assignments: {
          orderBy: { assignedAt: 'desc' },
          include: {
            department: { select: { id: true, name: true } },
            assignee: { select: { id: true, fullName: true } },
            assignedBy: { select: { id: true, fullName: true } },
          },
        },
        statusHistory: {
          orderBy: { changedAt: 'desc' },
          include: { changedBy: { select: { id: true, fullName: true } } },
        },
        history: {
          orderBy: { createdAt: 'desc' },
          take: 100,
          include: { actor: { select: { id: true, fullName: true } } },
        },
      },
    })
    if (!incident) throw new NotFoundException('Incidencia no encontrada')
    const evidence = await this.prisma.incidentEvidence.findMany({
      where: { OR: [{ incidentId: id }, { report: { incidentId: id } }] },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        originalName: true,
        mimeType: true,
        sizeBytes: true,
        createdAt: true,
      },
    })
    return {
      ...incident,
      evidence,
      latitude: Number(incident.latitude),
      longitude: Number(incident.longitude),
    }
  }

  async create(dto: CreateIncidentDto, actor: AuthUser) {
    const category = await this.prisma.category.findUnique({
      where: { id: dto.categoryId },
    })
    if (!category || !category.active) {
      throw new BadRequestException('La categoría no existe o está inactiva')
    }

    return this.prisma.$transaction(async (tx) => {
      const code = await generateIncidentCode(tx)
      const incident = await tx.incident.create({
        data: {
          code,
          title: dto.title,
          description: dto.description,
          categoryId: dto.categoryId,
          source: 'FUNCIONARIO',
          latitude: dto.latitude,
          longitude: dto.longitude,
          address: dto.address,
          registeredById: actor.id,
        },
      })
      await tx.incidentHistory.create({
        data: {
          incidentId: incident.id,
          actorId: actor.id,
          action: 'CREAR',
          changes: { code, title: dto.title },
        },
      })
      return incident
    })
  }

  async update(id: string, dto: UpdateIncidentDto, actor: AuthUser) {
    const current = await this.prisma.incident.findUnique({ where: { id } })
    if (!current) throw new NotFoundException('Incident not found')
    if (dto.categoryId) {
      const category = await this.prisma.category.findUnique({
        where: { id: dto.categoryId },
      })
      if (!category) throw new BadRequestException('La categoría no existe')
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.incident.update({ where: { id }, data: dto })
      await tx.incidentHistory.create({
        data: {
          incidentId: id,
          actorId: actor.id,
          action: 'ACTUALIZAR',
          changes: { ...dto },
        },
      })
      return updated
    })
  }

  async changeStatus(id: string, dto: ChangeStatusDto, actor: AuthUser) {
    const incident = await this.prisma.incident.findUnique({ where: { id } })
    if (!incident) throw new NotFoundException('Incidencia no encontrada')
    if (incident.status === dto.status) {
      throw new BadRequestException(
        'La incidencia ya se encuentra en ese estado',
      )
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.incident.update({
        where: { id },
        data: {
          status: dto.status,
          resolvedAt: dto.status === 'ATENDIDA' ? new Date() : null,
        },
      })
      await tx.incidentStatusHistory.create({
        data: {
          incidentId: id,
          fromStatus: incident.status,
          toStatus: dto.status,
          observation: dto.observation,
          changedById: actor.id,
        },
      })
      await tx.incidentHistory.create({
        data: {
          incidentId: id,
          actorId: actor.id,
          action: 'CAMBIO_ESTADO',
          changes: {
            from: incident.status,
            to: dto.status,
            observation: dto.observation,
          },
        },
      })
      return updated
    })
  }

  async validatePriority(
    id: string,
    dto: ValidatePriorityDto,
    actor: AuthUser,
  ) {
    const incident = await this.prisma.incident.findUnique({ where: { id } })
    if (!incident) throw new NotFoundException('Incidencia no encontrada')
    if (!incident.suggestedPriority) {
      throw new BadRequestException(
        'La incidencia no tiene una prioridad sugerida por el sistema',
      )
    }

    const isModify = dto.decision === 'MODIFICAR'
    if (isModify && (!dto.priority || !dto.notes?.trim())) {
      throw new BadRequestException(
        'Para modificar la prioridad debe indicar la nueva prioridad y una justificación',
      )
    }
    const validatedPriority = isModify
      ? dto.priority!
      : incident.suggestedPriority

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.incident.update({
        where: { id },
        data: {
          validatedPriority,
          priorityValidationStatus: isModify ? 'MODIFICADA' : 'APROBADA',
          priorityValidationNotes: dto.notes ?? null,
          validatedById: actor.id,
          validatedAt: new Date(),
        },
      })
      await tx.incidentHistory.create({
        data: {
          incidentId: id,
          actorId: actor.id,
          action: isModify ? 'PRIORIDAD_MODIFICADA' : 'PRIORIDAD_APROBADA',
          changes: {
            suggested: incident.suggestedPriority,
            previousValidated: incident.validatedPriority,
            newValidated: validatedPriority,
            notes: dto.notes ?? null,
          },
        },
      })
      return updated
    })
  }

  async assign(id: string, dto: AssignIncidentDto, actor: AuthUser) {
    const incident = await this.prisma.incident.findUnique({
      where: { id },
    })
    if (!incident) throw new NotFoundException('Incidencia no encontrada')

    const department = await this.prisma.department.findUnique({
      where: { id: dto.departmentId },
    })
    if (!department || !department.active) {
      throw new BadRequestException('La dependencia no existe o está inactiva')
    }

    let assigneeName: string | null = null
    if (dto.assigneeId) {
      const assignee = await this.prisma.user.findUnique({
        where: { id: dto.assigneeId },
      })
      if (!assignee || !assignee.active) {
        throw new BadRequestException(
          'El funcionario no existe o está inactivo',
        )
      }
      assigneeName = assignee.fullName
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.incidentAssignment.updateMany({
        where: { incidentId: id, active: true },
        data: { active: false },
      })
      const assignment = await tx.incidentAssignment.create({
        data: {
          incidentId: id,
          departmentId: dto.departmentId,
          assigneeId: dto.assigneeId,
          assignedById: actor.id,
          observations: dto.observations?.trim() || null,
        },
      })
      await tx.incident.update({
        where: { id },
        data: {
          departmentId: dto.departmentId,
          assigneeId: dto.assigneeId ?? null,
          assignedAt: new Date(),
        },
      })
      await tx.incidentHistory.create({
        data: {
          incidentId: id,
          actorId: actor.id,
          action: 'ASIGNACION',
          changes: {
            department: department.name,
            assignee: assigneeName,
            observations: dto.observations?.trim() || null,
          },
        },
      })
      return assignment
    })
  }

  async getEvidenceFile(incidentId: string, evidenceId: string) {
    const evidence = await this.prisma.incidentEvidence.findFirst({
      where: {
        id: evidenceId,
        OR: [{ incidentId }, { report: { incidentId } }],
      },
    })
    if (!evidence) throw new NotFoundException('Evidencia no encontrada')

    const absolutePath = path.resolve(UPLOADS_ROOT, evidence.fileKey)
    if (
      !absolutePath.startsWith(UPLOADS_ROOT + path.sep) ||
      !existsSync(absolutePath)
    ) {
      throw new NotFoundException('El archivo de la evidencia no está disponible')
    }
    return {
      path: absolutePath,
      mimeType: evidence.mimeType,
      originalName: evidence.originalName,
    }
  }
}
