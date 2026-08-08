import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { BoutiqueStatus, Prisma, Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { createHash } from 'node:crypto';
import type { StringValue } from 'ms';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthUserView {
  id: string;
  email: string;
  name: string | null;
  role: Role;
  boutiqueId: string | null;
  boutiqueSlug: string | null;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: AuthUserView;
}

/** Compte créé à l'inscription (le vendeur possède une boutique PENDING) */
export interface SellerAccount {
  user: AuthUserView;
  boutique: {
    id: string;
    name: string;
    slug: string;
    status: BoutiqueStatus;
  } | null;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  /**
   * Inscription :
   *  - VENDEUR (défaut) : crée le compte + une boutique en PENDING (cycle de
   *    vie : en attente de validation admin)
   *  - CLIENT : simple acheteur (compte nécessaire pour la messagerie)
   */
  async register(dto: RegisterDto): Promise<SellerAccount> {
    const email = dto.email.toLowerCase().trim();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException('Un compte existe déjà avec cet email');
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);
    const role = dto.role === 'CLIENT' ? Role.CLIENT : Role.VENDEUR;

    const { user, boutique } = await this.prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          email,
          password: hashedPassword,
          name: dto.name,
          phone: dto.phone,
          role,
        },
      });

      // Un vendeur démarre avec sa boutique en PENDING
      if (role !== Role.VENDEUR || !dto.shopName) {
        return { user: createdUser, boutique: null };
      }

      const slugBase = this.slugify(dto.shopName);
      const createdBoutique = await tx.boutique.create({
        data: {
          name: dto.shopName,
          slug: await this.uniqueSlug(tx, slugBase),
          email,
          ownerId: createdUser.id,
          status: BoutiqueStatus.PENDING,
        },
      });
      return { user: createdUser, boutique: createdBoutique };
    });

    return {
      user: this.toUserView(user, boutique?.id ?? null, boutique?.slug ?? null),
      boutique: boutique
        ? {
            id: boutique.id,
            name: boutique.name,
            slug: boutique.slug,
            status: boutique.status,
          }
        : null,
    };
  }

  /** Connexion : vérifie les identifiants, génère le couple de tokens */
  async login(dto: LoginDto): Promise<AuthResponse> {
    const email = dto.email.toLowerCase().trim();
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new UnauthorizedException('Email ou mot de passe incorrect');
    }
    const valid = await bcrypt.compare(dto.password, user.password);
    if (!valid) {
      throw new UnauthorizedException('Email ou mot de passe incorrect');
    }
    return this.buildAuthResponse(user);
  }

  /**
   * Refresh : valide le refresh token (rotation), révoque l'ancien,
   * émet un nouveau couple de tokens.
   */
  async refresh(rawRefreshToken: string): Promise<AuthResponse> {
    let payload: { sub: string };
    try {
      payload = await this.jwtService.verifyAsync<{ sub: string }>(
        rawRefreshToken,
        {
          secret: this.config.get<string>('JWT_REFRESH_SECRET') ?? 'dev-refresh-secret',
        },
      );
    } catch {
      throw new UnauthorizedException('Session expirée, reconnectez-vous');
    }

    const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user || !user.refreshTokenHash) {
      throw new UnauthorizedException('Session invalide');
    }
    if (user.refreshTokenHash !== this.hashToken(rawRefreshToken)) {
      // Réutilisation d'un ancien refresh token → session compromise
      throw new UnauthorizedException('Session invalide');
    }

    return this.buildAuthResponse(user);
  }

  /** Déconnexion : révoque le refresh token courant */
  async logout(userId: string): Promise<{ success: boolean }> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshTokenHash: null },
    });
    return { success: true };
  }

  // ===== Helpers =====

  private async buildAuthResponse(user: {
    id: string;
    email: string;
    name: string | null;
    role: Role;
  }): Promise<AuthResponse> {
    const tokens = await this.signTokens(user.id, user.email, user.role);
    // Rotation : stocke le hash du nouveau refresh token
    await this.prisma.user.update({
      where: { id: user.id },
      data: { refreshTokenHash: this.hashToken(tokens.refreshToken) },
    });

    const boutique = await this.prisma.boutique.findFirst({
      where: { ownerId: user.id },
      select: { id: true, slug: true },
      orderBy: { createdAt: 'asc' },
    });

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: this.toUserView(user, boutique?.id ?? null, boutique?.slug ?? null),
    };
  }

  private async signTokens(
    userId: string,
    email: string,
    role: Role,
  ): Promise<AuthTokens> {
    const accessSecret = this.config.get<string>('JWT_ACCESS_SECRET') ?? 'dev-access-secret';
    const refreshSecret = this.config.get<string>('JWT_REFRESH_SECRET') ?? 'dev-refresh-secret';
    const accessExpiresIn = (this.config.get<string>('JWT_ACCESS_EXPIRES_IN') ?? '15m') as StringValue;
    const refreshExpiresIn = (this.config.get<string>('JWT_REFRESH_EXPIRES_IN') ?? '7d') as StringValue;

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync({ email, role }, {
        secret: accessSecret,
        expiresIn: accessExpiresIn,
        subject: userId,
      }),
      this.jwtService.signAsync({}, {
        secret: refreshSecret,
        expiresIn: refreshExpiresIn,
        subject: userId,
      }),
    ]);
    return { accessToken, refreshToken };
  }

  private hashToken(token: string): string {
    return this.sha256(token);
  }

  private sha256(value: string): string {
    return createHash('sha256').update(value).digest('hex');
  }

  private toUserView(
    user: { id: string; email: string; name: string | null; role: Role },
    boutiqueId: string | null,
    boutiqueSlug: string | null,
  ): AuthUserView {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      boutiqueId,
      boutiqueSlug,
    };
  }

  private slugify(value: string): string {
    return value
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'boutique';
  }

  private async uniqueSlug(
    tx: Prisma.TransactionClient,
    base: string,
  ): Promise<string> {
    let slug = base;
    let n = 1;
    while (true) {
      const existing = await tx.boutique.findFirst({ where: { slug } });
      if (!existing) return slug;
      n += 1;
      slug = `${base}-${n}`;
    }
  }
}
