// ============================================================
// Webhook Paystack — Annonces Ghana (Supabase Edge Function, Deno)
// NON DÉPLOYÉ. Aucun appel réel à Google Ads / Meta Ads.
// Fichier : supabase/functions/paystack-webhook/index.ts
//
// Réutilise et étend le brouillon marketplace-sponsoring-paystack
// (mêmes mathématiques en pesewas, même vérification HMAC-SHA512,
// même re-vérification serveur-à-serveur, même idempotence), avec
// le nommage du NOUVEAU schéma : seller_id / listing_id.
//
// MAPPING DES NOMS (métadonnées Paystack) — les deux orthographes
// sont acceptées, avec priorité à la ligne « pending » :
//   listing_id  OU  product_id   -> listing_id  (nouveau schéma)
//   seller_id   OU  vendor_id    -> seller_id   (nouveau schéma)
//   sponsorship_type, pack_type   -> tels quels
// Si une métadonnée présente contredit la ligne « pending », le
// paiement est bloqué (voir étape 6) : on ne fait jamais confiance
// aux métadonnées seules.
//
// ORDRE « VÉRIFIER AVANT DE FAIRE CONFIANCE » (ne pas réordonner) :
//  1. Corps brut.
//  2. Signature HMAC-SHA512 « x-paystack-signature » AVANT toute
//     interprétation du contenu.
//  3. Événement charge.failed -> marquer failed si ligne pending.
//  4. Re-vérification serveur-à-serveur auprès de Paystack
//     (GET /transaction/verify/:reference). On ne fait JAMAIS
//     confiance au seul webhook.
//  5. Retrouver la ligne « pending » créée AVANT le paiement par
//     paystack-initialize. Sans ligne « pending », on n'agit pas.
//     Idempotence : une ligne déjà « success » -> already_processed.
//  6. Cohérence : pack (table sponsorship_packs), prix non NULL,
//     montant, métadonnées et type de sponsoring doivent correspondre
//     à la ligne « pending ». En cas d'écart, on bloque.
//  7. Calcul en PESEWAS (entiers) puis passage pending -> success en
//     UNE seule mise à jour conditionnée (idempotence).
//  8. Effets de bord SEULEMENT après le passage en « success » :
//     - INTERNE : mise en avant / épinglage de l'annonce.
//     - EXTERNE : stub lancerCampagnePublicitaireExterne() (ne crée
//       rien, ne dépense rien, renvoie stub_queued).
//
// PARTAGE DE L'ARGENT (voir migration 0001 et docs/CAHIER_DES_CHARGES.md) :
//   INTERNE : commission_fee = montant total (100 %), amount_ads_budget = 0.
//   EXTERNE : commission 5 % + budget pub 95 %, sur le montant BRUT.
//             Les frais Paystack ne sont PAS dans ce partage.
//
// Secrets (secrets des Edge Functions Supabase, JAMAIS dans le code
// ni dans le frontend) : PAYSTACK_SECRET_KEY, SUPABASE_URL,
// SUPABASE_SERVICE_ROLE_KEY.
// IMPORTANT : verify_jwt = false pour cette fonction (config.toml),
// sinon Supabase rejette l'appel Paystack avant même ce code.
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

