/**
 * Couche API — contrats backend
 * --------------------------------------------------------------------------
 * Types des réponses DTO du backend NestJS (`backend/src`). Ils reflètent
 * EXACTEMENT les contrats : ne pas « simplifier » ici sans vérifier le
 * backend. La conversion vers les types d'affichage du frontend vit dans
 * `mappers.ts`.
 */

/* ———————————————————————————————— Auth & Users ———————————————————————————————— */

export type ApiRole = "ADMIN" | "VENDEUR" | "CLIENT";

export interface ApiUser {
  id: string;
  email: string;
  name: string | null;
  role: ApiRole;
  boutiqueId: string | null;
  boutiqueSlug: string | null;
}

export interface ApiAuthResponse {
  accessToken: string;
  user: ApiUser;
}

export interface ApiRegisterResponse {
  user: ApiUser;
  boutique: {
    id: string;
    name: string;
    slug: string;
    status: string;
  } | null;
}

export interface ApiMerchantProfile {
  name: string;
  shopName: string;
  email: string;
  phone: string;
  city: string;
  country: string;
  avatarInitials: string;
  plan: string;
}

/* ———————————————————————————————— Boutiques ———————————————————————————————— */

export interface ApiSocialLinks {
  instagram: string;
  facebook: string;
  twitter: string;
  linkedin: string;
  tiktok: string;
}

export interface ApiDeliveryPack {
  id: string;
  name: string;
  price: number;
  description?: string;
  badge?: string;
}

export interface ApiPromotion {
  productId: string;
  discountPercent: number;
}

export interface ApiNotificationSetting {
  id: string;
  label?: string;
  description?: string;
  enabled?: boolean;
}

/** Boutique — projection propriétaire (GET /boutiques/:id, PATCH…) */
export interface ApiShop {
  id: string;
  name: string;
  slug: string;
  tagline: string | null;
  description: string | null;
  status: string;
  plan: string;
  email: string | null;
  phone: string | null;
  city: string | null;
  country: string | null;
  whatsappNumber: string | null;
  coverImage: string | null;
  logoImage: string | null;
  deliveryShortLabel: string | null;
  deliveryNote: string | null;
  warrantyNote: string | null;
  paymentNote: string | null;
  socialLinks: ApiSocialLinks | null;
  deliveryPacks: ApiDeliveryPack[] | null;
  promotions: ApiPromotion[] | null;
  notifications: ApiNotificationSetting[] | null;
}

/** Boutique — profil public complet (GET /boutiques/public/:slug) */
export interface ApiPublicShop extends ApiShop {
  categories: Array<{ id: string; name: string; slug: string }>;
  products: ApiPublicProduct[];
}

/* ———————————————————————————————— Catalogue public ———————————————————————————————— */

export interface ApiVariant {
  id: string;
  name: string;
  value: string;
  priceDelta: number | string | null;
  stock: number;
}

/** Produit public (vitrine) — prix Prisma.Decimal sérialisé en chaîne */
export interface ApiPublicProduct {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number | string;
  oldPrice: number | string | null;
  currency: string;
  stock: number;
  isFeatured: boolean;
  images: string[];
  category: { name: string; slug: string } | null;
  variants: ApiVariant[];
  reviews?: Array<{ rating: number }>;
  salesCount?: number;
  rating?: number | null;
  sku?: string | null;
}

export interface ApiCataloguePage {
  items: ApiPublicProduct[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

/** Produit — projection admin (dashboard vendeur) */
export interface ApiProduct {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number | string;
  oldPrice: number | string | null;
  currency: string;
  stock: number;
  sku: string | null;
  isFeatured: boolean;
  isActive: boolean;
  images: string[];
  categoryId: string | null;
  category: { id: string; name: string; slug: string } | null;
  variants: ApiVariant[];
  createdAt: string;
  updatedAt: string;
  _count: { orderItems: number };
}

export interface ApiCategory {
  id: string;
  name: string;
  slug: string;
}

/* ———————————————————————————————— Commandes ———————————————————————————————— */

export interface ApiOrderItem {
  productName: string;
  variantLabel?: string;
  quantity: number;
  unitPrice: number;
}

/** Commande — déjà au format frontend (toOrderView du backend) */
export interface ApiOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  city: string;
  country: string;
  status: string;
  paymentMethod: string;
  /** Motif d'annulation saisi par le client (présent seulement si annulée avec motif) */
  cancellationReason?: string;
  productName: string;
  variantLabel?: string;
  quantity: number;
  totalPriceFcfa: number;
  items: ApiOrderItem[];
  deliveryName?: string;
  deliveryPrice: number;
  createdAt: string;
}

export interface ApiCreateOrderItem {
  productId: string;
  variantId?: string;
  quantity: number;
}

export interface ApiCreateOrderInput {
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  city?: string;
  country?: string;
  paymentMethod:
    | "MOBILE_MONEY"
    | "CASH_ON_DELIVERY"
    | "CARD"
    | "WHATSAPP_DIRECT";
  deliveryName?: string;
  deliveryPrice?: number;
  notes?: string;
  items: ApiCreateOrderItem[];
}

/* ———————————————————————————————— Dashboard ———————————————————————————————— */

export interface ApiKpi {
  title: string;
  value: string;
  rawNumber: number;
  changePercent: number;
  isPositive: boolean;
  comparisonText: string;
  iconName: string;
}

export interface ApiChartPoint {
  date: string;
  currentPeriodFcfa: number;
  previousPeriodFcfa: number;
}

export interface ApiCustomer {
  id: string;
  name: string;
  phone: string;
  city: string;
  ordersCount: number;
  totalSpentFcfa: number;
  segment: string;
  lastOrderDate: string;
}

export interface ApiOverview {
  kpis: {
    revenue: ApiKpi;
    orders: ApiKpi;
    visitors: ApiKpi;
    conversionRate: ApiKpi;
  };
  revenueChart: ApiChartPoint[];
  repeatCustomerRate: number;
  customerSegments: {
    retailersPercent: number;
    distributorsPercent: number;
    wholesalersPercent: number;
  };
  activeDays: unknown[];
  bestSellers: Array<{
    id: string;
    name: string;
    salesCount: number;
    revenueFcfa: number;
  }>;
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    customerName: string;
    customerPhone: string;
    status: string;
    paymentMethod: string;
    totalPriceFcfa: number;
    cancellationReason?: string;
    createdAt: string;
  }>;
  totalOrders: number;
}

export interface ApiStats {
  kpis: {
    revenue: ApiKpi;
    orders: ApiKpi;
    avgBasket: ApiKpi;
    conversion: ApiKpi;
  };
  revenueChart: ApiChartPoint[];
  repeatCustomerRate: number;
  customerSegments: {
    retailersPercent: number;
    distributorsPercent: number;
    wholesalersPercent: number;
  };
  activeDays: unknown[];
}

/* ———————————————————————————————— Messagerie ———————————————————————————————— */

export interface ApiConversation {
  id: string;
  userId: string | null;
  clientName: string | null;
  clientPhone: string | null;
  lastMessageAt: string | null;
  boutique: { id: string; name: string; slug: string };
  _count?: { messages: number };
}

export interface ApiMessage {
  id: string;
  senderRole: "CLIENT" | "VENDEUR" | "ADMIN";
  sender: { id: string; name: string | null };
  content: string;
  readAt: string | null;
  createdAt: string;
}
