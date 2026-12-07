# Mise en place Paystack + Supabase — Annonces Ghana

**En français. Étapes manuelles, dans l'ordre. Aucune valeur secrète dans ce document.**
**État : rien n'a été appliqué, déployé ou configuré.** Ce guide décrit ce qu'il reste à faire, à la main, après approbation.

Rappel du modèle : c'est la **plateforme** qui encaisse les packs de sponsoring avec **son** compte Paystack. Ce n'est pas le modèle BYOG de Business OS (clés de chaque vendeur) : ici, la clé secrète Paystack de la plateforme va dans les secrets des Edge Functions. Ne pas mélanger les deux projets.

Prérequis : un navigateur, l'accès au compte Supabase et au compte Paystack de la plateforme (à créer si besoin, voir étape 1), et la CLI Supabase installée pour les commandes CLI (facultative si tout est fait via les dashboards).

---

## Étape 0 — Créer le compte Paystack de la plateforme (manuel)

1. Aller sur le site Paystack et créer le compte de la plateforme (entreprise / vendeur), avec les informations et pièces demandées par Paystack. **Cette création ne peut pas être automatisée et n'a pas été faite ici.**
2. Rester en **mode test** pour toutes les étapes suivantes. Ne passer en mode live qu'après la checklist de l'étape 6 validée.
3. Dans le Dashboard Paystack, ouvrir **Settings → API Keys & Webhooks** et noter l'emplacement de la **Secret Key (test)** — sans la copier dans un message, un document ou un chat. Elle sera collée uniquement dans les secrets Supabase à l'étape 3.

## Étape 1 — Créer un NOUVEAU projet Supabase (manuel)

