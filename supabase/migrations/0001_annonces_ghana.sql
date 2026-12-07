-- ============================================================
-- Annonces Ghana — migration 0001
-- NOUVEAU projet, séparé de Business OS / Saveurs d'Accra / Ooheat.
-- BROUILLON — NON APPLIQUÉ, NON DÉPLOYÉ, NON TESTÉ EN DIRECT.
-- À appliquer uniquement dans un NOUVEAU projet Supabase, après
-- approbation de Frederico (voir docs/PAYSTACK_SUPABASE_SETUP.md).
--
-- Idempotence : ce fichier peut être rejoué. Énumérations créées
-- dans des blocs DO (duplicate_object ignoré), tables créées avec
-- IF NOT EXISTS, colonnes ajoutées avec ADD COLUMN IF NOT EXISTS,
-- politiques / triggers recréés (DROP ... IF EXISTS puis CREATE),
-- graines insérées avec ON CONFLICT DO NOTHING.
--
-- Nommage (NOUVEAU schéma, différent du brouillon
-- marketplace-sponsoring-paystack) :
--   seller_id  (et NON vendor_id)
--   listing_id (et NON product_id)
-- Le webhook accepte les deux orthographes dans les métadonnées
-- Paystack et les fait correspondre (voir
-- supabase/functions/paystack-webhook/index.ts, « mapping »).
--
-- Montants en GHS (numeric). Paystack travaille en pesewas (×100) :
-- 100 GHS = 10 000 pesewas. La conversion se fait dans les
-- Edge Functions, en entiers, jamais en flottants.
-- ============================================================

create extension if not exists "pgcrypto";

-- ---------- Énumérations (blocs DO idempotents) ----------

do $$ begin
  create type verification_status as enum ('unverified', 'pending', 'verified', 'rejected');
exception when duplicate_object then null; end $$;

do $$ begin
  create type listing_status as enum ('active', 'sold', 'expired');
exception when duplicate_object then null; end $$;

do $$ begin
  create type sponsorship_type as enum ('internal', 'external');
exception when duplicate_object then null; end $$;

