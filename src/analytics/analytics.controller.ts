import {
  Controller,
  Get,
  Req,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiOkResponse,
  ApiTags,
  ApiForbiddenResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Request } from 'express';

import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';

import { AnalyticsService, AuthUser } from './analytics.service';
import {
  SummaryResponseDto,
  CategoryTotalDto,
  CategoryTotalsResponseDto,
  MonthlyTrendDto,
  MonthlyTrendsResponseDto,
} from './dto/analytics-response.dto';

/** Convenience type — the validated JWT user shape placed on `request.user` */
type RequestWithUser = Request & { user: AuthUser };

@ApiTags('Analytics')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN, Role.ANALYST)
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  // ─── GET /analytics/summary ───────────────────────────────────────────────

  @Get('summary')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Financial summary',
    description:
      'Returns the total income, total expense, and net balance. ' +
      'Admins and Analysts see global totals. Viewers receive 403.',
  })
  @ApiOkResponse({ type: SummaryResponseDto })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT.' })
  @ApiForbiddenResponse({ description: 'Role VIEWER is not permitted.' })
  async getSummary(@Req() req: RequestWithUser): Promise<SummaryResponseDto> {
    return this.analyticsService.getSummary(req.user);
  }

  // ─── GET /analytics/category ──────────────────────────────────────────────

  @Get('category')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Category totals',
    description:
      'Returns the sum of amounts grouped by category and record type (INCOME / EXPENSE). ' +
      'Sorted in descending order by total.',
  })
  @ApiOkResponse({ type: CategoryTotalsResponseDto })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT.' })
  @ApiForbiddenResponse({ description: 'Role VIEWER is not permitted.' })
  async getCategoryTotals(
    @Req() req: RequestWithUser,
  ): Promise<{ data: CategoryTotalDto[] }> {
    const data = await this.analyticsService.getCategoryTotals(req.user);
    return { data };
  }

  // ─── GET /analytics/trends ────────────────────────────────────────────────

  @Get('trends')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Monthly trends (current year)',
    description:
      'Returns income / expense totals broken down by month for the current calendar year.',
  })
  @ApiOkResponse({ type: MonthlyTrendsResponseDto })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT.' })
  @ApiForbiddenResponse({ description: 'Role VIEWER is not permitted.' })
  async getMonthlyTrends(
    @Req() req: RequestWithUser,
  ): Promise<{ data: MonthlyTrendDto[] }> {
    const data = await this.analyticsService.getMonthlyTrends(req.user);
    return { data };
  }
}
