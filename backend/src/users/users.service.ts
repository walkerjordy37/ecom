import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateProfileDto } from './dto/update-profile.dto';

/** Profil renvoyé au frontend dashboard (MerchantProfile) */
export interface MerchantProfile {
  name: string;
  shopName: string;
  email: string;
  phone: string;
  city: string;
  country: string;
  avatarInitials: string;
  plan: string;
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getProfile(userId: string): Promise<MerchantProfile> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, phone: true },
    });
    if (!user) throw new NotFoundException('Utilisateur introuvable');

    const boutique = await this.prisma.boutique.findFirst({
      where: { ownerId: userId },
      select: {
        name: true,
        city: true,
        country: true,
        plan: true,
      },
      orderBy: { createdAt: 'asc' },
    });

    const name = user.name ?? '';
    const initials = name
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('')
      .slice(0, 2) || 'B';

    return {
      name,
      shopName: boutique?.name ?? '',
      email: user.email,
      phone: user.phone ?? '',
      city: boutique?.city ?? '',
      country: boutique?.country ?? '',
      avatarInitials: initials,
      plan: boutique?.plan ?? 'starter',
    };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const data: Record<string, string> = {};
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.phone !== undefined) data.phone = dto.phone;
    if (dto.email !== undefined) {
      const email = dto.email.toLowerCase().trim();
      const existing = await this.prisma.user.findUnique({ where: { email } });
      if (existing && existing.id !== userId) {
        throw new ConflictException('Un compte existe déjà avec cet email');
      }
      data.email = email;
    }
    await this.prisma.user.update({ where: { id: userId }, data });
    return this.getProfile(userId);
  }
}