do $$ begin
  create type sponsorship_transaction_status as enum ('pending', 'success', 'failed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type verification_request_status as enum ('pending', 'approved', 'rejected');
exception when duplicate_object then null; end $$;

-- ---------- Fonction updated_at (réutilisable) ----------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============================================================
-- Table : sellers
-- Un vendeur = un compte auth (user_id). Le téléphone WhatsApp est
-- facultatif et, s'il est renseigné, ne contient que des chiffres
-- (7 à 15 chiffres, sans « + », sans espaces, sans tirets) : le
-- frontend ajoute l'indicatif / le lien wa.me au moment de l'affichage.
-- ============================================================
create table if not exists public.sellers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique,
  display_name text not null,
  whatsapp_phone text check (whatsapp_phone is null or whatsapp_phone ~ '^[0-9]{7,15}$'),
  region text,
  city text,
  neighbourhood text,
  verification_status verification_status not null default 'unverified',
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.sellers
  add column if not exists user_id uuid,
  add column if not exists display_name text,
  add column if not exists whatsapp_phone text,
  add column if not exists region text,
  add column if not exists city text,
  add column if not exists neighbourhood text,
  add column if not exists verification_status verification_status not null default 'unverified',
  add column if not exists verified_at timestamptz,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

-- ============================================================
-- Table : listings
-- condition : texte libre (convention frontend : 'new' / 'used' /
-- 'like_new' / 'refurbished'). Aucun enum imposé ici pour ne pas
-- bloquer le frontend parallèle sur une valeur non prévue.
-- ============================================================
create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.sellers (id) on delete cascade,
  title text not null,
  description text,
  price_ghs numeric(12, 2) not null check (price_ghs >= 0),
  currency text not null default 'GHS' check (currency = 'GHS'),
  category text not null,
  region text not null,
  city text,
  neighbourhood text,
  condition text,
  status listing_status not null default 'active',
  is_featured boolean not null default false,
  featured_until timestamptz,
  is_pinned boolean not null default false,
  pin_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.listings
  add column if not exists seller_id uuid,
  add column if not exists title text,
  add column if not exists description text,
  add column if not exists price_ghs numeric(12, 2),
  add column if not exists currency text not null default 'GHS',
  add column if not exists category text,
  add column if not exists region text,
  add column if not exists city text,
  add column if not exists neighbourhood text,
  add column if not exists condition text,
  add column if not exists status listing_status not null default 'active',
  add column if not exists is_featured boolean not null default false,
  add column if not exists featured_until timestamptz,
  add column if not exists is_pinned boolean not null default false,
  add column if not exists pin_until timestamptz,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

-- ============================================================
-- Table : sponsorship_packs
-- price_ghs NULL = prix À CONFIRMER. Un pack sans prix ne peut pas
-- être vendu : les Edge Functions bloquent l'initialisation et le
-- webhook si le prix est NULL (voir docs/CAHIER_DES_CHARGES.md).
-- listing_effect : effet appliqué à l'annonce UNIQUEMENT pour le
-- sponsoring INTERNE ('featured', 'pinned' ou 'featured_and_pinned').
-- Pour le sponsoring EXTERNE, cette colonne est ignorée : l'argent
-- part en publicité externe, l'annonce n'est ni mise en avant
-- ni épinglée par ce pack. duration_days est alors une durée
-- indicative de la fenêtre de campagne, pas une mise en avant.
-- ============================================================
create table if not exists public.sponsorship_packs (
  id uuid primary key default gen_random_uuid(),
  sponsorship_type sponsorship_type not null,
  pack_type text not null unique,
  price_ghs numeric(12, 2) check (price_ghs is null or price_ghs >= 0),
  duration_days integer not null check (duration_days > 0),
  listing_effect text not null default 'featured'
    check (listing_effect in ('featured', 'pinned', 'featured_and_pinned')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.sponsorship_packs
  add column if not exists sponsorship_type sponsorship_type,
  add column if not exists pack_type text,
  add column if not exists price_ghs numeric(12, 2),
  add column if not exists duration_days integer,
  add column if not exists listing_effect text not null default 'featured',
  add column if not exists is_active boolean not null default true,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

-- ============================================================
-- Table : sponsorship_transactions
-- Un paiement = un pack de sponsoring acheté par un vendeur.
--
-- PARTAGE DE L'ARGENT — défini ici, garanti par la contrainte CHECK
-- en fin de table (sauf en 'pending', où la ligne est créée avant
-- confirmation ; l'initialisation calcule déjà le partage exact) :
--   INTERNE : la plateforme garde 100 % en frais de service.
--             commission_fee = amount_ghs, amount_ads_budget = 0.
--             Aucun budget publicitaire n'est généré.
--   EXTERNE : commission 5 % + budget pub 95 %, calculés sur le
--             montant BRUT payé (100 GHS -> 5,00 / 95,00).
--             Les frais Paystack NE SONT PAS inclus dans ce partage :
--             Paystack les prélève avant reversement, donc le budget
--             réellement disponible après frais sera inférieur à 95 GHS.
--             Les frais renvoyés par Paystack sont stockés dans
--             paystack_fee_ghs pour en décider ensuite (voir README
--             du brouillon réutilisé et docs/CAHIER_DES_CHARGES.md).
-- ============================================================
create table if not exists public.sponsorship_transactions (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.sellers (id) on delete restrict,
  listing_id uuid references public.listings (id) on delete set null,
  sponsorship_type sponsorship_type not null,
  pack_type text not null,
  currency text not null default 'GHS' check (currency = 'GHS'),
  amount_ghs numeric(12, 2) not null check (amount_ghs > 0),
  commission_fee numeric(12, 2) not null default 0 check (commission_fee >= 0),
  amount_ads_budget numeric(12, 2) not null default 0 check (amount_ads_budget >= 0),
  paystack_reference text not null unique,
  paystack_fee_ghs numeric(12, 2) check (paystack_fee_ghs is null or paystack_fee_ghs >= 0),
  channel text,
  status sponsorship_transaction_status not null default 'pending',
  failure_reason text,
  ad_campaign_status text not null default 'not_started'
    check (ad_campaign_status in ('not_started', 'not_applicable', 'stub_queued', 'queued', 'launched', 'failed', 'blocked')),
  ad_campaign_ref text,
  metadata jsonb not null default '{}'::jsonb,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Invariant du partage (voir l'en-tête de cette table).
  check (
    status = 'pending'
    or (sponsorship_type = 'internal' and commission_fee = amount_ghs and amount_ads_budget = 0)
    or (sponsorship_type = 'external' and commission_fee + amount_ads_budget = amount_ghs)
  )
);

alter table public.sponsorship_transactions
  add column if not exists seller_id uuid,
  add column if not exists listing_id uuid,
  add column if not exists sponsorship_type sponsorship_type,
  add column if not exists pack_type text,
  add column if not exists currency text not null default 'GHS',
  add column if not exists paystack_reference text,
  add column if not exists paystack_fee_ghs numeric(12, 2),
  add column if not exists channel text,
  add column if not exists failure_reason text,
  add column if not exists ad_campaign_status text not null default 'not_started',
  add column if not exists ad_campaign_ref text,
  add column if not exists metadata jsonb not null default '{}'::jsonb,
  add column if not exists paid_at timestamptz,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

-- ============================================================
-- Table : verification_requests
-- Vérification manuelle « Ghana Card » (voir docs/CAHIER_DES_CHARGES.md).
--
-- INTERDIT : ne JAMAIS ajouter à cette table une colonne contenant
-- un numéro de carte (Ghana Card ou autre), une photo / image de
-- pièce d'identité, ou toute donnée d'identité scannée. La
-- vérification reste manuelle et hors base de données : le vendeur
-- présente sa carte par un canal séparé, un humain examine, et
-- seule la décision (status / reviewer_note / reviewed_at) est
-- stockée ici. Aucune colonne d'image ni de numéro de carte
-- n'existe dans ce schéma, et aucune ne doit y être ajoutée.
-- ============================================================
create table if not exists public.verification_requests (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.sellers (id) on delete cascade,
  status verification_request_status not null default 'pending',
  requested_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewer_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.verification_requests is
  $$Verification manuelle Ghana Card. INTERDIT d'ajouter une colonne numero de carte, photo ou image de piece d'identite : seule la decision est stockee, jamais la piece elle-meme.$$;

alter table public.verification_requests
  add column if not exists seller_id uuid,
  add column if not exists status verification_request_status not null default 'pending',
  add column if not exists requested_at timestamptz not null default now(),
  add column if not exists reviewed_at timestamptz,
  add column if not exists reviewer_note text,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

-- ============================================================
-- Table : ghana_geo
-- Référentiel géographique. neighbourhood = '' (chaîne vide) quand
-- il n'y a pas de niveau quartier pour la ligne (ex. une capitale
-- régionale sans quartier renseigné). Les quartiers ne sont
-- renseignés que pour Accra et Kumasi, avec les noms fournis dans
-- la demande ; AUCUN quartier n'a été inventé pour les autres
-- régions — moins de lignes, mais exactes, vaut mieux que des
-- lignes inventées. Vérifier ce référentiel avant le lancement.
-- ============================================================
create table if not exists public.ghana_geo (
  id uuid primary key default gen_random_uuid(),
  region text not null,
  city text not null,
  neighbourhood text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (region, city, neighbourhood)
);

alter table public.ghana_geo
  add column if not exists region text,
  add column if not exists city text,
  add column if not exists neighbourhood text not null default '',
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

-- ---------- Index ----------

create index if not exists sellers_user_id_idx
  on public.sellers (user_id);
create index if not exists listings_seller_id_idx
  on public.listings (seller_id);
create index if not exists listings_status_idx
  on public.listings (status);
create index if not exists listings_geo_idx
  on public.listings (region, city, neighbourhood);
create index if not exists sponsorship_transactions_seller_id_idx
  on public.sponsorship_transactions (seller_id);
create index if not exists sponsorship_transactions_listing_id_idx
  on public.sponsorship_transactions (listing_id);
create index if not exists sponsorship_transactions_status_idx
  on public.sponsorship_transactions (status);
create index if not exists sponsorship_transactions_paystack_reference_idx
  on public.sponsorship_transactions (paystack_reference);
create index if not exists verification_requests_seller_id_idx
  on public.verification_requests (seller_id);
create index if not exists ghana_geo_region_city_idx
  on public.ghana_geo (region, city, neighbourhood);

-- Une seule demande de vérification en attente par vendeur.
create unique index if not exists verification_requests_one_pending_per_seller_idx
  on public.verification_requests (seller_id)
  where status = 'pending';

-- ---------- Graines : packs ----------
-- SEUL le pack externe 'decouverte' (100,00 GHS) est confirmé.
-- Les packs internes ont un prix NULL (« prix à confirmer ») : ils
-- ne peuvent pas être vendus tant que le prix n'est pas fixé.
insert into public.sponsorship_packs
  (sponsorship_type, pack_type, price_ghs, duration_days, listing_effect, is_active)
values
  ('external', 'decouverte', 100.00, 7, 'featured', true),
  ('internal', 'mise-en-avant', null, 7, 'featured', true),
  ('internal', 'epingle', null, 7, 'pinned', true)
on conflict (pack_type) do nothing;

-- ---------- Graines : géographie du Ghana ----------
-- Les 16 régions, avec leur capitale régionale comme ville.
-- Quartiers : uniquement Accra et Kumasi (noms fournis dans la
-- demande). Tema est une ville à part dans la région du Grand Accra,
-- pas un quartier d'Accra : elle est donc insérée comme ville.
insert into public.ghana_geo (region, city, neighbourhood) values
  ('Greater Accra', 'Accra', ''),
  ('Greater Accra', 'Accra', 'Madina'),
  ('Greater Accra', 'Accra', 'Adenta'),
  ('Greater Accra', 'Accra', 'East Legon'),
  ('Greater Accra', 'Accra', 'Osu'),
  ('Greater Accra', 'Accra', 'Labone'),
  ('Greater Accra', 'Accra', 'Dansoman'),
  ('Greater Accra', 'Accra', 'Achimota'),
  ('Greater Accra', 'Tema', ''),
  ('Ashanti', 'Kumasi', ''),
  ('Ashanti', 'Kumasi', 'Asokwa'),
  ('Ashanti', 'Kumasi', 'Adum'),
  ('Ashanti', 'Kumasi', 'Bantama'),
  ('Ashanti', 'Kumasi', 'Ahodwo'),
  ('Ashanti', 'Kumasi', 'Santasi'),
  ('Ashanti', 'Kumasi', 'Tafo'),
  ('Western', 'Sekondi-Takoradi', ''),
  ('Central', 'Cape Coast', ''),
  ('Eastern', 'Koforidua', ''),
  ('Volta', 'Ho', ''),
  ('Northern', 'Tamale', ''),
  ('Upper East', 'Bolgatanga', ''),
  ('Upper West', 'Wa', ''),
  ('Bono', 'Sunyani', ''),
  ('Bono East', 'Techiman', ''),
  ('Ahafo', 'Goaso', ''),
  ('Savannah', 'Damongo', ''),
  ('North East', 'Nalerigu', ''),
  ('Oti', 'Dambai', ''),
  ('Western North', 'Sefwi Wiawso', '')
on conflict (region, city, neighbourhood) do nothing;

-- ============================================================
-- Fonctions métier
-- ============================================================

-- Nombre d'annonces ACTIVES d'un vendeur (utilisé par le frontend
-- pour afficher le compteur, et documenté comme référence ; le
-- trigger ci-dessous applique la limite avec son propre comptage
-- qui exclut la ligne en cours de modification).
create or replace function public.count_active_listings(p_seller_id uuid)
returns integer
language sql
stable
as $$
  select count(*)::integer
  from public.listings
  where seller_id = p_seller_id
    and status = 'active';
$$;

-- Propriété d'un vendeur, utilisée par les politiques RLS.
-- SECURITY DEFINER : contourne la RLS de sellers pour le test de
-- propriété (sinon le test se mordrait la queue). Ne renvoie qu'un
-- booléen, aucune donnée.
create or replace function public.owns_seller(p_seller_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.sellers s
    where s.id = p_seller_id
      and s.user_id = auth.uid()
  );
$$;

-- Limite : maximum 5 annonces ACTIVES par vendeur.
-- Déclenché AVANT insert / update. Compte les annonces actives du
-- vendeur en excluant la ligne en cours (new.id) : ainsi, une mise
-- à jour d'une annonce déjà active ne se bloque pas elle-même, et
-- une 6e insertion active ou une réactivation (sold/expired ->
-- active) au-delà de 5 est rejetée avec une exception.
create or replace function public.enforce_max_active_listings()
returns trigger
language plpgsql
as $$
declare
  v_active integer;
begin
  if new.status <> 'active' then
    return new;
  end if;

  select count(*)::integer into v_active
  from public.listings
  where seller_id = new.seller_id
    and status = 'active'
    and id <> new.id;

  if v_active >= 5 then
    raise exception 'Limite de 5 annonces actives par vendeur atteinte (seller_id=%)', new.seller_id;
  end if;

  return new;
end;
$$;

-- ---------- Triggers updated_at ----------
drop trigger if exists sellers_set_updated_at on public.sellers;
create trigger sellers_set_updated_at
  before update on public.sellers
  for each row execute function public.set_updated_at();

drop trigger if exists listings_set_updated_at on public.listings;
create trigger listings_set_updated_at
  before update on public.listings
  for each row execute function public.set_updated_at();

drop trigger if exists sponsorship_packs_set_updated_at on public.sponsorship_packs;
create trigger sponsorship_packs_set_updated_at
  before update on public.sponsorship_packs
  for each row execute function public.set_updated_at();

drop trigger if exists sponsorship_transactions_set_updated_at on public.sponsorship_transactions;
create trigger sponsorship_transactions_set_updated_at
  before update on public.sponsorship_transactions
  for each row execute function public.set_updated_at();

drop trigger if exists verification_requests_set_updated_at on public.verification_requests;
create trigger verification_requests_set_updated_at
  before update on public.verification_requests
  for each row execute function public.set_updated_at();

drop trigger if exists ghana_geo_set_updated_at on public.ghana_geo;
create trigger ghana_geo_set_updated_at
  before update on public.ghana_geo
  for each row execute function public.set_updated_at();

-- ---------- Trigger limite 5 annonces actives ----------
drop trigger if exists listings_enforce_max_active on public.listings;
create trigger listings_enforce_max_active
  before insert or update on public.listings
  for each row execute function public.enforce_max_active_listings();

-- ============================================================
-- RLS — activée sur CHAQUE table.
-- Principe : le frontend ne lit / n'écrit que ce que les politiques
-- autorisent. Les écritures sur sponsorship_transactions passent
-- UNIQUEMENT par les Edge Functions avec la clé service_role (qui
-- contourne la RLS) : aucune politique INSERT / UPDATE / DELETE
-- n'existe pour les utilisateurs authentifiés sur cette table.
-- ============================================================

alter table public.sellers enable row level security;
alter table public.listings enable row level security;
alter table public.sponsorship_packs enable row level security;
alter table public.sponsorship_transactions enable row level security;
alter table public.verification_requests enable row level security;
alter table public.ghana_geo enable row level security;

-- --- sellers : lecture / mise à jour de ses propres lignes uniquement ---
drop policy if exists sellers_select_own on public.sellers;
create policy sellers_select_own on public.sellers
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists sellers_insert_own on public.sellers;
create policy sellers_insert_own on public.sellers
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists sellers_update_own on public.sellers;
create policy sellers_update_own on public.sellers
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- --- listings : lecture publique des annonces actives uniquement,
-- --- lecture / écriture de ses propres annonces (tous statuts) ---
drop policy if exists listings_select_public_active on public.listings;
create policy listings_select_public_active on public.listings
  for select to anon, authenticated
  using (status = 'active');

drop policy if exists listings_select_own on public.listings;
create policy listings_select_own on public.listings
  for select to authenticated
  using (public.owns_seller(seller_id));

drop policy if exists listings_insert_own on public.listings;
create policy listings_insert_own on public.listings
  for insert to authenticated
  with check (public.owns_seller(seller_id));

drop policy if exists listings_update_own on public.listings;
create policy listings_update_own on public.listings
  for update to authenticated
  using (public.owns_seller(seller_id))
  with check (public.owns_seller(seller_id));

drop policy if exists listings_delete_own on public.listings;
create policy listings_delete_own on public.listings
  for delete to authenticated
  using (public.owns_seller(seller_id));

-- --- sponsorship_packs : lecture publique des packs actifs uniquement ---
drop policy if exists sponsorship_packs_select_active on public.sponsorship_packs;
create policy sponsorship_packs_select_active on public.sponsorship_packs
  for select to anon, authenticated
  using (is_active = true);

-- Aucune politique INSERT / UPDATE / DELETE pour les utilisateurs :
-- les packs sont gérés par l'administrateur de la plateforme.

-- --- sponsorship_transactions : lecture de ses propres lignes uniquement ---
drop policy if exists sponsorship_transactions_select_own on public.sponsorship_transactions;
create policy sponsorship_transactions_select_own on public.sponsorship_transactions
  for select to authenticated
  using (public.owns_seller(seller_id));

-- Aucune politique INSERT / UPDATE / DELETE pour les utilisateurs
-- authentifiés : toute écriture passe par les Edge Functions
-- (service_role uniquement).

-- --- verification_requests : lisibles uniquement par le propriétaire,
-- --- créables uniquement par le propriétaire ---
drop policy if exists verification_requests_select_own on public.verification_requests;
create policy verification_requests_select_own on public.verification_requests
  for select to authenticated
  using (public.owns_seller(seller_id));

drop policy if exists verification_requests_insert_own on public.verification_requests;
create policy verification_requests_insert_own on public.verification_requests
  for insert to authenticated
  with check (public.owns_seller(seller_id));

-- Aucune politique UPDATE / DELETE pour les utilisateurs : l'examen
-- (approved / rejected) se fait côté plateforme (service_role).

-- --- ghana_geo : lecture publique, aucune écriture utilisateur ---
drop policy if exists ghana_geo_select_public on public.ghana_geo;
create policy ghana_geo_select_public on public.ghana_geo
  for select to anon, authenticated
  using (true);
