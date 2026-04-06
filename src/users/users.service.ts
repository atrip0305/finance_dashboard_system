import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Role, User } from '@prisma/client';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  /** Find a single user by email — used by AuthService during login */
  async findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }

  /** Find a single user by ID — throws 404 if not found */
  async findById(id: string): Promise<User> {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException(`User ${id} not found`);
    return user;
  }

  /** Create a new user — password must already be hashed before calling this */
  async create(data: {
    email: string;
    password: string;
    role?: Role;
  }): Promise<User> {
    const existing = await this.prisma.user.findUnique({
      where: { email: data.email },
    });
    if (existing) throw new ConflictException('Email already in use');

    return this.prisma.user.create({ data });
  }

  /** List all users — Admin only endpoint */
  async findAll(): Promise<Omit<User, 'password'>[]> {
    const users = await this.prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
    });
    // Strip passwords before returning
    return users.map(({ password: _pw, ...rest }) => rest);
  }

  /** Update isActive or role on a user */
  async update(
    id: string,
    data: { isActive?: boolean; role?: Role },
  ): Promise<Omit<User, 'password'>> {
    await this.findById(id); // ensure exists — throws 404 if not
    const { password: _pw, ...rest } = await this.prisma.user.update({
      where: { id },
      data,
    });
    return rest;
  }
}
