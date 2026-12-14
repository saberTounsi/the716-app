# The 716 — Application mobile (Android & iOS)

Application React Native / Expo du café-restaurant **The 716** (Tunis — Centre Urbain Nord & El Menzah).

## Lancer
```bash
npm install
cp .env.example .env  # puis coller l'URL et la clé « anon » de votre projet Supabase
npx expo start -c     # scanner le QR code avec l'app « Expo Go » (Android / iPhone)
```

## Tester sur téléphone
- **Android** : télécharger le dernier APK dans l'onglet **Releases** du dépôt GitHub (construit automatiquement par `.github/workflows/android-apk.yml` à chaque push), puis l'installer.
- **iPhone / Android pour développer** : `npx expo start`, puis scanner le QR code avec **Expo Go** (même Wi-Fi que l'ordinateur, sinon `npx expo start --tunnel`).
- Une version iPhone installable sans Expo Go demande un compte Apple Developer (99 $/an) + `eas build -p ios`.

## Mettre en place Supabase (une seule fois, ~10 min)
1. Créer un projet sur https://supabase.com (région **Europe – Frankfurt**, la plus proche de Tunis).
2. **SQL Editor** → coller et exécuter `supabase/migrations/20261211000000_init.sql`, puis `supabase/seed.sql`.
3. **Project Settings → API** → copier `Project URL` et la clé `anon public` dans `.env`.
4. **Authentication → Providers → Email** : laisser activé. « Confirm email » peut être désactivé pendant les tests.
5. Donner l'accès staff à un employé (après son inscription dans l'app), dans le SQL Editor :
   ```sql
   update public.profiles set role = 'staff', branch_id = 'menzah'
   where id = (select id from auth.users where email = 'serveur@exemple.tn');
   -- role = 'admin' : accès aux deux restaurants + modification de la carte
   ```
   Le bouton « Espace restaurant » apparaît alors dans son onglet Profil.

Modifier la carte : soit directement dans **Table Editor → menu_items** (prix, photo, plat du jour), soit dans `src/data/menu.ts` puis `npm run seed:generate` et ré-exécuter `supabase/seed.sql`.

### Ce que fait le serveur
| Règle | Où |
|---|---|
| Impossible de réserver deux fois la même table sur 2 h (même en cas de clics simultanés) | contrainte `no_double_booking` |
| Réservation : table assez grande, créneau futur, ≤ 60 jours, heures d'ouverture | `create_reservation()` |
| Annulation gratuite jusqu'à 2 h avant | `cancel_reservation()` |
| Les prix sont recalculés côté serveur (le téléphone ne peut pas tricher) | `place_order()` |
| Points fidélité crédités quand le staff termine la commande ; échange 100/250/500 pts | `set_order_status()`, `redeem_points()` |
| Chaque client ne voit que ses données ; le staff ne voit que son restaurant | politiques RLS |
| Suivi de commande en direct, nouvelles commandes en direct pour le staff | Supabase Realtime |

Tester le schéma sans Docker : `npm run db:test` (29 tests dans un Postgres embarqué).

## Fonctionnalités
| Fonction | Inspiration |
|---|---|
| Inscription / connexion (e-mail ou téléphone +216) | Uber Eats, Glovo |
| Choix du restaurant (Centre Urbain Nord / El Menzah), appel, itinéraire | Starbucks, McDonald's |
| Carte (125 plats), recherche, onglets de catégories, promos | Glovo, Uber Eats |
| Réservation : personnes → date → créneau → **plan de salle interactif** (Salle / Terrasse / Lounge) | TheFork, OpenTable |
| Commande sur place (n° de table / QR), à emporter, livraison | Starbucks Mobile Order, Glovo |
| Suivi de commande en étapes | Uber Eats |
| Carte fidélité 716 (1 DT = 1 point, récompenses) | Starbucks Rewards |
| Historique réservations (annulation) et commandes | TheFork |

## Structure
- `app/` — écrans (expo-router) : onglets Accueil, Carte, Réserver, Activité, Profil ; modales plat, panier, connexion.
- `src/data/` — carte (`menu.ts`), restaurants (`branches.ts`), plans de salle (`floorplan.ts`).
- `src/store/AppContext.tsx` — état de l'app : auth Supabase, carte, panier, réservations, commandes (temps réel).
- `src/lib/supabase.ts` — client Supabase.
- `app/staff.tsx` — espace restaurant : commandes du jour, réservations du jour, ruptures de stock.
- `supabase/` — schéma SQL, données initiales. `scripts/` — génération du seed, tests de la base.

## À faire avant la mise en production
1. Vérifier les infos des restaurants (table `branches`).
2. Vrais plans de salle (positions dans `src/data/floorplan.ts`, tables dans `dining_tables`).
3. Photos des plats (colonne `image_url`, stockage Supabase Storage).
4. Paiement en ligne : Konnect, Flouci ou ClicToPay (Edge Function + webhook qui passe `paid = true`).
5. Notifications push (expo-notifications + colonne `push_token`) : rappel de réservation, commande prête.
6. Connexion par SMS (OTP) via un fournisseur compatible Tunisie (Twilio, Vonage…).
7. Publication : `eas build` puis Google Play et App Store (compte Apple Developer : 99 $/an).
