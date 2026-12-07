// ============================================================
// Initialisation Paystack — Annonces Ghana (Edge Function, Deno)
// NON DÉPLOYÉE.
// Fichier : supabase/functions/paystack-initialize/index.ts
//
// Rôle : créer la ligne « pending » de sponsorship_transactions
// AVANT le paiement, puis appeler Paystack pour obtenir l'URL de
// checkout. Sans cette ligne, le webhook ne peut rien retrouver et
// n'agit pas (par sécurité).
//
// Authentification : verify_jwt = true (défaut, voir config.toml).
// L'appelant doit être authentifié et propriétaire du vendeur et,
// le cas échéant, de l'annonce. Le frontend ne contient AUCUNE clé
// secrète.
//
// ORDRE (ne pas réordonner) :
//  1. Authentifier l'appelant (JWT Supabase) et vérifier qu'il est
//     propriétaire du seller_id (et du listing_id, si fourni).
//  2. Vérifier la configuration serveur (PAYSTACK_SECRET_KEY,
//     SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY) AVANT toute insertion
//     : secret manquant -> 503, AUCUNE ligne créée.
//  3. Lire le pack dans sponsorship_packs : introuvable, inactif ou
//     prix NULL (« prix à confirmer ») -> erreur, AUCUNE ligne créée.
//  4. Calculer le partage en PESEWAS (entiers) et créer la ligne
//     « pending » avec ce partage déjà calculé.
//  5. Appeler POST https://api.paystack.co/transaction/initialize.
//     En cas d'échec Paystack, marquer la ligne « failed » et
//     renvoyer 502 (ne pas laisser une ligne « pending » orpheline
//     pour une référence qui n'a jamais été initialisée).
//  6. Renvoyer authorization_url + reference. Le frontend ouvre le
//     checkout et ne fait JAMAIS confiance au seul retour du
//     checkout : il relit la ligne sponsorship_transactions pour
//     afficher « pack actif ».
//
// PARTAGE (identique au webhook, migration 0001) :
//   INTERNE : commission_fee = montant total, amount_ads_budget = 0.
//   EXTERNE : commission 5 % + budget pub 95 %, sur le montant BRUT.
//             Les frais Paystack ne sont PAS dans ce partage.
//
// Corps attendu (JSON) :
//   { "seller_id": "<uuid>", "listing_id": "<uuid>" | null,
//     "pack_type": "decouverte" | "mise-en-avant" | "epingle" }
// L'e-mail envoyé à Paystack est celui du compte authentifié
// (user.email) : il n'est pas demandé dans le corps.
//
// Secrets (secrets des Edge Functions Supabase, JAMAIS dans le code
// ni dans le frontend) : PAYSTACK_SECRET_KEY, SUPABASE_URL,
// SUPABASE_SERVICE_ROLE_KEY.
// ============================================================

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const COMMISSION_RATE = 0.05; // 5 % — sponsoring EXTERNE uniquement.

