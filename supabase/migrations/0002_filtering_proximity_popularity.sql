-- ============================================================
-- Annonces Ghana — migration 0002 (ADDITIVE, idempotente)
-- Filtrage / sous-categories / attributs / proximite / popularite.
--
-- Ne reecrit PAS la migration 0001. Ne touche PAS au trigger de
-- limite de 5 annonces actives (enforce_max_active_listings).
-- BROUILLON — NON APPLIQUE, NON DEPLOYE, NON TESTE EN DIRECT.
-- A appliquer uniquement dans un NOUVEAU projet Supabase, apres
-- la migration 0001 (voir docs/PAYSTACK_SUPABASE_SETUP.md).
--
-- Idempotence : ADD COLUMN IF NOT EXISTS, blocs DO, index
-- IF NOT EXISTS, INSERT ... ON CONFLICT DO NOTHING, UPDATE
-- idempotents (valeurs fixes). Rejouer ce fichier est sans effet.
--
-- INTERDIT : ne JAMAIS ajouter une colonne contenant un numero de
-- carte d'identite (Ghana Card ou autre), une photo / image de
-- piece d'identite, ou toute donnee d'identite scannee. La
-- verification reste manuelle et hors base : seule la decision
-- est stockee (voir docs/CAHIER_DES_CHARGES.md §4.4).
--
-- Coordonnees APPROXIMATE : les latitudes/longitudes ci-dessous
-- sont des centres approximatifs de quartier / ville, jamais
-- l'adresse precise d'un vendeur. Aucune adresse precise de
-- vendeur n'est stockee.
-- ============================================================

-- ---------- listings : sous-categorie, attributs, vendeur, geo, compteurs ----------

alter table public.listings
  add column if not exists subcategory text,
  add column if not exists attributes jsonb not null default '{}'::jsonb,
  add column if not exists seller_type text check (seller_type is null or seller_type in ('private', 'business')),
  add column if not exists verified_seller boolean not null default false,
  add column if not exists latitude numeric(10, 7),
  add column if not exists longitude numeric(10, 7),
  add column if not exists view_count integer not null default 0 check (view_count >= 0),
  add column if not exists contact_count integer not null default 0 check (contact_count >= 0);

-- Score de popularite : proxy vues + 5 x contacts WhatsApp.
-- Ce n'est PAS un nombre de ventes : le site n'a pas de checkout.
-- Colonne generee stockee ; si la syntaxe GENERATED pose probleme
-- lors d'une relecture, la remplacer par une colonne simple
-- popularity_score integer + commentaire, recalculee par le code.
do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'listings'
      and column_name = 'popularity_score'
  ) then
    alter table public.listings
      add column popularity_score integer
      generated always as (view_count + 5 * contact_count) stored;
  end if;
end $$;

comment on column public.listings.subcategory is
  'Sous-categorie dans la taxonomie (ex. Vehicles > Cars). Voir TAXONOMY dans assets/app.js.';
comment on column public.listings.attributes is
  'Attributs propres a la categorie (marque, modele, annee, kilometrage, chambres, ...), en JSON. Aucune donnee d''identite.';
comment on column public.listings.seller_type is
  'Type de vendeur : private ou business.';
comment on column public.listings.verified_seller is
  'Vendeur verifie (decision manuelle uniquement). Ne garantit pas l''article.';
comment on column public.listings.latitude is
  'Latitude APPROXIMATE du centre de quartier / ville. Jamais l''adresse precise du vendeur.';
comment on column public.listings.longitude is
  'Longitude APPROXIMATE du centre de quartier / ville. Jamais l''adresse precise du vendeur.';
comment on column public.listings.view_count is
  'Compteur de vues de la fiche. Proxy de popularite, pas des ventes.';
comment on column public.listings.contact_count is
  'Compteur de clics WhatsApp. Proxy de popularite, pas des ventes.';
comment on column public.listings.popularity_score is
  'Score de popularite genere : view_count + 5 * contact_count. Proxy uniquement, pas des ventes (pas de checkout).';

-- ---------- sellers : niveaux de verification ----------

alter table public.sellers
  add column if not exists verification_level text
    check (verification_level is null or verification_level in ('none', 'phone', 'ghana_card_manual', 'phone_and_ghana_card'))
    default 'none',
  add column if not exists phone_verified boolean not null default false;

