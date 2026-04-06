import { ApiProperty } from '@nestjs/swagger';

// ─── Summary DTO ─────────────────────────────────────────────────────────────

export class SummaryResponseDto {
  @ApiProperty({ example: 15000.5 })
  totalIncome: number;

  @ApiProperty({ example: 8200.75 })
  totalExpense: number;

  @ApiProperty({ example: 6799.75 })
  netBalance: number;
}

// ─── Category Total DTO ───────────────────────────────────────────────────────

export class CategoryTotalDto {
  @ApiProperty({ example: 'Groceries' })
  category: string;

  @ApiProperty({ example: 1200.0 })
  total: number;

  @ApiProperty({ example: 'EXPENSE', enum: ['INCOME', 'EXPENSE'] })
  type: string;
}

export class CategoryTotalsResponseDto {
  @ApiProperty({ type: [CategoryTotalDto] })
  data: CategoryTotalDto[];
}

// ─── Monthly Trend DTO ────────────────────────────────────────────────────────

export class MonthlyTrendDto {
  @ApiProperty({ example: 2025 })
  year: number;

  @ApiProperty({ example: 4 })
  month: number;

  @ApiProperty({ example: 'INCOME', enum: ['INCOME', 'EXPENSE'] })
  type: string;

  @ApiProperty({ example: 4500.25 })
  total: number;
}

export class MonthlyTrendsResponseDto {
  @ApiProperty({ type: [MonthlyTrendDto] })
  data: MonthlyTrendDto[];
}
