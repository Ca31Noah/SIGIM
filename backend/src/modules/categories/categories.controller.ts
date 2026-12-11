import { Controller, Get, Query } from '@nestjs/common'
import { ApiOperation, ApiTags } from '@nestjs/swagger'
import { CategoriesService } from './categories.service.js'

@ApiTags('categories')
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  @ApiOperation({ summary: 'Listar categorías (opcionalmente solo activas)' })
  async findAll(@Query('active') active?: string) {
    const filter =
      active === undefined ? undefined : active === 'true' || active === '1'
    return { data: await this.categoriesService.findAll(filter) }
  }
}