comment on column public.sellers.verification_level is
  'Niveau de verification : none, phone (OTP, non implemente), ghana_card_manual (demande manuelle uniquement, sans numero ni image stockes), phone_and_ghana_card. INTERDIT de stocker un numero de carte ou une image de piece d''identite.';
comment on column public.sellers.phone_verified is
  'Telephone verifie par OTP. Non implemente au lancement.';

-- ---------- ghana_geo : coordonnees APPROXIMATE ----------

alter table public.ghana_geo
  add column if not exists latitude numeric(10, 7),
  add column if not exists longitude numeric(10, 7);

comment on column public.ghana_geo.latitude is
  'Latitude APPROXIMATE du centre de quartier / ville. Jamais une adresse precise.';
comment on column public.ghana_geo.longitude is
  'Longitude APPROXIMATE du centre de quartier / ville. Jamais une adresse precise.';

-- ---------- Graines geo : nouvelles lignes (16 regions) ----------
-- Les lignes existantes de 0001 sont conservees. Les villes /
-- quartiers ci-dessous completent le referentiel ; les villes sans
-- quartier renseigne ont neighbourhood = '' (niveau ville seule).

insert into public.ghana_geo (region, city, neighbourhood, latitude, longitude) values
  ('Greater Accra', 'Accra', 'Cantonments', 5.585, -0.176),
  ('Greater Accra', 'Accra', 'Spintex', 5.627, -0.090),
  ('Greater Accra', 'Accra', 'Lapaz', 5.598, -0.233),
  ('Greater Accra', 'Tema', 'Tema Community 1', 5.669, -0.016),
  ('Greater Accra', 'Tema', 'Tema Community 25', 5.669, -0.016),
  ('Greater Accra', 'Tema', 'Sakumono', 5.625, -0.030),
  ('Greater Accra', 'Tema', 'Ashaiman', 5.691, -0.035),
  ('Ashanti', 'Kumasi', 'Manhyia', 6.700, -1.610),
  ('Ashanti', 'Kumasi', 'Kwadaso', 6.690, -1.660),
  ('Ashanti', 'Obuasi', '', 6.200, -1.680),
  ('Ashanti', 'Obuasi', 'Obuasi Central', 6.200, -1.680),
  ('Ashanti', 'Obuasi', 'Tutuka', 6.200, -1.680),
  ('Western', 'Takoradi', '', 4.900, -1.760),
  ('Western', 'Takoradi', 'Market Circle', 4.900, -1.760),
  ('Western', 'Takoradi', 'Anaji', 4.900, -1.760),
  ('Western', 'Takoradi', 'Effia', 4.900, -1.760),
  ('Western', 'Sekondi', '', 4.940, -1.710),
  ('Western', 'Sekondi', 'Sekondi Central', 4.940, -1.710),
  ('Western', 'Sekondi', 'Ketan', 4.940, -1.710),
  ('Central', 'Kasoa', '', 5.530, -0.420),
  ('Eastern', 'Nkawkaw', '', 6.090, -0.260),
  ('Northern', 'Yendi', '', 9.400, -0.840),
  ('Volta', 'Hohoe', '', 6.600, 0.470),
  ('Bono', 'Berekum', '', 7.340, -2.330),
  ('Bono East', 'Techiman', '', 7.590, -1.940),
  ('Ahafo', 'Goaso', '', 6.800, -2.520),
  ('Savannah', 'Damongo', '', 9.080, -1.820),
  ('North East', 'Nalerigu', '', 10.350, -0.370),
  ('Upper East', 'Bolgatanga', '', 10.790, -0.850),
  ('Upper West', 'Wa', '', 10.060, -2.510),
  ('Oti', 'Dambai', '', 8.070, 0.180),
  ('Western North', 'Sefwi Wiawso', '', 6.210, -2.490)
on conflict (region, city, neighbourhood) do nothing;

-- ---------- Centroïdes APPROXIMATE des lignes existantes (0001) ----------
-- Quartier d'abord (nom de quartier), puis ville (ligne ''), puis
-- capitale regionale. Valeurs fixes : rejouer est sans effet.

