import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BoutiqueStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBoutiqueDto } from './dto/create-boutique.dto';
import { UpdateBoutiqueDto } from './dto/update-boutique.dto';

/** Projection publique d'une boutique (vitrine) */
const publicSelect = {
  id: true,
  name: true,
  slug: true,
  tagline: true,
  description: true,
  status: true,
  plan: true,
  email: true,
  phone: true,
  city: true,
  country: true,
  whatsappNumber: true,
  coverImage: true,
  logoImage: true,
  deliveryShortLabel: true,
  deliveryNote: true,
  warrantyNote: true,
  paymentNote: true,
  socialLinks: true,
  deliveryPacks: true,
  promotions: true,
  notifications: true,
} as const;

@Injectable()
export class BoutiquesService {
  constructor(private readonly prisma: PrismaService) {}

  /** Création d'une boutique (toujours PENDING, vérifiée par un admin ensuite) */
  async create(ownerId: string, dto: CreateBoutiqueDto) {
    const slugBase = this.slugify(dto.name);
    const boutique = await this.prisma.boutique.create({
      data: {
        ...dto,
        // Les champs JSON Prisma attendent des objets plats (pas des instances de classe)
        socialLinks: dto.socialLinks ? { ...dto.socialLinks } : undefined,
        deliveryPacks: dto.deliveryPacks ? dto.deliveryPacks.map((p) => ({ ...p })) : undefined,
        promotions: dto.promotions ? dto.promotions.map((p) => ({ ...p })) : undefined,
        notifications: dto.notifications ? dto.notifications.map((n) => ({ ...n })) : undefined,
        ownerId,
        slug: await this.uniqueSlug(slugBase),
        status: BoutiqueStatus.PENDING,
      },
      select: publicSelect,
    });
    return boutique;
  }

  /** Boutiques de l'utilisateur connecté */
  async findMy(ownerId: string) {
    return this.prisma.boutique.findMany({
      where: { ownerId },
      select: publicSelect,
      orderBy: { createdAt: 'desc' },
    });
  }

  /** Détail boutique pour son propriétaire (y compris les paramètres) */
  async findOneForOwner(id: string) {
    const boutique = await this.prisma.boutique.findUnique({
      where: { id },
      select: publicSelect,
    });
    if (!boutique) throw new NotFoundException('Boutique introuvable');
    return boutique;
  }

  /** Mise à jour par le propriétaire (guard d'appartenance appliqué au contrôleur) */
  async update(id: string, dto: UpdateBoutiqueDto) {
    const data: Record<string, unknown> = {
      ...dto,
      // Objets plats pour les champs JSON Prisma
      ...(dto.socialLinks ? { socialLinks: { ...dto.socialLinks } } : {}),
      ...(dto.deliveryPacks ? { deliveryPacks: dto.deliveryPacks.map((p) => ({ ...p })) } : {}),
      ...(dto.promotions ? { promotions: dto.promotions.map((p) => ({ ...p })) } : {}),
      ...(dto.notifications ? { notifications: dto.notifications.map((n) => ({ ...n })) } : {}),
    };
    // Si le nom change, le slug est régénéré
    if (dto.name) {
      const current = await this.prisma.boutique.findUnique({ where: { id } });
      if (!current) throw new NotFoundException('Boutique introuvable');
      data.slug = await this.uniqueSlug(this.slugify(dto.name));
    }
    return this.prisma.boutique.update({
      where: { id },
      data,
      select: publicSelect,
    });
  }

  /** Transition du cycle de vie (réservé ADMIN) */
  async updateStatus(id: string, status: BoutiqueStatus) {
    const current = await this.prisma.boutique.findUnique({ where: { id } });
    if (!current) throw new NotFoundException('Boutique introuvable');
    this.assertValidTransition(current.status, status);
    return this.prisma.boutique.update({
      where: { id },
      data: { status },
      select: publicSelect,
    });
  }

  /**
   * Profil public complet d'une boutique (vitrine) : identité + config
   * + catégories + produits actifs. Accessible sans authentification.
   */
  async findPublicBySlug(slug: string) {
    const boutique = await this.prisma.boutique.findFirst({
      where: { slug, status: BoutiqueStatus.ACTIVE },
      select: {
        ...publicSelect,
        categories: {
          select: { id: true, name: true, slug: true },
          orderBy: { name: 'asc' },
        },
        products: {
          where: { isActive: true },
          select: {
            id: true,
            name: true,
            slug: true,
            description: true,
            price: true,
            oldPrice: true,
            currency: true,
            stock: true,
            isFeatured: true,
            images: true,
            category: { select: { name: true, slug: true } },
            reviews: { select: { rating: true } },
            variants: {
              select: { id: true, name: true, value: true, priceDelta: true, stock: true },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    if (!boutique) throw new NotFoundException('Boutique introuvable ou inactif');
    return boutique;
  }

  // ===== Helpers =====

  private assertValidTransition(from: BoutiqueStatus, to: BoutiqueStatus) {
    if (from === to) return;
    const allowed: Record<BoutiqueStatus, BoutiqueStatus[]> = {
      PENDING: ['ACTIVE', 'CLOSED'],
      ACTIVE: ['SUSPENDED', 'CLOSED'],
      SUSPENDED: ['ACTIVE', 'CLOSED'],
      CLOSED: [],
    };
    if (!allowed[from].includes(to)) {
      throw new BadRequestException(
        `Transition de statut invalide : ${from} → ${to}`,
      );
    }
  }

  private slugify(value: string): string {
    return (
      value
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 60) || 'boutique'
    );
  }

  private async uniqueSlug(base: string): Promise<string> {
    let slug = base;
    let n = 1;
    while (true) {
      const existing = await this.prisma.boutique.findUnique({ where: { slug } });
      if (!existing) return slug;
      n += 1;
      slug = `${base}-${n}`;
    }
  }
}
