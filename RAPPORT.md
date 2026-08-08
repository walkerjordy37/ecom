# Rapport complet — Plateforme e-commerce multi-vendeur

**Date :** 8 août 2026
**Périmètre :** `backend/` (API NestJS) + `plateforme/` (frontend Next.js) — intégration de bout en bout.

---

## 1. Vue d'ensemble

Plateforme e-commerce **multi-vendeur** (Côte d'Ivoire 🇨🇮) où chaque boutique a sa
**vitrine publique**, son **espace vendeur** (dashboard), et une **messagerie
acheteur ↔ vendeur en temps réel**. Les commandes sont validées par le client
via **WhatsApp** (lien `wa.me`) ou par paiement mobile/espèces, puis confirmées
par le vendeur.

| Élément | Backend | Frontend |
|---|---|---|
| Techno | NestJS 11 · Node 24 · TypeScript | Next.js 16 (App Router) · React 19 · TS |
| Base de données | PostgreSQL 16 (Docker) + Prisma 6 | — |
| Auth | JWT access 15 min + refresh **cookie httpOnly** 7 j (rotation) | Bearer + refresh automatique sur 401 |
| Temps réel | WebSocket Socket.IO `/messaging` (sans Redis, mono-instance) | `useMessaging` (socket client) |
| Sécurité | Helmet, CORS strict, validation stricte, rate limiting | — |
| Docs API | Swagger `/api/docs` | — |
| E-mails | Resend (3 types transactionnels, dry-run sans clé) | — |

**Serveurs (dev) :** backend `http://localhost:3000/api/v1` · frontend `http://localhost:3001`.

---

## 2. Backend — architecture

```
backend/src/
├── app.module.ts          # Module racine + guards globaux (JWT, Rôles, Throttler)
├── main.ts                # Helmet, CORS, ValidationPipe, préfixe /api/v1, Swagger
├── prisma/                # PrismaService (connexion partagée)
├── common/                # @Public, @Roles, @CurrentUser, JwtAuthGuard, RolesGuard, WsAuthGuard
├── auth/                  # register, login, refresh (cookie), logout — rate limiting
├── users/                 # GET/PATCH /users/me (profil MerchantProfile)
├── boutiques/             # Multi-vendeur : cycle de vie + BoutiqueOwnerGuard
├── categories/            # Catégories par boutique (admin + vitrine publique)
├── products/              # Produits/variantes/avis (admin + catalogue public)
├── orders/                # Commandes : total recalculé serveur, stock, statuts
├── notifications/         # Notifications vendeur (4 types + préférences + purge)
├── dashboard/             # Overview, stats par période, clients (agrégations)
├── messaging/             # WebSocket (Gateway) + REST (conversations, historique)
└── newsletter/            # Inscription/désinscription à la newsletter
```

### Modèle de données (extraits)

- **User** — `ADMIN` / `VENDEUR` / `CLIENT`, possède 1..N **Boutique**
- **Boutique** — statut `PENDING → ACTIVE → SUSPENDED → CLOSED`, config vitrine
  (identité, contacts, visuels, packs de livraison, promotions, préférences de
  notifications)
- **Product / Variant / Review / Category** — catalogue scopé boutique
- **Order / OrderItem** — statuts `pending | whatsapp_confirmed | shipping |
  delivered | cancelled` · paiements `mobile_money | cash_on_delivery | card |
  whatsapp_direct`
- **Conversation / Message** — messagerie persistante (historique garanti)
- **Notification** — `boutiqueId, type, title, message?, orderReference?, readAt?, createdAt`

### Isolation multi-vendeur

Tout accès vendeur passe par **`BoutiqueOwnerGuard`** (403 si la boutique du
paramètre n'appartient pas à l'utilisateur) et les requêtes Prisma sont
systématiquement scopées `where: { boutiqueId }`. Vérifié par des tests e2e
d'isolation (403 sur la boutique d'un autre).

---

## 3. Fonctionnalités métier

### 3.1 Authentification
- Inscription **VENDEUR** (crée automatiquement la boutique en `PENDING`) ou **CLIENT**.
- Connexion → `accessToken` (15 min) + refresh token en **cookie httpOnly** (7 j) avec
  **rotation** à chaque renouvellement (réutilisation détectée → session révoquée).
- Rate limiting renforcé : `login` 10/min, `register` 5/min.
- Logout : révocation du refresh token.

### 3.2 Boutiques
- Cycle de vie validé `PENDING → ACTIVE → SUSPENDED → CLOSED` (transitions
  invalides rejetées) ; le **ADMIN** gère le statut, le vendeur gère sa config.
- Vitrine publique : `GET /boutiques/public/:slug` (un seul appel = config +
  produits + catégories).
