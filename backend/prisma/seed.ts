import {
  BoutiqueStatus,
  OrderStatus,
  PaymentMethod,
  PrismaClient,
  Role,
} from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seed de la plateforme…');

  // ===== Admin plateforme =====
  const adminPassword = await bcrypt.hash('admin1234', 10);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@plateforme.com' },
    update: {},
    create: {
      email: 'admin@plateforme.com',
      password: adminPassword,
      name: 'Admin Plateforme',
      role: Role.ADMIN,
    },
  });
  console.log('✅ Admin plateforme :', admin.email, '/ admin1234');

  // ===== Vendeur + boutique active =====
  const sellerPassword = await bcrypt.hash('vendeur1234', 10);
  const seller = await prisma.user.upsert({
    where: { email: 'vendeur@aziztech.com' },
    update: {},
    create: {
      email: 'vendeur@aziztech.com',
      password: sellerPassword,
      name: 'Aziz Koné',
      phone: '+225 07 00 00 00 00',
      role: Role.VENDEUR,
    },
  });

  const boutique = await prisma.boutique.upsert({
    where: { slug: 'aziz-tech' },
    update: {},
    create: {
      name: 'Aziz Tech',
      slug: 'aziz-tech',
      tagline: "Tout ce qu'il vous faut",
      description:
        "Aziz Tech, c'est l'essentiel de l'électronique et des accessoires, soigneusement sélectionnés pour votre quotidien.",
      status: BoutiqueStatus.ACTIVE,
      plan: 'starter',
      email: 'vendeur@aziztech.com',
      phone: '+225 07 00 00 00 00',
      whatsappNumber: '+2250700000000',
      city: "Côte d'Ivoire",
      country: "Côte d'Ivoire",
      ownerId: seller.id,
      deliveryShortLabel: 'Livraison 24-48h',
      deliveryNote: 'Livraison 24-48h à Abidjan et partout en Côte d’Ivoire',
      warrantyNote: 'Garantie 6 mois sur tous les appareils',
      paymentNote: 'Paiement à la livraison ou Mobile Money',
      socialLinks: { instagram: '', facebook: '', twitter: '', linkedin: '', tiktok: '' },
      deliveryPacks: [
        { id: 'standard', name: 'Standard', price: 2000, description: 'Livraison en 24-48h.' },
        { id: 'gratuite', name: 'Gratuite', price: 0, description: 'Offerte dès 50 000 FCFA.', badge: 'Économisez' },
        { id: 'premium', name: 'Premium', price: 5000, description: 'Express le jour même.', badge: 'Recommandé' },
      ],
      promotions: [{ productId: 'ecouteurs-sans-fil', discountPercent: 20 }],
      notifications: [
        { id: 'new_order', label: 'Nouvelle commande', description: 'À chaque commande reçue.', enabled: true },
        { id: 'order_cancelled', label: 'Commande annulée', description: 'Quand un client annule sa commande.', enabled: true },
        { id: 'new_message', label: 'Nouveau message client', description: 'À chaque nouveau message.', enabled: true },
        { id: 'low_stock', label: 'Alerte stock faible', description: 'Quand un produit tombe à 0.', enabled: true },
      ],
    },
  });
  // Garantit que les 4 préférences de notification de base existent, sans
  // écraser les choix (activé/désactivé) déjà faits par le vendeur.
  const DEFAULT_NOTIF_PREFS = [
    { id: 'new_order', label: 'Nouvelle commande', description: 'À chaque commande reçue.', enabled: true },
    { id: 'order_cancelled', label: 'Commande annulée', description: 'Quand un client annule sa commande.', enabled: true },
    { id: 'new_message', label: 'Nouveau message client', description: 'À chaque nouveau message.', enabled: true },
    { id: 'low_stock', label: 'Alerte stock faible', description: 'Quand un produit tombe à 0.', enabled: true },
  ] as const;
  const currentPrefs = (boutique.notifications ?? []) as { id: string; label?: string; description?: string; enabled?: boolean }[];
  const mergedPrefs = DEFAULT_NOTIF_PREFS.map((def) => {
    const existing = currentPrefs.find((p) => p.id === def.id);
    return existing ?? { ...def };
  });
  await prisma.boutique.update({
    where: { id: boutique.id },
    data: { notifications: mergedPrefs },
  });
  console.log('✅ Vendeur :', seller.email, '/ vendeur1234 — boutique :', boutique.slug);

  // ===== Catégories =====
  const catTelephone = await prisma.category.upsert({
    where: { boutiqueId_slug: { boutiqueId: boutique.id, slug: 'telephone' } },
    update: {},
    create: { boutiqueId: boutique.id, name: 'Téléphone', slug: 'telephone' },
  });
  const catAudio = await prisma.category.upsert({
    where: { boutiqueId_slug: { boutiqueId: boutique.id, slug: 'audio' } },
    update: {},
    create: { boutiqueId: boutique.id, name: 'Audio', slug: 'audio' },
  });
  const catAccessoires = await prisma.category.upsert({
    where: { boutiqueId_slug: { boutiqueId: boutique.id, slug: 'accessoires' } },
    update: {},
    create: { boutiqueId: boutique.id, name: 'Accessoires', slug: 'accessoires' },
  });

  // ===== Produits =====
  const products = [
    {
      slug: 'smartphone-pro',
      name: 'Smartphone Pro',
      description:
        'Un smartphone performant au design soigné : grand écran, double caméra et batterie qui tient toute la journée.',
      price: 350000,
      oldPrice: 400000,
      stock: 12,
      sku: 'SP-001',
      isFeatured: true,
      categoryId: catTelephone.id,
      images: ['/assets/boutique/smartphone-pro.jpg'],
      variants: [
        { name: 'Couleur', value: 'Noir', priceDelta: 0, stock: 6 },
        { name: 'Couleur', value: 'Bleu', priceDelta: 10000, stock: 6 },
      ],
      reviews: [
        { author: 'Awa D.', rating: 5, comment: 'Excellente qualité, livraison rapide.' },
        { author: 'Mamadou S.', rating: 4, comment: 'Très bon rapport qualité/prix.' },
      ],
    },
    {
      slug: 'ecouteurs-sans-fil',
      name: 'Écouteurs Sans Fil',
      description: 'Écouteurs Bluetooth avec réduction de bruit et étui de charge.',
      price: 45000,
      stock: 30,
      sku: 'EA-002',
      isFeatured: true,
      categoryId: catAudio.id,
      images: ['/assets/boutique/ecouteurs.jpg'],
      variants: [{ name: 'Couleur', value: 'Blanc', priceDelta: 0, stock: 30 }],
      reviews: [{ author: 'Fatou C.', rating: 5, comment: 'Son impeccable.' }],
    },
    {
      slug: 'chargeur-rapide',
      name: 'Chargeur Rapide 65W',
      description: 'Chargeur USB-C 65W compatible téléphones et ordinateurs portables.',
      price: 18000,
      stock: 45,
      sku: 'CR-003',
      categoryId: catAccessoires.id,
      images: ['/assets/boutique/chargeur.jpg'],
      variants: [],
      reviews: [],
    },
  ];

  for (const p of products) {
    const { variants, reviews, ...data } = p;
    const product = await prisma.product.upsert({
      where: { boutiqueId_slug: { boutiqueId: boutique.id, slug: p.slug } },
      // Idempotent : remet TOUJOURS le stock et l'état actif (les tests e2e /
      // commandes décrémentent la même base de dev — un re-seed doit
      // restaurer l'état de référence du catalogue).
      update: { stock: p.stock, isActive: true },
      create: {
        ...data,
        boutiqueId: boutique.id,
        currency: 'XOF',
        variants: { create: variants },
        reviews: { create: reviews },
      },
    });
    // Restaure aussi le stock des variantes si le produit existait déjà.
    for (const v of variants) {
      await prisma.variant.updateMany({
        where: { productId: product.id, name: v.name, value: v.value },
        data: { stock: v.stock, priceDelta: v.priceDelta ?? null },
      });
    }
    // Promotion liée au slug réel du produit (le seed référence "ecouteurs-sans-fil")
    if (p.slug === 'ecouteurs-sans-fil') {
      await prisma.boutique.update({
        where: { id: boutique.id },
        data: { promotions: [{ productId: product.id, discountPercent: 20 }] },
      });
    }
  }
  console.log('✅ Produits seedés :', products.length);

  // ===== Commande de démo =====
  const demoProduct = await prisma.product.findFirst({
    where: { boutiqueId: boutique.id },
  });
  if (demoProduct) {
    const existing = await prisma.order.findFirst({ where: { boutiqueId: boutique.id } });
    if (!existing) {
      await prisma.order.create({
        data: {
          boutiqueId: boutique.id,
          reference: 'AC-8901',
          customerName: 'Awa Diallo',
          customerPhone: '+225 07 08 12 34 56',
          city: 'Abidjan (Cocody)',
          country: "Côte d'Ivoire",
          status: OrderStatus.WHATSAPP_CONFIRMED,
          paymentMethod: PaymentMethod.MOBILE_MONEY,
          deliveryName: 'Standard',
          deliveryPrice: 2000,
          total: demoProduct.price.toNumber() + 2000,
          items: {
            create: [
              {
                productId: demoProduct.id,
                productName: demoProduct.name,
                quantity: 1,
                unitPrice: demoProduct.price,
              },
            ],
          },
        },
      });
    }
  }

  console.log('🎉 Seed terminé.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