1. Aller sur le Dashboard Supabase, créer un **nouveau projet** (nom suggéré : `annonces-ghana`).
2. Choisir la région la plus proche des utilisateurs (par exemple la région déjà utilisée pour les autres projets, sauf raison contraire).
3. **Ne pas utiliser le projet existant « business-os ».** Annonces Ghana est un projet séparé, avec sa propre base, ses propres secrets et ses propres fonctions.
4. Une fois le projet créé, noter sa **référence de projet** (la partie avant `.supabase.co` dans l'URL du projet, par exemple dans `https://<ref>.supabase.co`) et son **Project URL**. Ces deux valeurs serviront dans les commandes ci-dessous, à la place de `<ref>`.

## Étape 2 — Appliquer la migration SQL (manuel)

Dans le Dashboard Supabase du nouveau projet :

1. Ouvrir **SQL Editor → New query**.
2. Copier le contenu de `supabase/migrations/0001_annonces_ghana.sql` (fichier local du dossier `annonces-ghana`) et le coller dans l'éditeur.
3. Exécuter (**Run**). La migration est idempotente : elle peut être rejouée sans créer de doublons.
3b. Recommencer avec `supabase/migrations/0002_filtering_proximity_popularity.sql` (additive, idempotente : sous-catégories, attributs, coordonnées approximatives, compteurs de popularité, niveaux de vérification).
4. Vérifier, dans **Table Editor** :
   - les 6 tables existent : `sellers`, `listings`, `sponsorship_packs`, `sponsorship_transactions`, `verification_requests`, `ghana_geo` ;
   - `sponsorship_packs` contient 3 lignes : `decouverte` (external, 100,00), `mise-en-avant` (internal, prix NULL), `epingle` (internal, prix NULL) ;
   - `ghana_geo` contient les 16 régions et les quartiers d'Accra / Kumasi ;
   - la RLS est activée sur les 6 tables (colonne RLS / icône dans le Table Editor).

Variante CLI (si le projet est lié en local avec la CLI Supabase) :

```bash
supabase link --project-ref <ref>
supabase db push
```

Remplacer `<ref>` par la référence du nouveau projet. Ne jamais pousser cette migration vers le projet « business-os ».

## Étape 3 — Définir les secrets des Edge Functions (manuel, sans valeur dans ce guide)

Dans le Dashboard Supabase du nouveau projet : **Edge Functions → Secrets** (ou, en CLI, les commandes ci-dessous). Renseigner exactement ces trois noms, avec les valeurs copiées depuis les dashboards concernés :

| Nom du secret | Valeur à copier depuis… |
|---|---|
| `PAYSTACK_SECRET_KEY` | Dashboard Paystack → Settings → API Keys & Webhooks → Secret Key (**test** d'abord) |
| `SUPABASE_URL` | Dashboard Supabase → Project Settings → API → Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Dashboard Supabase → Project Settings → API → `service_role` (clé secrète, jamais dans le frontend) |

Commandes CLI équivalentes (les valeurs ne figurent pas ici : les taper / coller au moment de l'exécution, sans les enregistrer dans un fichier) :

```bash
supabase secrets set PAYSTACK_SECRET_KEY=<coller-la-cle-test> --project-ref <ref>
supabase secrets set SUPABASE_URL=<coller-l-url-du-projet> --project-ref <ref>
supabase secrets set SUPABASE_SERVICE_ROLE_KEY=<coller-la-cle-service-role> --project-ref <ref>
```

Vérifier ensuite que les trois secrets sont bien listés, sans afficher leurs valeurs.

## Étape 4 — Déployer les Edge Functions (manuel)

Depuis le dossier `annonces-ghana` (qui contient `supabase/`), avec la CLI Supabase liée au nouveau projet :

```bash
supabase functions deploy paystack-webhook --no-verify-jwt --project-ref <ref>
supabase functions deploy paystack-initialize --project-ref <ref>
```

Notes :

- `--no-verify-jwt` est **indispensable** pour `paystack-webhook` (Paystack n'envoie pas de JWT) et correspond à `verify_jwt = false` dans `supabase/config.toml`.
- **Ne pas** ajouter `--no-verify-jwt` à `paystack-initialize` : elle doit rester authentifiée (`verify_jwt = true`).
- Variante Dashboard : déployer chaque fonction depuis **Edge Functions → Deploy** en collant le contenu du fichier `index.ts` correspondant, en réglant « Verify JWT » sur OFF pour le webhook et ON pour l'initialisation.
- Après déploiement, l'URL du webhook est de la forme :

```text
https://<ref>.supabase.co/functions/v1/paystack-webhook
```

Remplacer `<ref>` par la référence du nouveau projet.

## Étape 5 — Configurer le webhook dans Paystack (manuel)

1. Dans le Dashboard Paystack (**mode test**), ouvrir **Settings → API Keys & Webhooks**.
2. Coller l'URL du webhook (étape 4) comme **Webhook URL**.
3. Enregistrer. Paystack enverra désormais les événements `charge.success` / `charge.failed` à cette URL.
4. Ne pas renseigner d'autre URL (en particulier pas une URL du projet « business-os »).

## Étape 6 — Tester en mode test (manuel)

### 6.1 Préparation

- Créer un compte vendeur de test dans l'application (ou via Supabase Auth), puis sa ligne `sellers` et une annonce `active` de test, avec un prix quelconque.
- Vérifier que le pack `decouverte` est bien à 100,00 GHS et actif (voir étape 2).

### 6.2 Achat du Pack Découverte à 100 GHS

1. Appeler `paystack-initialize` en étant authentifié, avec `seller_id`, `listing_id` et `pack_type = "decouverte"`.
2. Ouvrir l'`authorization_url` renvoyée et payer avec un moyen de paiement **test** Paystack (MoMo test / carte test, selon les moyens proposés par Paystack en mode test).
3. Vérifier dans **Table Editor → `sponsorship_transactions`** la ligne correspondante :

| Champ | Valeur attendue |
|---|---|
| `status` | `success` |
| `amount_ghs` | `100.00` |
| `commission_fee` | `5.00` |
| `amount_ads_budget` | `95.00` |
| `ad_campaign_status` | `stub_queued` |
| `paystack_reference` | la référence renvoyée par l'initialisation |
| `paid_at` | renseigné |

4. Vérifier qu'**aucune campagne réelle** n'a été créée (le statut `stub_queued` signifie seulement « en attente du branchement publicitaire ») et qu'**aucun budget n'a été dépensé** côté Google / Meta (aucun compte n'est branché).

### 6.3 Checklist complète (tout doit passer avant le mode live)

- [ ] **100 GHS → 5,00 / 95,00** : `commission_fee = 5.00`, `amount_ads_budget = 95.00` sur la ligne `success` (voir 6.2).
- [ ] **`stub_queued`** : `ad_campaign_status = 'stub_queued'` après un paiement externe réussi, et aucune campagne réelle créée.
- [ ] **Rejeu du webhook = `already_processed`** : renvoyer le même événement Paystack (bouton de renvoi dans le Dashboard Paystack, ou nouvel envoi) et vérifier que la réponse est `already_processed`, que les montants n'ont pas changé et qu'aucune seconde campagne n'est mise en file.
- [ ] **6e annonce bloquée** : avec 5 annonces `active`, tenter d'en créer une 6e `active` (ou de réactiver une 6e) et vérifier le refus explicite (« Limite de 5 annonces actives »). Vérifier aussi qu'une annonce `sold` peut être créée / qu'une annonce active peut être marquée `sold` sans blocage.
- [ ] **Pack sans prix bloqué** : appeler `paystack-initialize` avec `pack_type = "mise-en-avant"` (prix NULL) et vérifier l'erreur (409) **sans** création de ligne `pending`, et sans appel à Paystack.
- [ ] **Signature invalide rejetée** : appeler le webhook sans signature / avec une fausse signature et vérifier le rejet (401), sans effet en base.
- [ ] **Échec de paiement** : provoquer un `charge.failed` en mode test (si Paystack le permet) et vérifier le passage de la ligne en `failed`.
- [ ] **Sponsoring interne (après fixation des prix)** : une fois un prix fixé sur un pack interne, payer ce pack et vérifier `commission_fee = montant total`, `amount_ads_budget = 0`, `ad_campaign_status = 'not_applicable'`, et `is_featured` / `is_pinned` + date `*_until` corrects sur l'annonce.
- [ ] **Lecture publique limitée** : sans être connecté, vérifier que seules les annonces `active` sont lisibles, et qu'un vendeur ne voit que ses propres lignes dans `sponsorship_transactions`.

### 6.4 En cas d'échec d'un test

- Ne pas passer en mode live. Noter l'étape, le message d'erreur exact et la réponse de la fonction (sans copier de secret), puis corriger le code localement, redéployer, et recommencer la checklist depuis le début.
- Un paiement `success` en base sans effet attendu (mise en avant, stub) ne doit **jamais** être « rejoué » en relançant un paiement : corriger l'effet manuellement ou via une fonction administrative, en gardant la trace de la transaction.

## Étape 7 — Passage en mode live (manuel, seulement après l'étape 6)

1. Dans Paystack, passer le compte en mode live (vérifications Paystack terminées) et récupérer la **Secret Key (live)**.
2. Remplacer le secret `PAYSTACK_SECRET_KEY` dans Supabase par la clé live (étape 3), sans toucher aux deux autres secrets.
3. Dans Paystack (mode live), vérifier que la **Webhook URL** est toujours celle de l'étape 4.
4. Refaire un achat réel de petit montant (le pack le moins cher disponible à ce moment-là) et vérifier la checklist de l'étape 6.3 sur la ligne live.
5. Seulement après ce test live, annoncer le sponsoring comme disponible.

## Ce qui n'est PAS couvert par ce guide

- La création des comptes Google Ads / Meta, l'obtention d'un jeton développeur, et le remplacement du stub publicitaire par de vrais appels API : étape séparée, après validation manuelle des premières campagnes (voir `docs/CAHIER_DES_CHARGES.md`, § 5.4 et § 9, étape 4).
- La fixation des prix des packs internes, la règle du budget net après frais Paystack, et la durée de vie des annonces : décisions à prendre avant le lancement (voir `docs/CAHIER_DES_CHARGES.md`, § 8).
- La modération, le signalement et l'administration des vérifications Ghana Card : à construire, hors de ce backend.