- `whatsappNumber` optionnel → le checkout affiche un **lien wa.me** au lieu de
  « Confirmer et payer » quand il est renseigné.

### 3.3 Catalogue
- Produits + **variantes** (prix delta, stock propre) + avis + catégories.
- Filtres : catégorie, recherche, prix min/max, tri, pagination (`page`/`limit`).
- Lien WhatsApp public (`GET /products/public/whatsapp-link`) — évite une
  requête BDD par clic.

### 3.4 Commandes
- **Total toujours recalculé côté serveur** (le client ne force jamais le prix),
  stock décrémenté dans la même transaction.
- Statuts gérés par le vendeur : `pending → whatsapp_confirmed → shipping → delivered`.
- **Espace client** : historique réel par téléphone
  (`GET /orders/boutique/:id/customer/:phone`) **ou** suivi par numéro de
  commande (`#AC-8901`, tolérant à la saisie — `GET /orders/boutique/:id/reference/:ref`).
- **Annulation par le client** (`PATCH .../cancel` avec `{ phone, reason? }`) :
  seul le propriétaire (404 sinon — aucune fuite d'existence), remise en stock
  **transactionnelle**, motif optionnel affiché au vendeur + dans les e-mails.
- Statut en **temps réel** dans Mon Compte (refetch silencieux 30 s + retour d'onglet).

### 3.5 Messagerie temps réel
- WebSocket `/messaging` authentifié au **handshake** (JWT) — connexion refusée
  si token invalide ; `WsAuthGuard` sur chaque handler.
- Événements : `joinConversation`, `sendMessage`, `typing` → `newMessage` diffusé.
- Messages **persistés avant diffusion** (le destinataire hors ligne les retrouve).
- REST complémentaire : `GET /conversations`, `start/:boutiqueId`,
  `GET/POST /conversations/:id/messages`, `POST /conversations/:id/read`.
- **Notification vendeur `new_message`** uniquement quand un **CLIENT** écrit
  (pas d'auto-notification).

### 3.6 Notifications vendeur (cloche du dashboard)
| Type | Déclencheur | Badge |
|---|---|---|
| `new_order` | Nouvelle commande | Commande 🟢 |
| `order_cancelled` | Annulation par le client (avec motif) | Annulation 🔴 |
| `new_message` | Le client écrit | Message 🔵 |
| `low_stock` | Produit/variante tombe à 0 | Stock 🟡 |

- **Préférences par type** (Paramètres → Notifications) : type désactivé → le
  backend ne crée plus la notification (préférence absente = activée).
- **Purge automatique** : notifications de plus de `NOTIFICATION_RETENTION_DAYS`
  (défaut 30 j) supprimées paresseusement à chaque accès — zéro tâche planifiée.
- **« Tout supprimer »** : `DELETE /notifications/boutique/:id` (bouton panneau).
- Alerte nouvelle notification : **son** (Web Audio), **secousse** de la cloche,
  **clignotement du titre** de l'onglet si en arrière-plan.

### 3.7 E-mails transactionnels (Resend)
| E-mail | Destinataire | Déclencheur |
|---|---|---|
| Confirmation de commande | Client | Vendeur confirme (`WHATSAPP_CONFIRMED`) — transition unique |
| Confirmation d'annulation | Client | Client annule (si `customerEmail`) |
| Alerte annulation | Vendeur (e-mail boutique) | Client annule (avec client + téléphone + motif) |

Tous en **fire-and-forget** (un échec d'envoi ne casse jamais l'opération) et en
**dry-run** sans `RESEND_API_KEY` (log console, rien n'est envoyé).

### 3.8 Dashboard vendeur
Overview, stats par période (`7_days | 30_days | this_year`), clients,
produits (CRUD complet avec formulaire : catégorie, variantes, prix promo),
commandes (liste + changement de statut + motif d'annulation), catégories,
paramètres, messagerie, notifications.

---

## 4. Intégration frontend — séparation stricte des couches

```
composants / pages (UI uniquement)
   │
   ▼
hooks + services frontière   → dashboardService, accountStore, customerStore, catalogueStore
   │                            (logique métier, zéro fetch)
   ▼
lib/api/  COUCHE API (seule à parler au réseau)
   ├─ http.ts       fetch (Bearer, credentials, refresh auto sur 401)
   ├─ session.ts    token + utilisateur (localStorage, réactif)
   ├─ auth.ts       register / login / logout / refresh / me
   ├─ shops.ts      boutiques (vitrine + propriétaire)
   ├─ catalogue.ts  produits/catégories publics + WhatsApp + newsletter
   ├─ orders.ts     commandes (création, suivi, annulation)
   ├─ dashboard.ts  overview / stats / clients
   ├─ products.ts   produits vendeur (CRUD)
   ├─ categories.ts catégories vendeur
   ├─ messaging.ts  conversations REST + client WebSocket Socket.IO
   ├─ notifications.ts cloche + préférences
   ├─ types.ts      contrats API (miroir exact des DTO backend)
   └─ mappers.ts    conversion contrats API → types d'affichage
   │
   ▼
backend REST/WS (http://localhost:3000/api/v1)
```

**Règles appliquées :**
- Les composants n'appellent **jamais** `fetch` — ils consomment les services
  frontière, qui délèguent à `lib/api/`.
- La conversion des données vit uniquement dans `lib/api/mappers.ts`.
- **Le code du frontend n'est pas mélangé avec le backend** : deux projets
  séparés (`backend/` et `plateforme/`) reliés par un contrat API typé.

### Surface branchée (tableau de correspondance)

| Surface frontend | Backend |
|---|---|
| Auth (register/login/logout/refresh) | `POST /auth/*` |
| Dashboard overview / stats / clients | `GET /dashboard/boutique/:id/*` |
| Commandes + statut + motif | `GET/PATCH /orders/boutique/:id*` |
| Produits (CRUD + formulaire complet) | `GET/POST/PATCH/DELETE /products/boutique/:id*` |
| Paramètres boutique | `GET/PATCH /boutiques/:id` |
| Profil | `GET /users/me` |
| Vitrine publique | `GET /boutiques/public/:slug` |
| Panier → commande / lien wa.me | `POST /orders/boutique/:id` |
| Espace client (historique, suivi #, annulation) | `GET .../customer/:phone` · `GET .../reference/:ref` · `PATCH .../cancel` |
| Messagerie temps réel | REST `/conversations*` + WS `/messaging` |
| Notifications + préférences + purge | `GET/POST/DELETE /notifications/boutique/:id*` |
| Newsletter | `POST /newsletter/subscribe/:slug` |

**Repli hors-ligne** : vitrine et checkout replient sur les données de
démonstration quand le backend est injoignable (avec `console.warn`).

---

## 5. Qualité & tests

| Suites | Résultat |
|---|---|
| Backend — unitaires | **27/27** (MailService : contenus client/vendeur/confirmation, dry-run, résilience SDK) |
| Backend — e2e (Jest, `--runInBand`) | **69/69** — auth (rotation refresh, révocation), isolation 403, cycle de vie boutiques, total recalculé serveur, stock, WebSocket, e-mails (3 types + cas négatifs), notifications (4 types + préférences + purge + tout supprimer + isolation) |
| Backend — TSC / ESLint / build | **0 erreur** |
| Frontend — vitest | **93/93** (catalogue, panier, fiches produit, messagerie, notifications, préférences, espace client, annulation) |
| Frontend — TSC / ESLint / build Next | **0 erreur** |
| Test de bout en bout réel | Flux complets vérifiés en live (commande → notification, annulation → e-mails dry-run, purge) |

### Validation continue
Chaque fonctionnalité a été validée par : `tsc --noEmit` → ESLint → tests
unitaires → tests e2e → **test réel** via l'API/les logs (dry-run e-mails,
notifications créées, purge effective) → rebuild + redémarrage des serveurs.

---

## 6. Démarrage

```bash
# Backend
cd backend
npm run db:up                      # PostgreSQL 16 (Docker)
cp .env.example .env               # puis renseigner les clés
npx prisma migrate deploy
npm run prisma:seed                # vendeur@aziztech.com / vendeur1234 · admin@plateforme.com / admin1234
npm run start:dev                  # http://localhost:3000/api/v1 (+ Swagger /api/docs)

# Frontend
cd ../plateforme
cp .env.example .env.local
npm run dev:client                 # http://localhost:3001
```

### Variables d'environnement clés (backend)
| Variable | Rôle |
|---|---|
| `DATABASE_URL` | PostgreSQL |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | Signatures JWT |
| `CORS_ORIGINS` | Origine(s) autorisée(s) (frontend) |
| `RESEND_API_KEY` / `MAIL_FROM` / `MAIL_FROM_NAME` | E-mails transactionnels (dry-run sans clé) |
| `NOTIFICATION_RETENTION_DAYS` | Durée de rétention des notifications (défaut 30) |
| `THROTTLE_TTL` / `THROTTLE_LIMIT` | Rate limiting global |

---

## 7. Conclusion

Le backend et le frontend sont **entièrement branchés** via un contrat API typé
et une séparation stricte des couches (composants → services frontière →
`lib/api/` → backend). Les 3 grands axes du plan (catalogue/commandes, espace
client, messagerie/notifications) sont opérationnels, sécurisés (JWT + cookies
httpOnly, isolation multi-vendeur, validation stricte) et couverts par **189
tests** (27 unitaires + 69 e2e + 93 frontend) ainsi que par des vérifications
réelles de bout en bout.