function json(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method !== "POST") {
    return json(405, { error: "Méthode non autorisée." });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const paystackSecret = Deno.env.get("PAYSTACK_SECRET_KEY") ?? "";

  // 1) Authentification de l'appelant : le JWT porté par le frontend
  //    est vérifié par la passerelle (verify_jwt = true) puis de
  //    nouveau ici via auth.getUser(token), avec le client
  //    service_role. Aucune clé anon n'est nécessaire : seuls les
  //    trois secrets listés dans supabase/.env.example sont utilisés.
  if (!supabaseUrl || !serviceRoleKey) {
    return json(500, { error: "Configuration serveur manquante." });
  }
  const authHeader = req.headers.get("Authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (!token) {
    return json(401, { error: "Authentification requise." });
  }
  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser(token);
  if (userError || !user) {
    return json(401, { error: "Authentification requise." });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json(400, { error: "Corps JSON invalide." });
  }
  const { seller_id: sellerId, listing_id: listingId, pack_type: packType } =
    (body as Record<string, unknown>) ?? {};
  if (typeof sellerId !== "string" || sellerId.length === 0) {
    return json(400, { error: "seller_id manquant." });
  }
  if (typeof packType !== "string" || packType.length === 0) {
    return json(400, { error: "pack_type manquant." });
  }
  if (listingId !== undefined && listingId !== null && typeof listingId !== "string") {
    return json(400, { error: "listing_id invalide." });
  }
  const listingIdValue: string | null =
    typeof listingId === "string" && listingId.length > 0 ? listingId : null;

  // Client service_role déjà créé ci-dessus pour auth.getUser :
  // lectures de contrôle + création de la ligne. La vérification
  // de propriété ci-dessous reste indispensable : service_role
  // contourne la RLS, c'est donc CE code qui fait foi.
  // (Aucune re-création de client ici.)

  // Propriété du vendeur : le vendeur doit appartenir à l'appelant.
  const { data: seller, error: sellerError } = await supabase
    .from("sellers")
    .select("id, user_id")
    .eq("id", sellerId)
    .maybeSingle();
  if (sellerError) return json(500, { error: "Lecture du vendeur impossible." });
  if (!seller || seller.user_id !== user.id) {
    return json(403, { error: "Vendeur introuvable ou non autorisé." });
  }

  // Propriété de l'annonce (si fournie) : elle doit appartenir au
  // vendeur et être active pour être sponsorisée.
  if (listingIdValue) {
    const { data: listing, error: listingError } = await supabase
      .from("listings")
      .select("id, seller_id, status")
      .eq("id", listingIdValue)
      .maybeSingle();
    if (listingError) return json(500, { error: "Lecture de l'annonce impossible." });
    if (!listing || listing.seller_id !== sellerId) {
      return json(403, { error: "Annonce introuvable ou non autorisée." });
    }
    if (listing.status !== "active") {
      return json(400, { error: "Seule une annonce active peut être sponsorisée." });
    }
  }

  // 2) Configuration serveur AVANT toute insertion : secret Paystack
  //    manquant -> 503, AUCUNE ligne créée.
  if (!paystackSecret) {
    return json(503, { error: "Paiement indisponible (configuration serveur)." });
  }

  // 3) Pack : introuvable, inactif ou prix NULL -> erreur, sans ligne.
  const { data: pack, error: packError } = await supabase
    .from("sponsorship_packs")
    .select("pack_type, sponsorship_type, price_ghs, is_active")
    .eq("pack_type", packType)
    .maybeSingle();
  if (packError) return json(500, { error: "Lecture du pack impossible." });
  if (!pack || pack.is_active !== true) {
    return json(400, { error: "Pack introuvable ou inactif." });
  }
  if (pack.price_ghs === null || pack.price_ghs === undefined) {
    return json(409, { error: "Prix du pack à confirmer : vente impossible pour le moment." });
  }

  // 4) Partage calculé en pesewas (entiers), ligne « pending ».
  const amountPesewas = Math.round(Number(pack.price_ghs) * 100);
  if (!Number.isFinite(amountPesewas) || amountPesewas <= 0) {
    return json(500, { error: "Prix du pack invalide." });
  }
  const commissionPesewas =
    pack.sponsorship_type === "internal"
      ? amountPesewas
      : Math.round(amountPesewas * COMMISSION_RATE);
  const adsPesewas = amountPesewas - commissionPesewas;

  // Référence unique, sans caractères ambigus pour Paystack.
  const reference = `annonces_${crypto.randomUUID().replaceAll("-", "")}`;

  // Métadonnées au NOUVEAU nommage (seller_id / listing_id). Le
  // webhook accepte aussi les anciennes orthographes (vendor_id /
  // product_id) en lecture, mais l'écriture utilise les nouvelles.
  // listing_id est omis quand il est null : Paystack n'a pas à
  // recevoir de valeur null, et le webhook lit la ligne « pending »
  // en priorité de toute façon.
  const metadata: Record<string, unknown> = {
    seller_id: sellerId,
    pack_type: packType,
    sponsorship_type: pack.sponsorship_type,
  };
  if (listingIdValue) metadata.listing_id = listingIdValue;

  const { data: transaction, error: insertError } = await supabase
    .from("sponsorship_transactions")
    .insert({
      seller_id: sellerId,
      listing_id: listingIdValue,
      sponsorship_type: pack.sponsorship_type,
      pack_type: packType,
      currency: "GHS",
      amount_ghs: amountPesewas / 100,
      commission_fee: commissionPesewas / 100,
      amount_ads_budget: adsPesewas / 100,
      paystack_reference: reference,
      status: "pending",
      metadata,
    })
    .select("id")
    .single();
  if (insertError || !transaction) {
    return json(500, { error: "Création de la transaction impossible." });
  }

  // 5) Appel Paystack. E-mail = celui du compte authentifié.
  const email = user.email;
  if (!email) {
    await supabase
      .from("sponsorship_transactions")
      .update({ status: "failed", failure_reason: "E-mail du compte introuvable." })
      .eq("id", transaction.id);
    return json(400, { error: "E-mail du compte introuvable." });
  }

  let paystackPayload: {
    status?: boolean;
    message?: string;
    data?: { authorization_url?: string; reference?: string };
  } | null = null;
  try {
    const paystackRes = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${paystackSecret}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email,
        amount: amountPesewas,
        currency: "GHS",
        reference,
        metadata,
      }),
    });
    paystackPayload = (await paystackRes.json().catch(() => null)) as typeof paystackPayload;
    if (!paystackRes.ok || !paystackPayload?.status || !paystackPayload.data?.authorization_url) {
      await supabase
        .from("sponsorship_transactions")
        .update({
          status: "failed",
          failure_reason: "Initialisation Paystack refusée.",
        })
        .eq("id", transaction.id);
      return json(502, { error: "Initialisation du paiement impossible." });
    }
  } catch {
    await supabase
      .from("sponsorship_transactions")
      .update({
        status: "failed",
        failure_reason: "Initialisation Paystack : erreur réseau.",
      })
      .eq("id", transaction.id);
    return json(502, { error: "Initialisation du paiement impossible." });
  }

  // 6) Renvoi au frontend : il ouvre authorization_url, puis relit
  //    la ligne sponsorship_transactions pour confirmer le paiement.
  return json(200, {
    authorization_url: paystackPayload.data.authorization_url,
    reference,
    amount_ghs: amountPesewas / 100,
    pack_type: packType,
    sponsorship_type: pack.sponsorship_type,
  });
});
