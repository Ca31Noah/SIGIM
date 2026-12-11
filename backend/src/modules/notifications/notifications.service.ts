import { Injectable } from '@nestjs/common'
import type { NotificationType } from '@prisma/client'
import { PrismaService } from '../../database/prisma.service.js'

interface NotificationPayload {
  type: NotificationType
  title: string
  message: string
  incidentId?: string
}

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Creates one in-app notification per active user of the given roles. */
  async notifyRoles(roleNames: string[], payload: NotificationPayload) {
    const users = await this.prisma.user.findMany({
      where: { role: { name: { in: roleNames } }, active: true },
      select: { id: true },
    })
    if (users.length === 0) return
    await this.prisma.notification.createMany({
      data: users.map((user) => ({
        userId: user.id,
        incidentId: payload.incidentId,
        type: payload.type,
        title: payload.title,
        message: payload.message,
      })),
    })
  }
}
