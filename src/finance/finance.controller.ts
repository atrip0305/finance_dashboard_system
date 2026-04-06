import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { FinanceService } from './finance.service';
import { CreateRecordDto } from './dto/create-record.dto';
import { UpdateRecordDto } from './dto/update-record.dto';
import { FilterRecordsDto } from './dto/filter-records.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';

@ApiTags('Records')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('records')
export class FinanceController {
  constructor(private readonly financeService: FinanceService) {}

  // ── POST /records — ADMIN only ─────────────────────────────────────────────
  @Post()
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Create a new financial record (Admin only)' })
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  create(@Body() dto: CreateRecordDto, @Req() req: any) {
    return this.financeService.create(dto, req.user.id as string);
  }

  // ── GET /records — All authenticated users (ownership-filtered) ────────────
  @Get()
  @ApiOperation({
    summary:
      'List financial records. ADMIN sees all; ANALYST & VIEWER see own records only.',
  })
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  findAll(@Query() filters: FilterRecordsDto, @Req() req: any) {
    const { id, role } = req.user as { id: string; role: string };
    return this.financeService.findAll(filters, { id, role });
  }

  // ── GET /records/:id — All authenticated users (ownership-filtered) ─────────
  @Get(':id')
  @ApiOperation({
    summary:
      'Get a single record by ID. ADMIN can retrieve any; others only their own.',
  })
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  findOne(@Param('id') id: string, @Req() req: any) {
    const { id: userId, role } = req.user as { id: string; role: string };
    return this.financeService.findOne(id, { id: userId, role });
  }

  // ── PATCH /records/:id — ADMIN only ────────────────────────────────────────
  @Patch(':id')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Update a financial record (Admin only)' })
  update(@Param('id') id: string, @Body() dto: UpdateRecordDto) {
    return this.financeService.update(id, dto);
  }

  // ── DELETE /records/:id — ADMIN only (Soft Delete) ────────────────────────
  @Delete(':id')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Soft-delete a financial record — sets deletedAt (Admin only)' })
  remove(@Param('id') id: string) {
    return this.financeService.remove(id);
  }
}