update public.ghana_geo set latitude = 5.555, longitude = -0.178 where neighbourhood = 'Osu';
update public.ghana_geo set latitude = 5.635, longitude = -0.153 where neighbourhood = 'East Legon';
update public.ghana_geo set latitude = 5.683, longitude = -0.166 where neighbourhood = 'Madina';
update public.ghana_geo set latitude = 5.704, longitude = -0.164 where neighbourhood = 'Adenta';
update public.ghana_geo set latitude = 5.571, longitude = -0.171 where neighbourhood = 'Labone';
update public.ghana_geo set latitude = 5.540, longitude = -0.240 where neighbourhood = 'Dansoman';
update public.ghana_geo set latitude = 5.615, longitude = -0.227 where neighbourhood = 'Achimota';
update public.ghana_geo set latitude = 6.670, longitude = -1.610 where neighbourhood = 'Asokwa';
update public.ghana_geo set latitude = 6.690, longitude = -1.620 where neighbourhood = 'Adum';
update public.ghana_geo set latitude = 6.700, longitude = -1.630 where neighbourhood = 'Bantama';
update public.ghana_geo set latitude = 6.660, longitude = -1.600 where neighbourhood = 'Ahodwo';
update public.ghana_geo set latitude = 6.660, longitude = -1.650 where neighbourhood = 'Santasi';
update public.ghana_geo set latitude = 6.710, longitude = -1.610 where neighbourhood = 'Tafo';

update public.ghana_geo set latitude = 5.604, longitude = -0.187 where city = 'Accra' and neighbourhood = '';
update public.ghana_geo set latitude = 5.669, longitude = -0.016 where city = 'Tema' and neighbourhood = '';
update public.ghana_geo set latitude = 6.688, longitude = -1.624 where city = 'Kumasi' and neighbourhood = '';
update public.ghana_geo set latitude = 4.900, longitude = -1.760 where city = 'Sekondi-Takoradi' and neighbourhood = '';
update public.ghana_geo set latitude = 5.100, longitude = -1.250 where city = 'Cape Coast' and neighbourhood = '';
update public.ghana_geo set latitude = 6.090, longitude = -0.260 where city = 'Koforidua' and neighbourhood = '';
update public.ghana_geo set latitude = 6.600, longitude = 0.470 where city = 'Ho' and neighbourhood = '';
update public.ghana_geo set latitude = 9.400, longitude = -0.840 where city = 'Tamale' and neighbourhood = '';
update public.ghana_geo set latitude = 10.790, longitude = -0.850 where city = 'Bolgatanga' and neighbourhood = '';
update public.ghana_geo set latitude = 10.060, longitude = -2.510 where city = 'Wa' and neighbourhood = '';
update public.ghana_geo set latitude = 7.340, longitude = -2.330 where city = 'Sunyani' and neighbourhood = '';
update public.ghana_geo set latitude = 7.590, longitude = -1.940 where city = 'Techiman' and neighbourhood = '';
update public.ghana_geo set latitude = 6.800, longitude = -2.520 where city = 'Goaso' and neighbourhood = '';
update public.ghana_geo set latitude = 9.080, longitude = -1.820 where city = 'Damongo' and neighbourhood = '';
update public.ghana_geo set latitude = 10.350, longitude = -0.370 where city = 'Nalerigu' and neighbourhood = '';
update public.ghana_geo set latitude = 8.070, longitude = 0.180 where city = 'Dambai' and neighbourhood = '';
update public.ghana_geo set latitude = 6.210, longitude = -2.490 where city = 'Sefwi Wiawso' and neighbourhood = '';

-- ---------- Index ----------

create index if not exists listings_category_subcategory_idx
  on public.listings (category, subcategory);
create index if not exists listings_price_ghs_idx
  on public.listings (price_ghs);
create index if not exists listings_popularity_idx
  on public.listings (view_count, contact_count);
create index if not exists listings_lat_lon_idx
  on public.listings (latitude, longitude);
create index if not exists listings_verified_seller_idx
  on public.listings (verified_seller);
create index if not exists listings_seller_type_idx
  on public.listings (seller_type);

-- RLS inchangee (0001) : aucune nouvelle politique requise, les
-- nouvelles colonnes heritent des politiques existantes sur
-- listings / sellers / ghana_geo. Le trigger de limite de 5
-- annonces actives n'est pas touche.
