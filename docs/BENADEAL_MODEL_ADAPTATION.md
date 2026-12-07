# Adaptation du modèle fourni par Frederico (image, 7 déc. 2026, 05:50 GMT)

Source : maquette « BenaDeal », 12 écrans, fournie par Frederico.
Règle appliquée : reprendre la STRUCTURE des écrans, sans copier la marque,
le logo, les photos, les textes ni les annonces de la maquette.
Nom conservé : **Annonces Ghana**. Aucune photo de la maquette n'est réutilisée.
Aucun vendeur, numéro ou prix de la maquette n'est présenté comme réel.

## Correspondance écran par écran

| # Maquette | Équivalent Annonces Ghana | Statut |
|---|---|---|
| 1. Splash / Écran d'accueil | Écran d'ouverture Annonces Ghana : logo/nom, slogan, « Commencer », « Se connecter » | À construire ; nécessite l'authentification (Supabase) pour « Se connecter » |
| 2. Page d'accueil | Recherche, sélecteur de lieu (Accra par défaut), bouton Filtres, bandeau, catégories populaires, annonces en vedette, barre basse Accueil / Catégories / + / Messages / Profil | Structure à reprendre ; catégories = les 13 existantes ; vedette = is_featured/is_pinned |
| 3. Recherche & Filtres | Localisation (Toutes les régions, puis Greater Accra, Western, Eastern, Volta, Northern, Upper East…), catégories, prix Min/Max, cases « Annonces sponsorisées » et « Vendeurs vérifiés », « Appliquer les filtres » | Reprend et complète les filtres existants (cascade région > ville > quartier, distance, attributs dynamiques, tri Populaire) |
| 4. Détails d'une annonce | Badge « Sponsorisé », galerie 1/5, titre, prix GHS, lieu + distance approximative, vendeur vérifié, caractéristiques (stockage, RAM, état…), « Contacter sur WhatsApp », « Voir le profil du vendeur », description | À reprendre ; caractéristiques = attributs dynamiques existants ; distance approximative depuis un centre, jamais l'adresse exacte |
| 5. Discussion WhatsApp | Capture WhatsApp dans la maquette — NE PAS copier. Remplacée par deux voies distinctes : (a) bouton WhatsApp externe (existant), (b) NOUVELLE messagerie interne (voir § Messagerie) | WhatsApp reste externe ; la messagerie interne est nouvelle |
| 6. Tableau de bord vendeur | Profil vendeur, « 5/5 produits gratuits », annonces actives, passage Pro, Mes annonces, Mes campagnes, Mes paiements, Vérification Ghana Card, Paramètres, Déconnexion | À reprendre ; « Pro » = plans à confirmer, non vendable tant que non fixé |
| 7. Sponsoring interne | Mise en avant : 1 jour / 3 jours / 7 jours, « Payer maintenant », paiement sécurisé Paystack | Structure à reprendre ; PRIX DE LA MAQUETTE (15 / 35 / 65 GHS) NON CONFIRMÉS — afficher « Prix à confirmer », invendable tant que Frederico ne les confirme pas |
| 8. Sponsoring externe | Campagne Google, Chrome et Meta ; packs Starter / Pro / Premium, « + 5 % frais inclus », visibilité, ciblage par région, retrait automatique de 5 % | Structure à reprendre ; PRIX DE LA MAQUETTE (150 / 300 / 500 GHS) NON CONFIRMÉS. Seul pack confirmé à ce jour : Découverte 100 GHS = 5 GHS commission + 95 GHS budget pub. Retrait automatique de 5 % = commission fixe 5 %, calcul sur le brut, frais Paystack à part |
| 9. Paiement via Paystack | MTN Mobile Money, Telecel Cash, carte bancaire, montant à payer, « Payer maintenant », paiement sécurisé | Structure à reprendre ; aucun encaissement tant que les Edge Functions Paystack ne sont pas déployées/testées et que le compte Paystack plateforme n'existe pas (manuel, Frederico uniquement) |
| 10. Vérification Ghana Card (optionnelle) | REFUSÉ en l'état : la maquette demande de téléverser une photo de la Ghana Card. INTERDIT ici : aucun numéro ni aucune image de pièce d'identité n'est stocké. Remplacé par : demande de vérification manuelle, seule la décision (pending/approved/rejected) est stockée, sans pièce jointe | Demande manuelle uniquement, comme dans `verification_requests` (migration 0001) |
| 11. Géolocalisation régions/quartiers | Région + quartier (ex. Greater Accra, Adabraka), carte, « Confirmer ma localisation » | À reprendre avec centres approximatifs existants ; aucune adresse exacte de vendeur stockée |
| 12. Abonnement & suivi | Mes Paiements : Tous / Sponsoring / Campagnes, historique (sponsoring interne, campagne Google Ads), statuts | À reprendre ; données = `sponsorship_transactions` une fois Paystack connecté ; avant cela, historique vide / démo étiquetée |

