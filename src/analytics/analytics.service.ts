import { Injectable } from '@nestjs/common';
import { RecordType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  SummaryResponseDto,
  CategoryTotalDto,
  MonthlyTrendDto,
} from './dto/analytics-response.dto';

/** Shape of the authenticated user injected by JwtAuthGuard → JwtStrategy.validate() */
export interface AuthUser {
  id: string;
  email: string;
  role: string;
}

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  // ──────────────────────────────────────────────────────────────────────────
  // Private helpers
  // ──────────────────────────────────────────────────────────────────────────

  /**
   * Builds the Prisma `where` clause shared across all analytics queries.
   * - Always excludes soft-deleted records (`deletedAt = null`).
   * - ADMIN / ANALYST → global scope (all users' records).
   * - Anyone else (edge-case; guard blocks VIEWER before reaching service) →
   *   scoped to their own records as a safety net.
   */
  private buildWhere(user: AuthUser): Record<string, unknown> {
    const isGlobal = user.role === 'ADMIN' || user.role === 'ANALYST';
    return {
      deletedAt: null,
      ...(isGlobal ? {} : { userId: user.id }),
    };
  }

  /** Round a number to exactly 2 decimal places. Treats null/undefined as 0. */
  private r2(value: number | null | undefined): number {
    return Math.round((value ?? 0) * 100) / 100;
  }

  // ──────────────────────────────────────────────────────────────────────────
  // getSummary
  // ──────────────────────────────────────────────────────────────────────────

  /**
   * Returns { totalIncome, totalExpense, netBalance } — all 2 d.p.
   * Both aggregations run in parallel via Promise.all for efficiency.
   */
  async getSummary(user: AuthUser): Promise<SummaryResponseDto> {
    const where = this.buildWhere(user);

    const [incomeAgg, expenseAgg] = await Promise.all([
      this.prisma.financialRecord.aggregate({
        where: { ...where, type: RecordType.INCOME },
        _sum: { amount: true },
      }),
      this.prisma.financialRecord.aggregate({
        where: { ...where, type: RecordType.EXPENSE },
        _sum: { amount: true },
      }),
    ]);

    const totalIncome = this.r2(incomeAgg._sum.amount);
    const totalExpense = this.r2(expenseAgg._sum.amount);
    const netBalance = this.r2(totalIncome - totalExpense);

    return { totalIncome, totalExpense, netBalance };
  }

  // ──────────────────────────────────────────────────────────────────────────
  // getCategoryTotals
  // ──────────────────────────────────────────────────────────────────────────

  /**
   * Returns the sum of amounts grouped by (category, type).
   * Sorted descending by total so the heaviest categories appear first.
   */
  async getCategoryTotals(user: AuthUser): Promise<CategoryTotalDto[]> {
    const where = this.buildWhere(user);

    const groups = await this.prisma.financialRecord.groupBy({
      by: ['category', 'type'],
      where,
      _sum: { amount: true },
      orderBy: { _sum: { amount: 'desc' } },
    });

    return groups.map((g) => ({
      category: g.category,
      type: g.type as string,
      total: this.r2(g._sum.amount),
    }));
  }

  // ──────────────────────────────────────────────────────────────────────────
  // getMonthlyTrends
  // ──────────────────────────────────────────────────────────────────────────

  /**
   * Returns per-month income/expense totals for the current calendar year.
   *
   * Implementation uses Prisma's $queryRaw with two separate query paths so
   * that every parameter is safely interpolated (no string concatenation):
   *  - Global path  : ADMIN / ANALYST  — no userId filter
   *  - Scoped path  : everyone else    — filtered to caller's userId
   *
   * PostgreSQL's EXTRACT gives us year/month integers cleanly server-side,
   * avoiding any post-aggregation grouping in application memory.
   */
  async getMonthlyTrends(user: AuthUser): Promise<MonthlyTrendDto[]> {
    const currentYear = new Date().getFullYear();
    const startOfYear = new Date(`${currentYear}-01-01T00:00:00.000Z`);
    const endOfYear = new Date(`${currentYear + 1}-01-01T00:00:00.000Z`);

    const isGlobal = user.role === 'ADMIN' || user.role === 'ANALYST';

    type RawRow = { year: number; month: number; type: string; total: string };

    let rows: RawRow[];

    if (isGlobal) {
      // ── Global: all non-deleted records in the current year ──────────────
      rows = await this.prisma.$queryRaw<RawRow[]>`
        SELECT
          EXTRACT(YEAR  FROM date)::int AS year,
          EXTRACT(MONTH FROM date)::int AS month,
          type::text                   AS type,
          SUM(amount)::text            AS total
        FROM financial_records
        WHERE
          "deletedAt" IS NULL
          AND date >= ${startOfYear}
          AND date <  ${endOfYear}
        GROUP BY year, month, type
        ORDER BY year ASC, month ASC, type ASC
      `;
    } else {
      // ── Scoped: only the caller's own records ────────────────────────────
      rows = await this.prisma.$queryRaw<RawRow[]>`
        SELECT
          EXTRACT(YEAR  FROM date)::int AS year,
          EXTRACT(MONTH FROM date)::int AS month,
          type::text                   AS type,
          SUM(amount)::text            AS total
        FROM financial_records
        WHERE
          "deletedAt" IS NULL
          AND "userId" = ${user.id}
          AND date >= ${startOfYear}
          AND date <  ${endOfYear}
        GROUP BY year, month, type
        ORDER BY year ASC, month ASC, type ASC
      `;
    }

    return rows.map((r) => ({
      year: Number(r.year),
      month: Number(r.month),
      type: r.type,
      total: this.r2(parseFloat(r.total)),
    }));
  }
}
