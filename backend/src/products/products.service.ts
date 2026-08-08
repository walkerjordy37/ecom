import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { QueryProductsDto } from './dto/query-products.dto';
import { UpdateProductDto } from './dto/update-product.dto';

/** Projection produit pour le dashboard vendeur */
const adminProductSelect = {
  id: true,
  name: true,
  slug: true,
  description: true,
  price: true,
  oldPrice: true,
  currency: true,
  stock: true,
  sku: true,
  isFeatured: true,
  isActive: true,
  images: true,
  categoryId: true,
  category: { select: { id: true, name: true, slug: true } },
  variants: { select: { id: true, name: true, value: true, priceDelta: true, stock: true } },
  createdAt: true,
  updatedAt: true,
  _count: { select: { orderItems: true } },
} as const;

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  // ===== Admin (scopé boutique) =====

  async create(boutiqueId: string, dto: CreateProductDto) {
    const { variants, ...data } = dto;
    const slug = await this.uniqueSlug(boutiqueId, this.slugify(dto.name));

    return this.prisma.product.create({
      data: {
        ...data,
        boutiqueId,
        slug,
        price: new Prisma.Decimal(dto.price),
        oldPrice: dto.oldPrice !== undefined ? new Prisma.Decimal(dto.oldPrice) : undefined,
        variants: variants?.length
          ? {
              create: variants.map((v) => ({
                name: v.name,
                value: v.value,
                priceDelta: v.priceDelta !== undefined ? new Prisma.Decimal(v.priceDelta) : undefined,
                stock: v.stock ?? 0,
              })),
            }
          : undefined,
      },
      select: adminProductSelect,
    });
  }

  async findAllForAdmin(boutiqueId: string) {
    return this.prisma.product.findMany({
      where: { boutiqueId },
      select: adminProductSelect,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOneForAdmin(boutiqueId: string, id: string) {
    const product = await this.prisma.product.findFirst({
      where: { id, boutiqueId },
      select: adminProductSelect,
    });
    if (!product) throw new NotFoundException('Produit introuvable');
    return product;
  }

  async update(boutiqueId: string, id: string, dto: UpdateProductDto) {
    await this.findOneForAdmin(boutiqueId, id);
    const { variants, ...data } = dto;

    const updateData: Prisma.ProductUpdateInput = {
      ...data,
      price: data.price !== undefined ? new Prisma.Decimal(data.price) : undefined,
      oldPrice:
        data.oldPrice !== undefined ? new Prisma.Decimal(data.oldPrice) : undefined,
    };
    if (data.name) updateData.slug = await this.uniqueSlug(boutiqueId, this.slugify(data.name));

    if (variants) {
      // Réécriture des variantes (simple : deleteMany + create)
      await this.prisma.variant.deleteMany({ where: { productId: id } });
      if (variants.length > 0) {
        await this.prisma.variant.createMany({
          data: variants.map((v) => ({
            productId: id,
            name: v.name,
            value: v.value,
            priceDelta: v.priceDelta !== undefined ? new Prisma.Decimal(v.priceDelta) : undefined,
            stock: v.stock ?? 0,
          })),
        });
      }
    }

    return this.prisma.product.update({
      where: { id },
      data: updateData,
      select: adminProductSelect,
    });
  }

  async remove(boutiqueId: string, id: string) {
    await this.findOneForAdmin(boutiqueId, id);
    await this.prisma.product.delete({ where: { id } });
    return { success: true };
  }

  // ===== Public (vitrine) =====

  /** Résout la boutique par slug public puis délègue au catalogue */
  async findPublicBySlug(slug: string, query: QueryProductsDto) {
    const boutique = await this.prisma.boutique.findFirst({
      where: { slug, status: 'ACTIVE' },
      select: { id: true },
    });
    if (!boutique) throw new NotFoundException('Boutique introuvable');
    return this.findPublic(boutique.id, query);
  }

  /**
   * Catalogue public : produits actifs d'une boutique, filtres catégorie /
   * recherche / prix, tri (nouveauté, prix asc/desc, popularité), pagination.
   */
  async findPublic(boutiqueId: string, query: QueryProductsDto) {
    const where: Prisma.ProductWhereInput = {
      boutiqueId,
      isActive: true,
      ...(query.category ? { category: { slug: query.category } } : {}),
      ...(query.search
        ? { name: { contains: query.search, mode: 'insensitive' as const } }
        : {}),
      ...(query.minPrice !== undefined
        ? { price: { gte: new Prisma.Decimal(query.minPrice) } }
        : {}),
      ...(query.maxPrice !== undefined
        ? { price: { lte: new Prisma.Decimal(query.maxPrice) } }
        : {}),
    };

    const orderBy: Prisma.ProductOrderByWithRelationInput[] =
      query.sort === 'price_asc'
        ? [{ price: 'asc' }]
        : query.sort === 'price_desc'
          ? [{ price: 'desc' }]
          : query.sort === 'popular'
            ? [{ isFeatured: 'desc' }, { createdAt: 'desc' }]
            : [{ createdAt: 'desc' }];

    const page = query.page ?? 1;
    const limit = query.limit ?? 12;

    const [total, products] = await this.prisma.$transaction([
      this.prisma.product.count({ where }),
      this.prisma.product.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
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
          variants: {
            select: { id: true, name: true, value: true, priceDelta: true, stock: true },
          },
          reviews: { select: { rating: true } },
          _count: { select: { orderItems: true } },
        },
      }),
    ]);

    const items = products.map((p) => ({
      ...p,
      rating:
        p.reviews.length > 0
          ? p.reviews.reduce((sum, r) => sum + r.rating, 0) / p.reviews.length
          : null,
      salesCount: p._count.orderItems,
    }));

    return {
      items,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  /** Détail produit public (variantes + avis) */
  async findOnePublic(boutiqueSlug: string, productId: string) {
    const product = await this.prisma.product.findFirst({
      where: {
        id: productId,
        isActive: true,
        boutique: { slug: boutiqueSlug, status: 'ACTIVE' },
      },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        price: true,
        oldPrice: true,
        currency: true,
        stock: true,
        sku: true,
        isFeatured: true,
        images: true,
        category: { select: { id: true, name: true, slug: true } },
        variants: {
          select: { id: true, name: true, value: true, priceDelta: true, stock: true },
        },
        reviews: {
          select: { id: true, author: true, rating: true, comment: true, createdAt: true },
          orderBy: { createdAt: 'desc' },
        },
        boutique: { select: { name: true, slug: true } },
      },
    });
    if (!product) throw new NotFoundException('Produit introuvable');
    return product;
  }

  /** Lien WhatsApp « commander » pour un produit donné */
  async getWhatsappLink(boutiqueSlug: string, productId: string) {
    const product = await this.prisma.product.findFirst({
      where: {
        id: productId,
        isActive: true,
        boutique: { slug: boutiqueSlug, status: 'ACTIVE' },
      },
      select: {
        name: true,
        price: true,
        currency: true,
        boutique: { select: { name: true, whatsappNumber: true } },
      },
    });
    if (!product) throw new NotFoundException('Produit introuvable');

    const number = product.boutique.whatsappNumber;
    if (!number) {
      throw new BadRequestException(
        'Cette boutique ne propose pas encore le paiement via WhatsApp',
      );
    }
    const message = `Bonjour ${product.boutique.name}, je suis intéressé(e) par "${product.name}" (${product.price} ${product.currency}).`;
    const url = `https://wa.me/${number.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(message)}`;
    return { url, productName: product.name, price: product.price };
  }

  // ===== Helpers =====

  private slugify(value: string): string {
    return (
      value
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 80) || 'produit'
    );
  }

  private async uniqueSlug(boutiqueId: string, base: string): Promise<string> {
    let slug = base;
    let n = 1;
    while (true) {
      const existing = await this.prisma.product.findUnique({
        where: { boutiqueId_slug: { boutiqueId, slug } },
      });
      if (!existing) return slug;
      n += 1;
      slug = `${base}-${n}`;
    }
  }
}
