import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../database/prisma.service.js'

@Injectable()
export class DepartmentsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(active?: boolean) {
    return this.prisma.department.findMany({
      where: active === undefined ? {} : { active },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, active: true },
    })
  }
}
