import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../database/prisma.service.js'

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(active?: boolean) {
    return this.prisma.category.findMany({
      where: active === undefined ? {} : { active },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, color: true, icon: true, active: true },
    })
  }
}
