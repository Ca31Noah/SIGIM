import { Controller, Get } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import { RolesService } from './roles.service.js'
import { RequirePermissions } from '../../common/decorators/access.decorators.js'

@ApiTags('roles')
@ApiBearerAuth()
@Controller('roles')
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Get()
  @RequirePermissions('users:manage')
  @ApiOperation({ summary: 'Listar roles con sus permisos y usuarios' })
  async findAll() {
    const roles = await this.rolesService.findAll()
    return {
      data: roles.map((role) => ({
        id: role.id,
        name: role.name,
        description: role.description,
        usersCount: role._count.users,
        permissions: role.permissions.map((rp) => rp.permission.code),
      })),
    }
  }
}
