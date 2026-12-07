# Annonces Ghana — Marketplace d'annonces (Accra / Kumasi)

Site d'annonces **sans panier, sans paiement direct des produits, sans
livraison**. Le contact se fait directement sur WhatsApp avec un message
pré-rempli, pour une remise en main propre.

**État honnête : DÉMO PUBLIQUE + BACKEND PRÊT, NON CONNECTÉ.**
Le site vitrine fonctionne en local et (après création du projet
Cloudflare Pages, voir plus bas) en ligne, avec des données d'exemple
étiquetées. Aucun paiement réel, aucune campagne publicitaire réelle,
aucun compte vendeur réel, aucune vérification Ghana Card réelle
n'existe à ce stade. Voir « Ce qui est démo / ce qui est réel ».

## Site (anglais, langue du marché)

- `index.html` + `assets/styles.css` + `assets/app.js` : site statique,
  aucune étape de build, aucune dépendance externe, aucune image externe.
- Routes (hachage) : `#/` accueil + recherche/filtres,
  `#/listing/:id` fiche, `#/publish` publier, `#/my-listings` mes
  annonces, `#/sponsoring` sponsoring interne, `#/external-sponsoring`
  sponsoring externe + calculateur, `#/trust` confiance/vérification,
  `#/how-it-works`.
- Recherche : texte, catégorie, région > ville > quartier
  (Greater Accra, Ashanti, etc. ; Madina, Adenta, East Legon, Osu,
  Asokwa, Adum, Bantama…).
- WhatsApp : le bouton principal ouvre
  `wa.me/<téléphone du vendeur>?text=<titre, prix, référence, quartier>`.
  Le numéro vient **uniquement** du vendeur (formulaire de publication).
  Les annonces d'exemple n'ont **aucun numéro** : leur bouton WhatsApp
  est désactivé et expliqué.
- Formule gratuite : **5 annonces actives maximum** par vendeur
  (compteur visible, blocage clair à la 6e — dans l'interface démo
  ET par trigger SQL côté backend).
- Sponsoring interne : épinglage / mise en avant. Tous les prix sont
  affichés **« Price to confirm »** — aucun prix inventé n'est présenté
  comme définitif.
- Sponsoring externe : calculateur local en pesewas entiers :
  100 GHS = 10 000 pesewas → commission 5 % = 500 → budget pub 95 % =
  9 500. La fonction d'appel publicitaire est un **stub uniquement** :
  aucune campagne Google/Meta n'est créée.
- Confiance : demande de vérification avec statut « Pending manual
  verification ». **Aucun numéro de Ghana Card ni aucune image de pièce
  d'identité n'est collecté.** Le badge « Vérifié » n'apparaît sur
  aucun vendeur d'exemple et ne sera attribué qu'après vérification
  manuelle documentée.

## Backend prêt (non appliqué, non déployé)

- `supabase/migrations/0001_annonces_ghana.sql` : 6 tables
  (`sellers`, `listings`, `sponsorship_packs`,
  `sponsorship_transactions`, `verification_requests`, `ghana_geo`),
  RLS sur les 6, trigger limite 5, index, données géo du Ghana.
  Partage garanti par contrainte : interne = plateforme 100 %,
  externe = 5 % / 95 % sur le montant brut (les frais Paystack sont
  hors partage, stockés à part).
- `supabase/functions/paystack-webhook/index.ts` (Deno) : signature
  HMAC-SHA512 sur corps brut, re-vérification serveur-à-serveur
  Paystack, cohérence montant/pack/métadonnées, idempotence
  (`already_processed`), effets internes (featured/pinned) et stub
  externe. `verify_jwt = false` (voir `supabase/config.toml`).
- `supabase/functions/paystack-initialize/index.ts` (Deno, JWT requis) :
  crée la ligne `pending` puis appelle Paystack initialize. Aucune clé
  secrète dans le code.
- `supabase/.env.example` : noms des secrets uniquement, valeurs vides.
- Documentation (français) : `docs/CAHIER_DES_CHARGES.md` (fonctionnel
  + stratégique) et `docs/PAYSTACK_SUPABASE_SETUP.md` (étapes manuelles
  ordonnées + checklist de test).

## Décisions par défaut prises (modifiables, explicites)

- Nom du projet / repo : **annonces-ghana** (libre au moment de la
  création, aucun repo existant écrasé).
- Site statique sans build (déploiement Cloudflare Pages : répertoire
  racine, aucune commande de build), plutôt que FlutterFlow (fragile
  en automatisation navigateur) et plutôt que Next.js (pas besoin de
  serveur pour la vitrine démo).
- Nommage backend : `seller_id` / `listing_id` (le brouillon antérieur
  utilisait `vendor_id` / `product_id` ; le webhook accepte les deux
  orthographes en métadonnées, la ligne `pending` faisant foi).
- Seul le pack externe « Découverte » à 100 GHS est confirmé ; les
  packs internes ont un prix NULL (« to confirm ») et sont invendables
  tant que leur prix n'est pas fixé.
- Les frais Paystack ne sont pas déduits du budget pub dans le calcul
  affiché ; la règle nette (brut − commission − frais) reste à trancher
  avant la première campagne réelle.
- Aucun compte Paystack, Google Ads ou Meta Ads n'a été créé : ces
  comptes exigent pièce d'identité / banque / facturation et ne
  peuvent pas être créés automatiquement en sécurité.

## Ce qui est démo vs réel

| Réel / vérifié | Démo / non vérifié en direct |
|---|---|
| Code du site, SQL, Edge Functions (fichiers, relus) | Aucune base Supabase créée, SQL non appliqué |
| Serveur local : `/`, CSS, JS = HTTP 200 ; `splitBudgetPesewas(10000)` = `{500, 9500}` ; lien `wa.me` testé en Node avec un numéro de test | Parcours clic par clic dans un vrai navigateur : non testé |
| Repo GitHub public créé et poussé (voir ci-dessous) | Projet Cloudflare Pages : **à créer** (connexion Cloudflare non connectée ici — délégation navigateur requise) ; aucune URL live vérifiée |
| Aucun secret dans le code/repo (vérifié par grep) | Paiements Paystack, campagnes Google/Meta, auth Supabase, vérification Ghana Card : non branchés, non testés |

## Étapes manuelles restantes (courtes)

1. **Cloudflare Pages (navigateur)** : créer le projet depuis le repo
   `Moh9363/annonces-ghana`, répertoire de sortie racine, aucune
   commande de build ; vérifier `/` en 200, puis les pages
   `#/sponsoring` et `#/external-sponsoring`.
2. **Supabase (nouveau projet, ne pas utiliser `business-os`)** :
   appliquer `supabase/migrations/0001_annonces_ghana.sql`, définir
   les 3 secrets des Edge Functions, déployer les 2 fonctions,
   suivre `docs/PAYSTACK_SUPABASE_SETUP.md`.
3. **Paystack (compte de la plateforme, manuel)** : clés test puis
   live, URL du webhook = URL de la fonction déployée, test mode test
   (100 GHS → 5,00 / 95,00, `stub_queued`, rejeu = `already_processed`).
4. **Google/Meta Ads (manuel, plus tard)** : comptes + facturation +
   jeton développeur / accès API, puis seulement remplacer le stub.
   Valider manuellement la première campagne avant toute automatisation.
5. **Premier vrai vendeur** : fournir nom d'affichage, quartier et
   numéro WhatsApp réel ; remplacer les données d'exemple par des
   données réelles et retirer les étiquettes EXAMPLE concernées.

## Déploiement local (vérification)

```sh
python3 -m http.server 8000
# ouvrir http://127.0.0.1:8000/
```
