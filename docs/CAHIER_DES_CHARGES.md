# Cahier des charges — Annonces Ghana

**Projet :** Annonces Ghana — petites annonces classées au Ghana (Accra / Kumasi d'abord).
**État :** spécification + backend écrits localement. **Rien n'est appliqué, déployé, testé en direct, ni mis en ligne.** Aucun compte n'a été créé pour ce projet (voir § 9, étapes manuelles restantes).
**Date :** 7 décembre 2026.
**Portée de ce document :** vision, périmètre, parcours utilisateurs, modèle de données, économie du sponsoring, risques, déploiement par étapes, décisions prises par défaut, et ce qui reste manuel.

Ce projet est **séparé** de Business OS, de Saveurs d'Accra et d'Ooheat. Il ne réutilise ni leurs dossiers, ni le projet Supabase « business-os », ni leur modèle économique. Le seul réemploi est technique et documenté : les mathématiques, la vérification de signature et l'idempotence du brouillon `marketplace-sponsoring-paystack` (voir § 5.4).

---

## 1. Vision

Une plateforme de petites annonces simple, pensée pour le téléphone, où un vendeur au Ghana publie une annonce en quelques minutes, et où un acheteur le contacte directement sur WhatsApp ou par messagerie interne, pour conclure en main propre. Pas de panier, pas de paiement d'achat en ligne, pas de livraison organisée par la plateforme.

La plateforme ne gagne de l'argent que sur le **sponsoring** : le vendeur paie pour être plus visible, sur la plateforme (interne) ou en publicité externe (Google / Meta). Le vendeur ne paie rien pour publier ses 5 premières annonces actives.

**Principes directeurs**

1. **Simplicité d'abord** : publier, chercher par zone, contacter sur WhatsApp ou par messagerie interne. Rien d'autre au lancement.
2. **La plateforme ne touche jamais l'argent des acheteurs** : l'achat se paie en main propre, hors plateforme. La plateforme n'encaisse que les packs de sponsoring, avec son propre compte Paystack.
3. **Pas de données d'exemple présentées comme réelles** : aucune annonce, aucun vendeur, aucun numéro inventé.
4. **Pas de pièce d'identité stockée** : la vérification Ghana Card est manuelle et ne stocke que la décision (voir § 4.4).
5. **Rien n'est annoncé comme terminé sans test en direct** : à ce jour, le schéma et les fonctions existent en fichiers locaux uniquement.

---

## 2. Périmètre

### 2.1 Dans le périmètre (IN)

| Fonction | Description |
|---|---|
| Comptes vendeurs | Inscription / connexion (Supabase Auth). Un vendeur = une ligne `sellers` liée à son compte. |
| Annonces gratuites | Jusqu'à **5 annonces actives** par vendeur, gratuites. Au-delà, blocage par la base de données (voir § 5.2). |
| Recherche et filtres géo | Filtre par région, ville, quartier (`ghana_geo`), catégorie, prix, état. |
| Filtrage détaillé | Mot-clé, catégorie + sous-catégorie, prix min/max, état, marque, attributs dynamiques propres à chaque catégorie (voir § 2.2), type de vendeur, vérifiés uniquement, mis en avant uniquement, date de publication. Filtres partageables par hash URL, pastilles actives cliquables, pagination « Load more » par 12. |
| Proximité | Bouton « Near me » (géolocalisation avec permission explicite, repli sur le quartier sélectionné), rayons 5/10/25/50/100 km, tri par distance. Distances approximatives depuis des centroïdes de quartier/ville, jamais une adresse précise. |
| Popularité (proxy) | Compteurs vues + contacts WhatsApp, score = vues + 5 × contacts, badge « Popular » dès 50. Ce n'est pas un nombre de ventes : le site n'a pas de checkout (voir § 2.2). |
| Contact WhatsApp | Bouton / lien WhatsApp pré-rempli vers le numéro du vendeur, annonce par annonce. La conversation a lieu hors plateforme. |
| Messagerie instantanée | En plus de WhatsApp, pas à la place : conversations par annonce, texte seul, blocage / signalement, règles de sécurité affichées dans chaque fil. **Démo uniquement** à ce jour (messages stockés dans ce navigateur, `localStorage`) ; la vraie messagerie entre deux téléphones exige un nouveau projet Supabase, la migration `0003_messages.sql` appliquée après 0001 + 0002 et l'authentification connectée (voir `docs/BENADEAL_MODEL_ADAPTATION.md`). Aucune pièce jointe, aucun « lu » inventé, aucune réponse de vendeur inventée. |
| Sponsoring interne | Packs payants qui mettent une annonce en avant (`is_featured`) et/ou l'épinglent (`is_pinned`) pendant la durée du pack. Prix **à confirmer** (voir § 6). |
| Sponsoring externe | Packs payants dont 95 % du montant brut part en budget publicitaire externe (Google / Meta) et 5 % revient à la plateforme. Pack Découverte confirmé : **100 GHS**. |
| Paiement des packs | Paystack Ghana : MTN MoMo, Telecel Cash, cartes. Compte Paystack de la **plateforme** (voir § 9). |
| Vérification vendeur (optionnelle) | Demande manuelle « Ghana Card » : le vendeur demande, un humain examine hors base, seule la décision est stockée. |
| Catalogue public | Lecture publique des annonces actives uniquement. Les annonces vendues / expirées ne sont pas visibles publiquement. |

### 2.2 Filtrage, proximité et popularité

**Structure fonctionnelle observée publiquement (résumé, sans contenu protégé).**
Les grands sites d'annonces présentent généralement : des facettes de
filtres dans un panneau latéral (catégorie, prix min/max, attributs
propres à chaque catégorie) ; des tris (plus récent, prix croissant /
décroissant, plus populaire) ; une pagination ou un chargement
progressif ; des badges pour les vendeurs vérifiés et les annonces
mises en avant ; et un filtrage géographique par zone. Annonces Ghana
reprend uniquement cette structure fonctionnelle publique — aucun
texte, aucune image, aucun logo et aucune annonce d'un autre site
n'est copié. Les ajouts propres au projet sont : la proximité par
rayons avec centroïdes approximatifs, les attributs dynamiques par
sous-catégorie, et la popularité calculée sur vues + contacts
WhatsApp, étiquetée comme proxy et non comme ventes.

**Taxonomie.** 13 catégories, chacune avec ses sous-catégories et ses
attributs (`TAXONOMY` dans `assets/app.js`, miroir SQL dans la
migration 0002) : Vehicles (marque, modèle, année 1990–2027,
kilométrage, carburant, transmission, carrosserie, immatriculé),
Property (type, chambres, salles de bain, meublé), Phones & Tablets
(marque, modèle, stockage, RAM, SIM), Electronics, Home & Furniture
(matériau), Fashion, Beauty & Health, Jobs (type de poste, sans
salaire inventé), Services, Animals (race, âge, vacciné),
Agriculture & Food, Sports & Leisure, Other (aucun attribut). Les
attributs affichés dépendent de la catégorie / sous-catégorie
choisie ; la marque et le modèle sont filtrables quand ils sont
présents. Les 9 anciennes catégories sont mappées vers la nouvelle
taxonomie dans le code (`LEGACY_CATEGORY_MAP`).

**Proximité.** Les 16 régions sont couvertes, avec quartiers pour
Accra, Tema, Kumasi, Obuasi, Takoradi et Sekondi, et villes seules
ailleurs. Chaque annonce a pour centroïde celui de son quartier si
connu, sinon de sa ville, sinon de la capitale régionale. Les
coordonnées sont étiquetées APPROXIMATE partout (code, SQL, UI) :
ce sont des centres de quartier/ville, jamais l'adresse précise d'un
vendeur, qui n'est jamais stockée. La géolocalisation exige la
permission explicite de l'utilisateur ; en cas de refus ou
d'indisponibilité, un message clair s'affiche et le quartier
sélectionné sert de repli.

**Popularité.** Score = vues de la fiche + 5 × contacts WhatsApp
(clics sur le lien), seuil « Popular » à 50, tri « Most popular
(views + WhatsApp contacts — not sales, this site has no checkout) ».
Les compteurs des annonces d'exemple sont des compteurs démo
explicites (« demo counts, not real sales »). La popularité est un
proxy de l'intérêt, pas une mesure de ventes : le site ne sait pas
si une vente a eu lieu, puisqu'il n'y a ni panier ni checkout.

### 2.3 Hors périmètre (OUT) — explicitement exclu

- **Aucun panier**, aucune commande, aucun paiement d'achat en ligne.
- **Aucune livraison / logistique** : pas de coursiers, pas de stock, pas de suivi de colis. Remise en main propre, organisée entre acheteur et vendeur.
- **Aucun paiement acheteur → vendeur via la plateforme** : pas de détention d'argent d'acheteurs, pas de reversement aux vendeurs.
- **Aucune application native** au lancement (le frontend parallèle est une application web).
- **Aucune création automatique de campagne publicitaire réelle** : la fonction publicitaire est une ébauche (stub) qui ne dépense rien (voir § 5.4).
- **Aucun stockage de pièce d'identité** : pas de numéro de carte, pas de photo / scan de carte dans la base (voir § 4.4).
- **Aucune messagerie réelle entre deux téléphones** au lancement : la messagerie du site est une démo dans ce navigateur uniquement (voir § 2.1). La vraie messagerie exige Supabase + authentification, non connectés à ce jour.

---

## 3. Parcours utilisateurs

### 3.1 Vendeur — publier et vendre

1. Crée son compte, puis son profil vendeur (nom affiché, téléphone WhatsApp facultatif, zone).
2. Publie une annonce : titre, description, prix en GHS, catégorie, région / ville / quartier, état. Elle devient `active` et visible publiquement.
3. S'il a déjà 5 annonces actives, la 6e est **refusée par la base** (exception explicite). Il doit d'abord marquer une annonce `sold` ou la laisser expirer.
4. Reçoit les acheteurs sur WhatsApp (lien pré-rempli avec le titre de l'annonce) ou par messagerie interne (démo navigateur uniquement à ce jour). Il négocie et conclut en main propre, hors plateforme.
5. Marque l'annonce `sold` quand elle est vendue, ou elle passe `expired` quand sa durée de vie se termine (règle d'expiration à définir au lancement — voir § 8, décisions par défaut).

### 3.2 Acheteur — chercher et contacter

1. Parcourt les annonces actives, filtre par zone (région → ville → quartier), catégorie, prix.
2. Ouvre une annonce, voit le prix, la zone et le vendeur.
3. Tape sur le contact WhatsApp : le message pré-rempli mentionne l'annonce. La suite se passe sur WhatsApp et en main propre. Il peut aussi écrire par messagerie interne (démo navigateur uniquement à ce jour, en plus de WhatsApp).
4. Aucun compte n'est exigé pour consulter les annonces actives.

### 3.3 Vendeur — acheter un pack de sponsoring

1. Depuis son annonce active (ou son tableau de bord), choisit un pack : interne ou externe.
2. Le frontend appelle `paystack-initialize` (authentifié). La fonction vérifie la propriété, le pack et son prix, crée la transaction `pending`, puis renvoie l'URL de checkout Paystack.
3. Le vendeur paie en MoMo / carte sur Paystack.
4. Le webhook Paystack vérifie la signature, re-vérifie la transaction auprès de Paystack, contrôle la cohérence, puis passe la transaction en `success`.
5. **Interne** : l'annonce est mise en avant / épinglée jusqu'à la fin de la durée du pack. **Externe** : la demande de campagne est mise en file d'attente (stub — aucune campagne réelle créée).
6. Le frontend **ne fait jamais confiance au seul retour du checkout** : il relit la ligne `sponsorship_transactions` pour afficher « pack actif ».

### 3.4 Vendeur — demander la vérification Ghana Card

1. Le vendeur dépose une demande de vérification (`verification_requests`, statut `pending`).
2. Hors plateforme, par un canal séparé décidé par l'équipe, il présente sa carte Ghana Card à un humain qui l'examine.
3. L'examinateur enregistre uniquement la décision : `approved` ou `rejected`, avec une note éventuelle et la date d'examen. **Aucun numéro de carte, aucune image n'est stockée.**
4. Si la demande est approuvée, le profil vendeur passe à `verified` (mise à jour manuelle / administrative, hors de ce schéma — à outiller dans l'administration).
5. Une seule demande en attente par vendeur est possible (contrainte d'unicité partielle en base).

---

## 4. Modèle de données

Schéma complet : `supabase/migrations/0001_annonces_ghana.sql` puis la migration additive `supabase/migrations/0002_filtering_proximity_popularity.sql` (sous-catégories, attributs, coordonnées approximatives, compteurs de popularité, niveaux de vérification ; ne touche pas au trigger limite 5). Résumé :

| Table | Rôle | Points clés |
|---|---|---|
| `sellers` | Profil vendeur | `user_id` (compte Auth, unique), `display_name`, `whatsapp_phone` (chiffres uniquement, 7–15 chiffres, facultatif), `region` / `city` / `neighbourhood`, `verification_status` (`unverified` / `pending` / `verified` / `rejected`), `verified_at`. Migration 0002 : `verification_level` (`none` / `phone` / `ghana_card_manual` / `phone_and_ghana_card`) et `phone_verified` (voir § 4.4). |
| `listings` | Annonces | `seller_id`, `title`, `description`, `price_ghs` (GHS, ≥ 0), `currency` = `GHS`, `category`, `region` / `city` / `neighbourhood`, `condition` (texte libre), `status` (`active` / `sold` / `expired`), `is_featured` / `featured_until`, `is_pinned` / `pin_until`. Migration 0002 : `subcategory`, `attributes` (jsonb, défaut `{}`), `seller_type` (`private` / `business`), `verified_seller`, `latitude` / `longitude` (approximatives, centroïde quartier/ville), `view_count` / `contact_count` (≥ 0) et `popularity_score` (généré : vues + 5 × contacts, proxy, pas des ventes). |
| `sponsorship_packs` | Packs vendables | `sponsorship_type` (`internal` / `external`), `pack_type` (unique), `price_ghs` (NULL = prix à confirmer, invendable), `duration_days`, `listing_effect` (effet interne : `featured` / `pinned` / `featured_and_pinned`), `is_active`. |
| `sponsorship_transactions` | Paiements de packs | `seller_id`, `listing_id` (nullable), `sponsorship_type`, `pack_type`, montants (voir § 6), `paystack_reference` (unique), `paystack_fee_ghs`, `channel`, `status` (`pending` / `success` / `failed`), `ad_campaign_status`, `metadata` (JSON). Écriture réservée aux Edge Functions (service_role). |
| `verification_requests` | Demandes de vérification | `seller_id`, `status` (`pending` / `approved` / `rejected`), `requested_at`, `reviewed_at`, `reviewer_note`. **Aucune colonne de numéro de carte, aucune colonne d'image** — un commentaire SQL l'interdit explicitement. |
| `ghana_geo` | Référentiel géo | `region`, `city`, `neighbourhood` (`''` = pas de niveau quartier). Graines : les 16 régions du Ghana avec leur capitale, quartiers d'Accra et de Kumasi uniquement (voir § 4.3). Migration 0002 : `latitude` / `longitude` approximatives (centroïdes) et graines complétées pour les 16 régions (quartiers d'Accra, Tema, Kumasi, Obuasi, Takoradi, Sekondi ; villes seules ailleurs). |

### 4.1 Règles imposées par la base (pas seulement par le frontend)

- **Maximum 5 annonces actives par vendeur** : trigger `BEFORE INSERT OR UPDATE` qui lève une exception sur la 6e annonce active ou sur une réactivation au-delà de 5. Fonction utilitaire `count_active_listings(seller_id)` pour l'affichage.
- **RLS activée sur chaque table** : lecture publique des annonces actives uniquement ; vendeurs et demandes lisibles / modifiables par leur propriétaire uniquement ; aucune écriture directe des utilisateurs sur `sponsorship_transactions` ; packs actifs lisibles publiquement ; `ghana_geo` lisible publiquement.
- **Horodatage** : trigger `updated_at` sur chaque table qui en possède un.
- **Partage interne / externe** : contrainte CHECK sur `sponsorship_transactions` (voir § 6).

### 4.2 Nommage : `seller_id` / `listing_id`

Le nouveau schéma utilise `seller_id` et `listing_id`. Le brouillon réutilisé utilisait `vendor_id` / `product_id`. Pour ne pas casser les métadonnées Paystack déjà émises sous les anciens noms, le webhook **accepte les deux orthographes** en lecture :

| Métadonnée reçue | Interprétation |
|---|---|
| `listing_id` ou `product_id` | `listing_id` |
| `seller_id` ou `vendor_id` | `seller_id` |

En cas de contradiction entre les métadonnées et la ligne `pending`, le paiement est bloqué. Les nouvelles écritures (fonction d'initialisation) utilisent uniquement `seller_id` / `listing_id`.

### 4.3 Référentiel géographique

- Les **16 régions** du Ghana sont insérées avec leur capitale régionale comme ville. Quartiers renseignés : Accra (Osu, East Legon, Madina, Adenta, Cantonments, Labone, Dansoman, Achimota, Spintex, Lapaz), Tema (Tema Community 1, Tema Community 25, Sakumono, Ashaiman), Kumasi (Asokwa, Adum, Bantama, Ahodwo, Santasi, Tafo, Manhyia, Kwadaso), Obuasi (Obuasi Central, Tutuka), Takoradi (Market Circle, Anaji, Effia) et Sekondi (Sekondi Central, Ketan). Les autres villes sont insérées seules, sans quartier inventé (Cape Coast, Kasoa, Koforidua, Nkawkaw, Tamale, Yendi, Ho, Hohoe, Sunyani, Berekum, Techiman, Goaso, Damongo, Nalerigu, Bolgatanga, Wa, Dambai, Sefwi Wiawso).
- **Moins de lignes, mais exactes** : ce référentiel doit être vérifié avec des habitants / sources locales avant le lancement, et complété ensuite, quartier par quartier, sans inventer de noms. Les coordonnées associées sont des centroïdes **approximatifs** (voir § 2.2).
- `neighbourhood = ''` signifie « pas de niveau quartier pour cette ligne » (ex. capitale régionale seule).

### 4.4 Vérification — critères en 3 niveaux

- **Niveau 1 — téléphone vérifié (OTP) : NON implémenté, à venir.** Le numéro du vendeur serait vérifié par un code à usage unique. Aucun OTP n'est envoyé ni vérifié à ce stade.
- **Niveau 2 — Ghana Card, vérification manuelle : demande uniquement.** Le vendeur demande, un humain examine la carte hors plateforme par un canal séparé, seule la décision est stockée (`verification_requests` + `verification_level = 'ghana_card_manual'`). **Aucun numéro de carte, aucune image n'est stocké** ; le statut reste « en attente » tant que l'examen n'est pas terminé.
- **Niveau 3 — ancienneté / activité : NON implémenté.** Âge du compte et activité sur la plateforme, à définir avant toute mise en place.
- Le filtre « vérifiés uniquement » n'affiche que les vendeurs dont la vérification a abouti. **Aucun badge « Vérifié » sur les annonces d'exemple.** « Vérifié » ne garantit pas l'article : il signale seulement qu'un vendeur a passé un contrôle manuel, et l'acheteur doit toujours rencontrer le vendeur et vérifier l'article en personne.

### 4.5 Vérification Ghana Card — garde-fous

- La vérification est **manuelle et optionnelle**. Un vendeur non vérifié peut publier ; le badge « vérifié » est un signal de confiance, pas une obligation au lancement.
- **Jamais stockés** : numéro de Ghana Card, photo, scan, ou toute donnée extraite d'une pièce d'identité. Le commentaire SQL sur `verification_requests` l'interdit formellement. Si un besoin futur exigeait de conserver une preuve, il faudrait une décision explicite, un chiffrement et une base légale — ce n'est pas prévu ici.
- Risque de fraude à la vérification (fausse carte présentée hors plateforme) : traité au § 7.

---

## 5. Architecture technique

### 5.1 Vue d'ensemble

- **Base de données + authentification + Edge Functions** : Supabase (NOUVEAU projet à créer — voir § 9). Rien n'est appliqué dans le projet « business-os » existant.
- **Frontend** : construit en parallèle dans le même dossier (`index.html`, `assets/`), hors de la portée de ce backend. Il ne contient aucune clé secrète et appelle les Edge Functions + l'API Supabase avec la clé publique (anon).
- **Paiements** : Paystack (compte de la plateforme), via deux Edge Functions Deno (voir § 5.3).
- **Publicité externe** : aucune intégration réelle au lancement — stub uniquement (voir § 5.4).

### 5.2 Fichiers livrés (backend + spécification)

```
annonces-ghana/
├── supabase/
│   ├── migrations/0001_annonces_ghana.sql
│   ├── migrations/0002_filtering_proximity_popularity.sql
│   ├── functions/
│   │   ├── paystack-webhook/index.ts
│   │   └── paystack-initialize/index.ts
│   ├── config.toml
│   └── .env.example            (noms de variables uniquement, aucune valeur)
└── docs/
    ├── CAHIER_DES_CHARGES.md   (ce document)
    └── PAYSTACK_SUPABASE_SETUP.md
```

Aucun autre fichier backend n'est créé ici. En particulier, `index.html`, `assets/` et `README.md` appartiennent au frontend parallèle et n'ont pas été touchés.

### 5.3 Edge Functions (Deno, WebCrypto — pas de module Node `crypto`)

**`paystack-initialize`** (JWT requis, `verify_jwt = true`).
Valide l'appelant et sa propriété du vendeur / de l'annonce, vérifie la configuration serveur **avant** toute insertion (secret manquant → 503, aucune ligne créée), refuse les packs sans prix (409) ou inactifs, crée la transaction `pending` avec le partage déjà calculé en pesewas, appelle `POST https://api.paystack.co/transaction/initialize`, et renvoie `authorization_url` + `reference`. En cas d'échec Paystack, la ligne est marquée `failed`.

**`paystack-webhook`** (JWT désactivé, `verify_jwt = false` — Paystack n'envoie pas de JWT).
Ordre strict, vérifié avant de faire confiance : corps brut → signature HMAC-SHA512 → événement → re-vérification serveur-à-serveur auprès de Paystack → ligne `pending` → cohérence pack / prix / montant / métadonnées → passage `pending → success` en une mise à jour conditionnée (idempotence : les renvois Paystack donnent `already_processed`) → effets de bord. `charge.failed` marque la ligne `failed`.

### 5.4 Publicité externe : ce qui est vrai, ce qui est une ébauche

La fonction `lancerCampagnePublicitaireExterne()` est une **ébauche (stub)** : elle journalise l'intention et met `ad_campaign_status = 'stub_queued'`. **Aucune campagne n'est créée, aucun GHS n'est dépensé, aucun appel n'est fait à Google ou Meta.**

Un vrai lancement automatique exigerait, dans une étape séparée et validée : compte Google Ads et/ou Meta + facturation active, accès API / jeton développeur approuvé, OAuth2, création campagne → groupe d'annonces → annonce, ciblage Accra / Kumasi, puis examen des annonces par la régie (délai, refus possibles). Il n'existe pas d'API qui transforme 95 GHS en campagne instantanée, et un budget de 95 GHS est petit : dépense étalée, pas de garantie de dépense exacte ni immédiate. Recommandation : file d'attente + validation manuelle de la première campagne avant toute automatisation.

---

## 6. Économie du sponsoring

### 6.1 Le partage, défini une fois, garanti en base

| Type | Commission plateforme | Budget publicité | Contrainte SQL |
|---|---|---|---|
| **Interne** | 100 % du montant (`commission_fee = amount_ghs`) | 0 (`amount_ads_budget = 0`) | CHECK : interne ⇒ commission = montant et budget = 0 |
| **Externe** | 5 % du montant brut | 95 % du montant brut | CHECK : externe ⇒ commission + budget = montant |

Exemple vérifié (Pack Découverte) : **100,00 GHS → commission 5,00 GHS + budget pub 95,00 GHS.**
Calcul en **pesewas entiers** dans les fonctions (10 000 pesewas → 500 + 9 500), jamais en flottants.

### 6.2 Les frais Paystack ne sont PAS dans le partage

Le partage 5 % / 95 % est calculé sur le **montant brut payé**. Paystack prélève ses propres frais avant reversement : le budget réellement disponible pour la publicité sera donc **inférieur à 95 GHS**. Les frais renvoyés par Paystack sont stockés dans `paystack_fee_ghs` pour décider ensuite si le budget pub doit être « brut − commission − frais Paystack ». **Décision à prendre avant la première campagne réelle** : ne pas promettre 95 GHS de publicité dépensée tant que cette règle n'est pas tranchée et écrite.

### 6.3 Packs et prix

| Pack | Type | Prix | Durée | État |
|---|---|---|---|---|
| `decouverte` | Externe | **100,00 GHS (confirmé)** | 7 jours (fenêtre indicative de campagne) | Actif, vendable |
| `mise-en-avant` | Interne | **NULL — prix à confirmer** | 7 jours de mise en avant | Actif mais **invendable** tant que le prix est NULL |
| `epingle` | Interne | **NULL — prix à confirmer** | 7 jours d'épinglage | Actif mais **invendable** tant que le prix est NULL |

Règle dure : **un pack sans prix ne peut pas être vendu.** L'initialisation renvoie 409 et le webhook bloque tout paiement dont le pack n'a pas de prix. Fixer les prix internes est un prérequis au lancement du sponsoring interne — ils ne doivent pas être inventés ici.

Les prix des packs internes, les autres packs externes éventuels, et la tarification au-delà du lancement sont **à étudier par marché** (pouvoir d'achat des vendeurs d'Accra / Kumasi, prix des alternatives, coût réel d'acquisition). Aucun autre prix n'est affirmé dans ce document.

### 6.4 Revenus attendus — à ne pas surestimer

Au lancement, le seul revenu est la commission de 5 % sur les packs externes + 100 % des packs internes (service de visibilité). Avec un pack à 100 GHS, la commission externe est de 5 GHS : il faut un volume important de packs pour un revenu significatif. Ne pas présenter le sponsoring externe comme une source de marge : 95 % repart en publicité, et les frais Paystack réduisent encore le net. Le modèle doit être validé par des ventes réelles de packs, pas par des projections.

---

## 7. Risques

| Risque | Conséquence | Atténuation prévue / à prévoir |
|---|---|---|
| Fausses annonces (produit inexistant, prix d'appel) | Perte de confiance, acheteurs lésés | Modération / signalement (à construire), limite de 5 annonces, vérification vendeur optionnelle, pas de paiement en ligne = pas de vol d'argent via la plateforme. |
| Arnaques WhatsApp (faux vendeur, avance demandée, lien frauduleux) | Acheteurs escroqués hors plateforme | Message de prudence visible sur chaque annonce (« ne payez jamais d'avance, rencontrez-vous en lieu public, vérifiez le produit » — texte à rédiger), jamais de demande d'avance promue par la plateforme, signalement des numéros suspects. La plateforme ne peut pas empêcher une arnaque WhatsApp : il faut le dire honnêtement. |
| Approbation des annonces publicitaires (Google / Meta) | Campagne refusée ou retardée, budget non dépensé | Ne jamais promettre une diffusion immédiate ; validation manuelle des premières campagnes ; `ad_campaign_status` suit l'état (`blocked`, `failed`) ; remboursement / report à définir si une campagne payée ne peut pas diffuser. |
| Frais Paystack | Budget pub réel < 95 GHS, marge nette < 5 GHS | Stocker `paystack_fee_ghs`, trancher la règle « budget = brut − commission − frais » avant la première campagne (voir § 6.2), afficher les frais dans le suivi interne. |
| Fraude à la vérification (fausse carte Ghana Card) | Faux badge « vérifié » | Examen humain uniquement, aucune automatisation de la vérification, révocation du statut en cas de doute (`rejected`), journalisation de la décision. Ne jamais stocker la pièce. |
| Comptes vendeurs multiples / contournement de la limite de 5 | Spam d'annonces | Limite appliquée en base par vendeur ; détection de doublons (même téléphone, mêmes photos) à prévoir en modération ; ne pas sur-promettre : la limite freine, elle n'empêche pas un acteur déterminé de créer plusieurs comptes. |
| Numéros WhatsApp exposés publiquement | Spam / harcèlement des vendeurs | Numéro affiché uniquement via le lien de contact de l'annonce (pas d'annuaire de numéros), possibilité pour le vendeur de retirer / changer son numéro, signalement. |
| Dépendance à un seul prestataire de paiement | Panne ou changement de Paystack | Code d'initialisation / webhook isolé dans deux fonctions, montants et statuts en base indépendants de Paystack ; un second prestataire exigerait un nouvel adaptateur, non prévu au lancement. |
| Données géo inexactes | Filtres trompeurs | Référentiel minimal et vérifié (voir § 4.3), complété progressivement avec des sources locales. |
| Géolocalisation approximative | Distance affichée fausse de plusieurs kilomètres, acheteur déçu ou déplacement inutile | Centroïdes de quartier/ville uniquement, étiquette « approximate » partout, jamais d'adresse précise stockée, permission explicite, repli sur le quartier sélectionné, message clair en cas de refus. Ne jamais présenter une distance comme exacte. |
| Popularité lue comme des ventes | Confiance trompée (« article le plus vendu ») alors qu'aucune vente n'est mesurée | Libellé exact partout : vues + contacts WhatsApp, « not sales, this site has no checkout », compteurs démo étiquetés, jamais le mot « ventes » pour la popularité. |

---

## 8. Décisions prises par défaut (à confirmer ou à modifier explicitement)

Ces décisions ont été prises pour que le backend soit cohérent sans poser de questions. Chacune peut être modifiée ; aucune ne doit être devinée comme « validée par Frederico ».

1. **Nouveau projet Supabase**, séparé de « business-os ». Aucune table Business OS n'est réutilisée.
2. **Nommage `seller_id` / `listing_id`**, avec acceptation des anciennes orthographes en lecture dans le webhook.
3. **Téléphone WhatsApp en chiffres uniquement** (7–15 chiffres, sans `+` ni espaces). Le lien `wa.me` est construit par le frontend.
4. **5 annonces actives gratuites maximum**, limite appliquée par trigger en base.
5. **Pack externe Découverte à 100 GHS confirmé** ; packs internes à prix NULL (invendables) en attendant des prix décidés.
6. **Durée des packs internes : 7 jours** (mise en avant / épinglage). Durée du pack externe : 7 jours indicatifs, sans effet sur l'annonce.
7. **Frais Paystack hors partage**, stockés séparément, règle de budget net à trancher avant la première campagne réelle.
8. **Vérification Ghana Card manuelle, optionnelle, sans stockage de pièce.** Une seule demande en attente par vendeur.
9. **Pas d'expiration automatique des annonces dans ce schéma** : les statuts `sold` / `expired` existent, mais aucun job d'expiration n'est livré. La règle de durée de vie d'une annonce (ex. 30 jours puis `expired`) reste à décider et à implémenter.
10. **Aucune modération automatisée** dans ce backend : signalement et modération restent à construire côté frontend / administration.

---

## 9. Déploiement par étapes (rollout)

### Étape 0 — Décisions préalables (manuelles, avant tout déploiement)
- Créer le **nouveau projet Supabase** (voir `docs/PAYSTACK_SUPABASE_SETUP.md`).
- Créer le **compte Paystack de la plateforme** (mode test d'abord), avec ses coordonnées bancaires / pièces — **jamais créé automatiquement**, Frederico seul peut le faire.
- Fixer les **prix des packs internes** (sinon le sponsoring interne reste invendable, ce qui est acceptable au lancement).
- Trancher la règle du **budget pub net après frais Paystack** (§ 6.2) et la **durée de vie des annonces** (§ 8.9).
- Créer les comptes **Google Ads / Meta** uniquement si le sponsoring externe automatisé est voulu — **pas requis au lancement**, le stub suffit pour tester le paiement.

### Étape 1 — Backend (ce livrable)
Migration + 2 Edge Functions + configuration, appliquées dans le nouveau projet, puis testées en mode test Paystack (checklist dans `docs/PAYSTACK_SUPABASE_SETUP.md`). Critères : 100 GHS → 5,00 / 95,00, `stub_queued`, rejeu du webhook = `already_processed`, 6e annonce bloquée.

### Étape 2 — Lancement Accra, annonces gratuites
Publication, recherche géo, contact WhatsApp. Pas de sponsoring payant tant que l'étape 1 n'est pas validée en direct. Premiers vendeurs réels (pas d'exemples présentés comme réels), retours terrain.

### Étape 3 — Sponsoring interne
Après fixation des prix internes : mise en avant / épinglage payants, vérifiés en direct (dates `featured_until` / `pin_until` correctes).

### Étape 4 — Sponsoring externe, manuel d'abord
Premières campagnes créées **manuellement** dans Google / Meta avec le budget collecté, avant toute automatisation. Validation de l'approbation des annonces, de la dépense réelle et du reporting. L'automatisation (remplacement du stub) est une étape séparée, avec ses propres accès et validations.

### Étape 5 — Kumasi, puis extension géo
Compléter `ghana_geo` ville par ville, avec vérification locale. Pas d'extension à d'autres pays dans ce cahier des charges.

---

## 10. Démo ou réel — état honnête

| Élément | État au 7 décembre 2026 |
|---|---|
| Schéma SQL, fonctions, configuration | Écrits localement, **non appliqués, non déployés, non testés en direct**. |
| Projet Supabase « Annonces Ghana » | **Non créé.** |
| Compte Paystack plateforme | **Non créé** (manuel, par Frederico). |
| Comptes Google Ads / Meta | **Non créés**, non requis au lancement. |
| Frontend | Construit en parallèle, hors de ce livrable. |
| Messagerie interne | **Démo navigateur uniquement** (site en ligne, commit `b250114`, vérifié le 7 déc. 2026). Migration `0003_messages.sql` : brouillon, non appliquée. Vraie messagerie : exige le nouveau projet Supabase + authentification. |
| Annonces / vendeurs | **Aucun.** Aucune donnée d'exemple dans ce backend. |
| Paiement de bout en bout | **Non testé.** Le test en mode test est décrit dans `docs/PAYSTACK_SUPABASE_SETUP.md`. |

**Étapes manuelles restantes (toutes à faire par un humain, aucune automatisée ici) :** créer le nouveau projet Supabase, appliquer la migration, définir les secrets des Edge Functions, déployer les fonctions, configurer l'URL du webhook dans Paystack, créer le compte Paystack de la plateforme, tester en mode test, fixer les prix internes, créer les comptes publicitaires si besoin. Détail pas à pas : `docs/PAYSTACK_SUPABASE_SETUP.md`.
