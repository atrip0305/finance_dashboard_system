import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateRecordDto } from './dto/create-record.dto';
import { UpdateRecordDto } from './dto/update-record.dto';
import { FilterRecordsDto } from './dto/filter-records.dto';
import { Role } from '../common/enums/role.enum';
import { Prisma } from '@prisma/client';

@Injectable()
export class FinanceService {
  constructor(private readonly prisma: PrismaService) {}

  // ── Create ─────────────────────────────────────────────────────────────────
  /**
   * Creates a new financial record.
   * The userId is always taken from the authenticated request — never from the body.
   */
  async create(dto: CreateRecordDto, userId: string) {
    return this.prisma.financialRecord.create({
      data: {
        amount:   dto.amount,
        type:     dto.type,
        category: dto.category,
        date:     new Date(dto.date),
        notes:    dto.notes,
        userId,
      },
    });
  }

  // ── Find All (with filters + ownership) ────────────────────────────────────
  /**
   * Returns paginated financial records.
   * - ADMIN sees all records.
   * - ANALYST / VIEWER see only their own records.
   * - Soft-deleted records (deletedAt != null) are always excluded.
   */
  async findAll(filters: FilterRecordsDto, requestingUser: { id: string; role: string }) {
    const page  = Number(filters.page)  || 1;
    const limit = Number(filters.limit) || 10;
    const skip  = (page - 1) * limit;

    // Build the Prisma where clause
    const where: Prisma.FinancialRecordWhereInput = {
      // ── Soft-delete exclusion (CRITICAL) ──────────
      deletedAt: null,

      // ── Ownership (ADMIN bypasses this) ───────────
      ...(requestingUser.role !== Role.ADMIN && { userId: requestingUser.id }),

      // ── Optional filters ──────────────────────────
      ...(filters.type     && { type:     filters.type }),
      ...(filters.category && { category: { contains: filters.category, mode: 'insensitive' } }),

      // ── Date range using gte / lte ────────────────
      ...(filters.startDate || filters.endDate
        ? {
            date: {
              ...(filters.startDate && { gte: new Date(filters.startDate) }),
              ...(filters.endDate   && { lte: new Date(filters.endDate)   }),
            },
          }
        : {}),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.financialRecord.findMany({
        where,
        orderBy: { date: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.financialRecord.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  // ── Find One ────────────────────────────────────────────────────────────────
  /**
   * Returns a single record.
   * - ADMIN can retrieve any record.
   * - Other roles can only retrieve their own records.
   */
  async findOne(id: string, requestingUser: { id: string; role: string }) {
    const record = await this.prisma.financialRecord.findFirst({
      where: { id, deletedAt: null },
    });

    if (!record) {
      throw new NotFoundException(`Record ${id} not found`);
    }

    // Ownership check — ADMIN bypasses
    if (requestingUser.role !== Role.ADMIN && record.userId !== requestingUser.id) {
      throw new ForbiddenException('You do not have access to this record');
    }

    return record;
  }

  // ── Update ──────────────────────────────────────────────────────────────────
  /**
   * Updates a record (ADMIN only — enforced at controller level too).
   */
  async update(id: string, dto: UpdateRecordDto) {
    await this.assertExists(id);

    return this.prisma.financialRecord.update({
      where: { id },
      data: {
        ...(dto.amount   !== undefined && { amount:   dto.amount }),
        ...(dto.type     !== undefined && { type:     dto.type }),
        ...(dto.category !== undefined && { category: dto.category }),
        ...(dto.date     !== undefined && { date:     new Date(dto.date) }),
        ...(dto.notes    !== undefined && { notes:    dto.notes }),
      },
    });
  }

  // ── Soft Delete ─────────────────────────────────────────────────────────────
  /**
   * Soft-deletes a record by setting deletedAt — never removes the DB row.
   * ADMIN only — enforced at controller level too.
   */
  async remove(id: string) {
    await this.assertExists(id);

    await this.prisma.financialRecord.update({
      where: { id },
      data:  { deletedAt: new Date() },
    });

    return { message: `Record ${id} has been soft-deleted` };
  }

  // ── Private Helpers ─────────────────────────────────────────────────────────
  private async assertExists(id: string) {
    const record = await this.prisma.financialRecord.findFirst({
      where: { id, deletedAt: null },
    });
    if (!record) throw new NotFoundException(`Record ${id} not found`);
    return record;
  }
}
