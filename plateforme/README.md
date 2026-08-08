# Frontend — Plateforme e-commerce multi-vendeur

Frontend **Next.js 16** (App Router, React 19, TypeScript) de la plateforme,
**branché sur le backend NestJS** (`../backend`). REST pour les opérations
classiques, WebSocket (Socket.IO) pour la messagerie temps réel.

## Architecture — séparation stricte des couches

```
composants / pages (UI uniquement)
   │
   ▼
hooks + services frontière            → dashboardService, accountStore, customerStore,
   │                                      catalogueStore (logique métier, zéro fetch)
   ▼
lib/api/ (COUCHE API — seule à parler au réseau)
   ├─ http.ts       client fetch (Bearer, credentials, refresh auto sur 401)
   ├─ session.ts    access token + utilisateur (localStorage, réactif)
   ├─ auth.ts       register / login / logout / refresh / me
   ├─ shops.ts      boutiques (public vitrine + propriétaire)
   ├─ catalogue.ts  produits/catégories publics + WhatsApp + newsletter
   ├─ orders.ts     commandes (création publique, statuts vendeur)
   ├─ dashboard.ts  overview / stats / clients
   ├─ products.ts   produits vendeur (CRUD)
   ├─ categories.ts catégories vendeur
   ├─ messaging.ts  conversations REST + client WebSocket Socket.IO
   ├─ types.ts      contrats API (miroir exact des DTO backend)
   └─ mappers.ts    conversion contrats API → types d'affichage frontend
   │
   ▼
backend REST/WS (http://localhost:3000/api/v1)
```

**Règles :**
- Les composants n'appellent **jamais** `fetch` — ils consomment les services
  frontière, qui délèguent à `lib/api/`.
- La conversion des données (champs backend → types frontend) vit uniquement
  dans `lib/api/mappers.ts`.
- Le backend reste totalement inchangé côté frontend : séparation nette des
  deux projets (`backend/` et `plateforme/`).

## Démarrage

```bash
# 1. Backend d'abord (voir ../backend/README.md) — API sur http://localhost:3000
cd ../backend && npm run db:up && npx prisma migrate deploy && npm run prisma:seed
npm run start:dev

# 2. Frontend — port 3001 (le 3000 est réservé au backend)
cp .env.example .env.local     # ajuster NEXT_PUBLIC_API_URL si besoin
npm run dev:client             # http://localhost:3001
```

### Comptes de démo (seed backend)

| Rôle | Email | Mot de passe |
|---|---|---|
| Vendeur (boutique `aziz-tech`, vitrine publique) | `vendeur@aziztech.com` | `vendeur1234` |
| Admin plateforme | `admin@plateforme.com` | `admin1234` |

## Ce qui est branché

| Surface frontend | Backend |
|---|---|
| `accountStore.registerAccount/login/logout` | `POST /auth/register`, `/auth/login`, `/auth/logout` (JWT access + refresh **cookie httpOnly**) |
| `dashboardService.getOverview()` | `GET /dashboard/boutique/:id/overview` (+ produits + commandes pour enrichir) |
| `dashboardService.getOrders()/updateStatus()` | `GET /orders/boutique/:id`, `PATCH .../:id/status` |
| `dashboardService.getProducts()/addProduct()` | `GET|POST /products/boutique/:id` — formulaire complet à `/dashboard/produits/nouveau` |
| `dashboardService.getCustomers()` | `GET /dashboard/boutique/:id/customers` |
| `dashboardService.getStats(period)` | `GET /dashboard/boutique/:id/stats?period=` |
| `dashboardService.getSettings()/updateSettings()` | `GET|PATCH /boutiques/:id` (config vitrine) |
| `dashboardService.getProfile()` | `GET /users/me` |
| Vitrine (`/boutique`) — config + produits + catégories | `GET /boutiques/public/:slug` (un seul appel) |
| Panier → commande client | `POST /orders/boutique/:id` (total **recalculé serveur**, stock décrémenté) — **ou lien wa.me** quand la boutique a un `whatsappNumber` (message de commande pré-rempli, le vendeur confirme) |
| **Espace client** (`/boutique/mon-compte`) — historique RÉEL par téléphone **ou suivi d'une commande par son numéro** (ex. `#AC-8901`), **statut en temps réel** (refetch silencieux toutes les 30 s + au retour sur l'onglet) | `GET /orders/boutique/:id/customer/:phone` + `GET /orders/boutique/:id/reference/:ref` (publics, statuts et paiements en français, vérification par téléphone optionnelle) |
| **Annulation client** (depuis Mon Compte) — bouton si la commande est annulable, remise en stock transactionnelle, **motif optionnel demandé au client** | `PATCH /orders/boutique/:id/:orderId/cancel` avec `{ phone, reason? }` (seul le propriétaire — 404 sinon ; refusé une fois livrée/expédiée ou déjà annulée) — le **motif s'affiche au vendeur** (page Commandes + commandes récentes) et dans l'e-mail de confirmation |
| Newsletter | `POST /newsletter/subscribe/:slug` |
| `dashboardService.getCategories()/createCategory()` | `GET|POST /categories/boutique/:id` (sélecteur du formulaire produit) |
| **Messagerie** (`/dashboard/messagerie`) — liste + chat temps réel | REST `/conversations*` + WebSocket `/messaging` (Socket.IO, auth au handshake) |
| **Notifications vendeur** (cloche du dashboard) — badge de non-lues + panneau, marquage lu, **tout supprimer** (avec confirmation) | `GET /notifications/boutique/:id`, `…/unread-count`, `POST …/:id/read`, `…/read-all`, `DELETE …` (créées automatiquement à l'annulation d'une commande par un client ; **purge automatique après 30 jours** côté serveur) |