/** Comparaison à temps constant (évite les attaques par timing). */
function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function toHex(bytes: ArrayBuffer): string {
  return [...new Uint8Array(bytes)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Vérifie la signature Paystack : HMAC-SHA512 hexadécimal du corps brut,
 * avec la clé secrète. En Deno (Edge Functions), pas de module « crypto »
 * Node.js : on utilise WebCrypto.
 */
async function verifyPaystackSignature(
  secret: string,
  rawBody: string,
  signatureHex: string,
): Promise<boolean> {
  try {
    if (!signatureHex || !/^[0-9a-f]{128}$/i.test(signatureHex)) return false;
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-512" },
      false,
      ["sign"],
    );
    const digest = await crypto.subtle.sign(
      "HMAC",
      key,
      new TextEncoder().encode(rawBody),
    );
    return timingSafeEqual(toHex(digest).toLowerCase(), signatureHex.toLowerCase());
  } catch {
    return false;
  }
}

interface PaystackVerifyData {
  status?: string;
  reference?: string;
  amount?: number; // pesewas
  currency?: string;
  channel?: string;
  fees?: number; // pesewas, si Paystack le renvoie
  metadata?: Record<string, unknown>;
}

/** Vérification serveur-à-serveur auprès de Paystack. */
async function verifyWithPaystack(
  secret: string,
  reference: string,
): Promise<PaystackVerifyData | null> {
  const res = await fetch(
    `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
    { headers: { Authorization: `Bearer ${secret}` } },
  );
  const payload = (await res.json().catch(() => null)) as {
    status?: boolean;
    data?: PaystackVerifyData;
  } | null;
  if (!res.ok || !payload?.status || !payload.data) return null;
  return payload.data;
}

/**
 * ÉBAUCHE — préparer / simuler l'envoi du budget vers la régie
 * publicitaire externe (Google Ads / Meta).
 *
 * ÉTAT ACTUEL : aucune campagne n'est créée, aucun budget n'est
 * dépensé. La fonction enregistre seulement l'intention et renvoie
 * « stub_queued ». Le branchement réel exigera, dans une étape
 * séparée et validée : compte Google Ads / Meta + facturation,
 * jeton développeur / accès API approuvé, OAuth2, création
 * campagne > groupe d'annonces > annonce, ciblage Accra/Kumasi et
 * examen des annonces par la régie (délai, refus possibles). Un
 * budget de 95 GHS ne garantit ni une dépense exacte, ni une
 * diffusion immédiate.
 *
 * @param listingId - id de l'annonce à mettre en avant (peut être null
 *   si le pack externe n'est rattaché à aucune annonce précise)
 * @param adsBudgetGhs - budget pub en GHS (ex. 95 pour un pack à 100 GHS)
 */
async function lancerCampagnePublicitaireExterne(
  listingId: string | null,
  adsBudgetGhs: number,
  context: { transactionId: string; sellerId: string; packType: string },
): Promise<{ status: string; campaignRef: string | null }> {
  // TODO (étape régies publicitaires, après approbation) :
  //  - récupérer l'annonce (titre, description, URL) depuis listings,
  //  - appeler l'API Google Ads / Meta avec les identifiants OAuth du
  //    compte de la plateforme (jamais dans ce fichier),
  //  - stocker l'id de campagne retourné dans
  //    sponsorship_transactions.ad_campaign_ref.
  console.log(
    "[ads-stub] campagne NON lancée — en attente du branchement Google / Meta Ads",
    JSON.stringify({ listingId, budgetGhs: adsBudgetGhs, ...context }),
  );
  return { status: "stub_queued", campaignRef: null };
}

function readMetadataField(
  metadata: Record<string, unknown> | undefined,
  name: string,
): string | undefined {
  const direct = metadata?.[name];
  if (typeof direct === "string" && direct.length > 0) return direct;
  // Paystack peut aussi renvoyer les champs dans metadata.custom_fields.
  const customFields = metadata?.custom_fields;
  if (Array.isArray(customFields)) {
    for (const field of customFields) {
      const f = field as Record<string, unknown>;
      if (f.variable_name === name && typeof f.value === "string") return f.value;
    }
  }
  return undefined;
}

/**
 * Lit un champ de métadonnées sous ses deux orthographes.
 * Mapping : listing_id <- listing_id | product_id ;
 *           seller_id  <- seller_id  | vendor_id.
 * La première orthographe trouvée gagne ; si les deux sont présentes
 * et différentes, la valeur de la première orthographe est renvoyée
 * et l'appelant compare avec la ligne « pending » (écart = blocage).
 */
function readMappedMetadataField(
  metadata: Record<string, unknown> | undefined,
  newName: string,
  oldName: string,
): string | undefined {
  return (
    readMetadataField(metadata, newName) ?? readMetadataField(metadata, oldName)
  );
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method !== "POST") {
    return json(405, { error: "Méthode non autorisée." });
  }

  const secret = Deno.env.get("PAYSTACK_SECRET_KEY") ?? "";
  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!secret || !supabaseUrl || !serviceRoleKey) {
    // Ne jamais préciser quelle variable manque.
    return json(500, { error: "Configuration serveur manquante." });
  }

  // 1) Corps brut : la signature est calculée sur ces octets exacts.
  const rawBody = await req.text();

  // 2) Signature AVANT toute interprétation du contenu.
  const signature = req.headers.get("x-paystack-signature") ?? "";
  if (!(await verifyPaystackSignature(secret, rawBody, signature))) {
    return json(401, { error: "Signature Paystack invalide." });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody) as unknown;
  } catch {
    return json(400, { error: "Corps JSON invalide." });
  }
  const event = (payload as Record<string, unknown>)?.event as string | undefined;
  const data = (payload as Record<string, unknown>)?.data as Record<string, unknown> | undefined;
  const reference = data?.reference as string | undefined;
  if (!reference) return json(200, { received: true, action: "ignored_no_reference" });

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 3) Échec de paiement : marquer failed si une ligne pending existe.
  if (event === "charge.failed") {
    await supabase
      .from("sponsorship_transactions")
      .update({ status: "failed", failure_reason: "charge.failed (Paystack)" })
      .eq("paystack_reference", reference)
      .eq("status", "pending");
    return json(200, { received: true, action: "marked_failed" });
  }

  if (event !== "charge.success") {
    return json(200, { received: true, action: "ignored" });
  }

  // 4) Vérification serveur-à-serveur (échec = 502 pour que Paystack réessaie).
  const verified = await verifyWithPaystack(secret, reference);
  if (!verified || verified.status !== "success") {
    return json(502, { error: "Vérification Paystack impossible." });
  }
  if (verified.currency !== "GHS") {
    return json(200, { received: true, action: "ignored_wrong_currency" });
  }

  // 5) Retrouver la ligne pending créée avant le paiement.
  const { data: row, error: rowError } = await supabase
    .from("sponsorship_transactions")
    .select("id, seller_id, listing_id, sponsorship_type, pack_type, amount_ghs, status")
    .eq("paystack_reference", reference)
    .maybeSingle();
  if (rowError) return json(500, { error: "Lecture de la transaction impossible." });
  if (!row) return json(200, { received: true, action: "ignored_unknown_reference" });
  if (row.status === "success") {
    return json(200, { received: true, action: "already_processed" });
  }
  if (row.status === "failed") {
    return json(200, { received: true, action: "ignored_already_failed" });
  }

  // 6) Cohérence : pack, prix, montant, métadonnées et type doivent
  //    correspondre à la ligne pending. En cas d'écart, on bloque
  //    sans appliquer aucun effet (ni mise en avant, ni pub).
  const metadata = (verified.metadata ?? data?.metadata) as Record<string, unknown> | undefined;
  const metaListingId = readMappedMetadataField(metadata, "listing_id", "product_id");
  const metaSellerId = readMappedMetadataField(metadata, "seller_id", "vendor_id");
  const metaPackType = readMetadataField(metadata, "pack_type");
  const metaSponsorshipType = readMetadataField(metadata, "sponsorship_type");

  // Le pack fait foi pour le prix : prix NULL (« à confirmer ») ou
  // pack inactif / introuvable -> blocage, jamais de vente.
  const { data: pack, error: packError } = await supabase
    .from("sponsorship_packs")
    .select("pack_type, sponsorship_type, price_ghs, duration_days, listing_effect, is_active")
    .eq("pack_type", row.pack_type as string)
    .maybeSingle();
  if (packError) return json(500, { error: "Lecture du pack impossible." });

  const amountPesewas = Number(verified.amount ?? 0);
  const packPricePesewas =
    pack && pack.price_ghs !== null && pack.price_ghs !== undefined
      ? Math.round(Number(pack.price_ghs) * 100)
      : null;
  const rowPesewas = Math.round(Number(row.amount_ghs) * 100);

  const mismatch =
    !pack ||
    pack.is_active !== true ||
    packPricePesewas === null ||
    pack.sponsorship_type !== row.sponsorship_type ||
    amountPesewas !== packPricePesewas ||
    amountPesewas !== rowPesewas ||
    (metaListingId !== undefined && row.listing_id !== null && metaListingId !== row.listing_id) ||
    (metaSellerId !== undefined && metaSellerId !== row.seller_id) ||
    (metaPackType !== undefined && metaPackType !== row.pack_type) ||
    (metaSponsorshipType !== undefined && metaSponsorshipType !== row.sponsorship_type);

  if (mismatch) {
    await supabase
      .from("sponsorship_transactions")
      .update({
        status: "failed",
        failure_reason: "Montant / pack / prix / métadonnées incohérents avec la transaction en attente.",
        ad_campaign_status: "blocked",
      })
      .eq("id", row.id)
      .eq("status", "pending");
    return json(200, { received: true, action: "blocked_amount_mismatch" });
  }

  // L'annonce effective : celle de la ligne pending, sinon celle des
  // métadonnées (les deux ont été vérifiées cohérentes ci-dessus).
  const listingId = (row.listing_id as string | null) ?? metaListingId ?? null;

  // 7) Calcul en pesewas (entiers), puis conversion en GHS à 2 décimales.
  //    INTERNE : 100 % en commission, 0 en budget pub.
  //    EXTERNE : 5 % de commission, le reste en budget pub.
  const commissionPesewas =
    row.sponsorship_type === "internal"
      ? amountPesewas
      : Math.round(amountPesewas * COMMISSION_RATE);
  const adsPesewas = amountPesewas - commissionPesewas;
  const commissionGhs = commissionPesewas / 100;
  const adsBudgetGhs = adsPesewas / 100;
  const paystackFeeGhs =
    typeof verified.fees === "number" ? Math.round(verified.fees) / 100 : null;

  // 8) Mise à jour idempotente : seul pending -> success, une seule fois.
  const { data: updated, error: updateError } = await supabase
    .from("sponsorship_transactions")
    .update({
      status: "success",
      commission_fee: commissionGhs,
      amount_ads_budget: adsBudgetGhs,
      paystack_fee_ghs: paystackFeeGhs,
      channel: typeof verified.channel === "string" ? verified.channel : null,
      paid_at: new Date().toISOString(),
    })
    .eq("id", row.id)
    .eq("status", "pending")
    .select("id");
  if (updateError) return json(500, { error: "Mise à jour de la transaction impossible." });
  if (!updated || updated.length === 0) {
    return json(200, { received: true, action: "already_processed" });
  }

  // 9) Effets de bord, SEULEMENT après le passage en « success ».
  if (row.sponsorship_type === "internal") {
    // Mise en avant / épinglage de l'annonce, pour la durée du pack.
    // ad_campaign_status = 'not_applicable' : pas de campagne externe.
    let listingApplied = false;
    if (listingId && pack) {
      const until = new Date(
        Date.now() + Number(pack.duration_days) * 24 * 60 * 60 * 1000,
      ).toISOString();
      const effect = pack.listing_effect as string;
      const listingUpdate: Record<string, unknown> = {};
      if (effect === "featured" || effect === "featured_and_pinned") {
        listingUpdate.is_featured = true;
        listingUpdate.featured_until = until;
      }
      if (effect === "pinned" || effect === "featured_and_pinned") {
        listingUpdate.is_pinned = true;
        listingUpdate.pin_until = until;
      }
      const { error: listingError } = await supabase
        .from("listings")
        .update(listingUpdate)
        .eq("id", listingId)
        .eq("seller_id", row.seller_id);
      if (listingError) {
        // La transaction reste « success » (argent encaissé) ; l'échec
        // d'application est journalisé et signalé pour correction
        // manuelle — il ne doit pas faire rejouer le paiement.
        console.error(
          "[internal-sponsoring] application à l'annonce impossible",
          JSON.stringify({ transactionId: row.id, listingId, error: listingError.message }),
        );
      } else {
        listingApplied = true;
      }
    }
    await supabase
      .from("sponsorship_transactions")
      .update({ ad_campaign_status: "not_applicable" })
      .eq("id", row.id);
    return json(200, {
      received: true,
      action: "transaction_success_internal_applied",
      sponsorship_type: "internal",
      amount_ghs: amountPesewas / 100,
      commission_fee: commissionGhs,
      amount_ads_budget: adsBudgetGhs,
      listing_applied: listingApplied,
    });
  }

  // EXTERNE : ébauche publicitaire (stub : ne dépense rien, ne crée rien).
  try {
    const campaign = await lancerCampagnePublicitaireExterne(
      listingId,
      adsBudgetGhs,
      {
        transactionId: row.id as string,
        sellerId: row.seller_id as string,
        packType: row.pack_type as string,
      },
    );
    await supabase
      .from("sponsorship_transactions")
      .update({
        ad_campaign_status: campaign.status === "stub_queued" ? "stub_queued" : "queued",
        ad_campaign_ref: campaign.campaignRef,
      })
      .eq("id", row.id);
  } catch {
    await supabase
      .from("sponsorship_transactions")
      .update({ ad_campaign_status: "failed" })
      .eq("id", row.id);
  }

  // MTN MoMo / Telecel Cash arrivent ici comme channel « mobile_money »
  // dans la vérification Paystack ; le canal n'est pas un critère de
  // validation, le statut « success » vérifié l'est.
  return json(200, {
    received: true,
    action: "transaction_success_ads_stub_queued",
    sponsorship_type: "external",
    amount_ghs: amountPesewas / 100,
    commission_fee: commissionGhs,
    amount_ads_budget: adsBudgetGhs,
  });
});