## Messagerie instantanée — NOUVELLE fonction, à ajouter

But : acheteur et vendeur échangent DANS Annonces Ghana, sans être obligés
de passer par WhatsApp. WhatsApp reste proposé en parallèle.

Fonctions V1 :
- Barre basse « Messages » (écran 2 de la maquette) : liste des conversations
  (annonce, interlocuteur, dernier message, date, non-lus).
- Fil de discussion par annonce : messages texte uniquement en V1 (pas de photo,
  pas d'appel), horodatage, accusé « envoyé » uniquement (pas de « lu » inventé).
- Bouton « Message » sur la fiche annonce, en plus du bouton WhatsApp.
- Blocage / signalement d'une conversation (bouton visible dans le fil).
- Règles affichées dans le fil : rencontre en main propre, ne jamais payer
  à l'avance, ne jamais partager de code, de pièce d'identité ou de coordonnées bancaires.

Backend requis — n'existe pas encore :
- Nouveau projet Supabase (pas `business-os`), migrations 0001 + 0002 appliquées,
  PUIS nouvelles tables (brouillon, non appliquées) :
  - `conversations` : id, listing_id, buyer_id, seller_id, created_at, updated_at.
  - `messages` : id, conversation_id, sender_id, body text, created_at.
    Pas de pièce jointe en V1. RLS : seuls acheteur et vendeur de la conversation
    lisent/écrivent ; aucun accès direct entre conversations différentes.
  - `message_blocks` (optionnel V1) : conversation_id, blocked_by, raison, created_at.
- Authentification Supabase obligatoire pour écrire un message (anonyme = lecture
  des annonces seulement). Temps réel Supabase (Realtime) pour l'arrivée des messages.
- Modération : signalement enregistré, pas de suppression automatique, pas de
  lecture du contenu par la plateforme affichée comme telle.

Site statique actuel : la messagerie NE PEUT PAS fonctionner avec le seul
localStorage du navigateur. Une démo locale (messages stockés dans ce navigateur
uniquement, étiquetée démo) est possible en attendant Supabase, mais deux
téléphones différents ne se verront jamais. La vraie messagerie exige Supabase.

## Décisions que seul Frederico peut prendre (avant de rendre vendable / réel)

1. Cible : site web d'abord, FlutterFlow ensuite (après sa connexion Google),
   ou les deux avec la même structure ?
2. Prix sponsoring : confirmer ou remplacer les prix de la maquette
   (interne 15/35/65 ; externe 150/300/500) et le contenu des packs externes.
3. Couleurs : garder le thème vert profond / ambre / crème existant, ou adopter
   le violet / jaune de la maquette ? (Structure identique dans les deux cas.)
4. Premier vrai vendeur : nom, quartier, vrai numéro WhatsApp — à fournir,
   jamais inventé.

## Implémenté sur le site web (7 déc. 2026, commit à vérifier dans `git log`)

Décision de Frederico le 7 déc. 2026 : appliquer au web, FlutterFlow abandonné
pour cette étape. Thème conservé : vert/ambre/crème existant, interface en anglais.

- Navigation basse mobile (Home / Categories / + / Messages / Profile), navigation
  bureau conservée. Nouvelles routes : `#/search`, `#/messages`,
  `#/messages/:listingId`, `#/seller/:name`, `#/dashboard`, `#/location`,
  `#/pay`, `#/payments`.
- Écran Recherche & Filtres, fiche annonce (pastilles de caractéristiques,
  « No photo — illustration only », bouton Message démo + profil vendeur),
  tableau de bord vendeur, géolocalisation (centre approximatif uniquement),
  écran de paiement désactivé, historique des paiements (état vide honnête),
  packs du modèle affichés « Price to confirm », invendables, boutons désactivés.
- **Messagerie DÉMO UNIQUEMENT** : conversations et messages stockés dans
  `localStorage` (ce navigateur uniquement), texte seul, aucun accusé « lu »
  inventé, blocage/signalement locaux, règles de sécurité affichées. Aucun
  message n'est envoyé à un autre téléphone et aucune réponse n'est inventée.
  La vraie messagerie exige un NOUVEAU projet Supabase avec les migrations
  0001 + 0002 + 0003 appliquées et l'authentification connectée.
- Migration brouillon `supabase/migrations/0003_messages.sql` (conversations,
  messages texte seul, message_blocks, RLS acheteur+ vendeur uniquement) :
  NON APPLIQUÉE, NON DÉPLOYÉE.
- Restent à faire : nouveau projet Supabase, Paystack (manuel), prix confirmés,
  authentification, première campagne manuelle, premier vrai vendeur.
