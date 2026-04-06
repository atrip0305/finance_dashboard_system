import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  /**
   * Register a new user.
   * - Hashes password with bcrypt (10 rounds).
   * - Creates user via UsersService (conflict check included).
   * - Returns an access token immediately (no email verification in this phase).
   */
  async register(dto: RegisterDto) {
    const hashedPassword = await bcrypt.hash(dto.password, 10);

    const user = await this.usersService.create({
      email: dto.email,
      password: hashedPassword,
    });

    const token = this.signToken(user.id, user.email, user.role);
    return { access_token: token };
  }

  /**
   * Login an existing user.
   * - Fetches user by email; throws 401 if not found.
   * - Compares raw password against bcrypt hash; throws 401 on mismatch.
   * - Returns a signed JWT access token.
   */
  async login(dto: LoginDto) {
    const user = await this.usersService.findByEmail(dto.email);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const passwordMatch = await bcrypt.compare(dto.password, user.password);
    if (!passwordMatch) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const token = this.signToken(user.id, user.email, user.role);
    return { access_token: token };
  }

  // ── Private Helpers ─────────────────────────────────────────────────────────

  private signToken(userId: string, email: string, role: string): string {
    const payload = { sub: userId, email, role };
    return this.jwtService.sign(payload);
  }
}
