import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { PrismaModule } from './database/prisma.module.js'
import { HealthModule } from './modules/health/health.module.js'
import { DashboardModule } from './modules/dashboard/dashboard.module.js'
import { CategoriesModule } from './modules/categories/categories.module.js'
import { DepartmentsModule } from './modules/departments/departments.module.js'

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    HealthModule,
    DashboardModule,
    CategoriesModule,
    DepartmentsModule,
  ],
})
export class AppModule {}