### Repli hors-ligne

Quand le backend est injoignable (ou la boutique inactive), la vitrine et le
checkout **replient proprement** sur les données de démonstration
(`constants/store.ts`, enregistrement local) : l'application reste navigable,
avec un `console.warn` explicite.

## Messagerie vendeur (`/dashboard/messagerie`)

Interface deux panneaux dans l'espace vendeur : liste des conversations
(recherche par nom/téléphone/boutique) + fenêtre de chat temps réel.

- **Temps réel** : `src/hooks/useMessaging.ts` pilote le socket Socket.IO
  `/messaging` (JWT au handshake) — les messages et l'indicateur de frappe
  arrivent sans rafraîchissement ; le statut de connexion est affiché dans
  l'en-tête de la fenêtre (En ligne / Connexion… / Hors ligne).
- **Envoi optimiste** : le message s'affiche immédiatement, puis est remplacé
  par la version persistée quand le serveur diffuse `newMessage` ; repli REST
  si le WebSocket est indisponible.
- **Détails UX** : séparateurs de jour, heures locales, coche « Lu »,
  défilement automatique respectueux (on ne vous arrache pas à votre lecture
  d'historique), responsive (liste seule sur mobile + bouton retour).
- **Le client côté vitrine** démarre la conversation via
  `messagingApi.startConversation()` (déjà exposé dans `lib/api/messaging.ts`,
  à brancher sur le bouton de contact de la fiche produit).

## Notifications vendeur (cloche du dashboard)`src/components/dashboard/layout/NotificationBell.tsx` remplace la cloche
  décorative du `DashboardTopbar` : badge de non-lues + panneau de notification
  (dernière en premier, référence de commande cliquable vers l'onglet Commandes,
  boutons « Tout marquer comme lu » et « Tout supprimer » — ce dernier avec
  confirmation native, il vide le panneau via `DELETE /notifications/boutique/:id`).

- **Polling** : `src/hooks/useNotifications.ts` rafraîchit le compteur et la
  liste toutes les 30 s et à chaque retour sur l'onglet (pattern du suivi de
  commande de Mon Compte) — pas de WebSocket nécessaire pour ce besoin.
- **Événements** : les notifications sont créées côté serveur sur 4 types
  d'événements, chacun avec un **badge de type coloré** dans le panneau
  (Commande, Annulation, Message, Stock), et chacun **activable/désactivable
  dans Paramètres → Notifications** (le backend ne crée plus le type
  désactivé) :
  - `new_order` — nouvelle commande reçue (n° + client + montant)
  - `order_cancelled` — annulation par le client (avec motif)
  - `new_message` — le client écrit à la boutique (nom + début du message)
  - `low_stock` — produit/variante en rupture de stock
  Le clic sur une notification navigue **vers l'onglet adapté** : messagerie
  pour `new_message`, commandes pour les autres.
- **Alerte de nouvelle notification** : quand le compteur de non-lues
  **augmente** entre deux rafraîchissements (le hook expose `newAlertKey`),
  la cloche **sonne et se secoue** (animation `bell-ring`, petit « ding » Web
  Audio — autoplay respecté, uniquement après une première interaction), et si
  l'onglet est en arrière-plan, le **titre de l'onglet clignote**
  (`🔔 Nouvelle notification — …`) jusqu'au retour sur l'onglet ou après
  ~14 s. Aucune alerte au chargement initial (pas de bruit pour d'anciennes
  notifications).

## Tests

```bash
npm run test          # vitest — 93 tests (catalogue, panier, fiches produit, messagerie, notifications, préférences…)
npm run lint          # ESLint
npm run build         # Next.js build
```
