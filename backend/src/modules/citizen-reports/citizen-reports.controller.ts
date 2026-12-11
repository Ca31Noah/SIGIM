import { unlink } from 'node:fs/promises'
import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common'
import { FilesInterceptor } from '@nestjs/platform-express'
import { Throttle } from '@nestjs/throttler'
import { ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger'
import { CitizenReportsService } from './citizen-reports.service.js'
import {
  CreateCitizenReportDto,
  TrackReportQueryDto,
} from './dto/create-citizen-report.dto.js'
import { Public } from '../../common/decorators/access.decorators.js'
import { evidenceMulterOptions } from '../../common/storage/evidence-storage.js'

@ApiTags('citizen-reports')
@Controller('citizen-reports')
export class CitizenReportsController {
  constructor(private readonly citizenReportsService: CitizenReportsService) {}

  @Post()
  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @UseInterceptors(FilesInterceptor('photos', 5, evidenceMulterOptions))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Registrar un reporte ciudadano anónimo u opcional con fotografías',
  })
  async create(
    @Body() dto: CreateCitizenReportDto,
    @UploadedFiles() files?: Express.Multer.File[],
  ) {
    const uploaded = files ?? []
    try {
      return { data: await this.citizenReportsService.create(dto, uploaded) }
    } catch (error) {
      await Promise.all(
        uploaded.map((file) => unlink(file.path).catch(() => undefined)),
      )
      throw error
    }
  }

  @Get('track/:trackingCode')
  @Public()
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiOperation({
    summary: 'Consultar el estado público de un reporte por su código',
  })
  async track(
    @Param('trackingCode') trackingCode: string,
    @Query() query: TrackReportQueryDto,
  ) {
    return {
      data: await this.citizenReportsService.track(
        trackingCode,
        query.email,
        query.phone,
      ),
    }
  }
}
