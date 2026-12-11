import { Module } from '@nestjs/common'
import { CitizenReportsController } from './citizen-reports.controller.js'
import { CitizenReportsService } from './citizen-reports.service.js'

@Module({
  controllers: [CitizenReportsController],
  providers: [CitizenReportsService],
})
export class CitizenReportsModule {}
