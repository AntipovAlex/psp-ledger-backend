import {
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../persistence/prisma.service';
import { AppLoggerService } from '../common/logging/app-logger.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { AuthUser } from './types/auth-user.type';

const BCRYPT_ROUNDS = 12;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly logger: AppLoggerService,
  ) {
    this.logger.setContext(AuthService.name);
  }

  async register(dto: RegisterDto): Promise<AuthUser> {
    const existing = await this.prisma.user.findUnique({
      where: {
        email_brandId: {
          email: dto.email,
          brandId: dto.brandId,
        },
      },
    });

    if (existing) {
      throw new ConflictException(
        'Email is already registered for this brand',
      );
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
        brandId: dto.brandId,
      },
    });

    this.logger.log(`User registered: ${user.id} (brandId=${user.brandId})`);

    return this.toAuthUser(user);
  }

  async login(dto: LoginDto): Promise<{ token: string; expiresAt: Date }> {
    const user = await this.prisma.user.findUnique({
      where: {
        email_brandId: {
          email: dto.email,
          brandId: dto.brandId,
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const passwordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const token = randomUUID();
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

    await this.prisma.session.create({
      data: {
        userId: user.id,
        token,
        expiresAt,
        brandId: dto.brandId,
      },
    });

    this.logger.log(`Session created for user: ${user.id} (brandId=${dto.brandId})`);

    return { token, expiresAt };
  }

  async validateSession(token: string, brandId: string): Promise<AuthUser> {
    const session = await this.prisma.session.findUnique({
      where: { token },
      include: { user: true },
    });

    if (!session) {
      throw new UnauthorizedException('Invalid or expired session');
    }

    if (session.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid or expired session');
    }

    if (session.brandId !== brandId) {
      throw new ForbiddenException(
        'Session does not belong to the requested brand',
      );
    }

    if (session.user.brandId !== brandId) {
      throw new ForbiddenException(
        'User does not belong to the requested brand',
      );
    }

    return this.toAuthUser(session.user);
  }

  private toAuthUser(user: {
    id: string;
    email: string;
    brandId: string;
    createdAt: Date;
  }): AuthUser {
    return {
      id: user.id,
      email: user.email,
      brandId: user.brandId,
      createdAt: user.createdAt,
    };
  }
}
