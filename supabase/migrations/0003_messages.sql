-- ============================================================
-- Annonces Ghana — migration 0003 (messages, ADDITIVE, idempotente)
-- BROUILLON — NON APPLIQUÉ, NON DÉPLOYÉ, NON TESTÉ EN DIRECT.
-- À appliquer uniquement dans un NOUVEAU projet Supabase, après
-- les migrations 0001 puis 0002 (voir
-- docs/PAYSTACK_SUPABASE_SETUP.md et
-- docs/BENADEAL_MODEL_ADAPTATION.md).
--
-- Idempotence : tables créées avec IF NOT EXISTS, colonnes
-- ajoutées avec ADD COLUMN IF NOT EXISTS, politiques / triggers
-- recréés (DROP ... IF EXISTS puis CREATE), index IF NOT EXISTS.
--
-- Conception :
--   conversations : une conversation = un acheteur + un vendeur
--     pour UNE annonce. buyer_id / seller_id sont les uuids du
--     compte Auth (auth.uid()), pas les ids de la table sellers :
--     sellers.user_id porte déjà ce uuid. Cela permet des
--     politiques RLS directes sur auth.uid().
--   messages : texte uniquement. AUCUNE colonne de pièce jointe,
--     d'image, d'audio ou de fichier — et aucun numéro de pièce
--     d'identité ne doit jamais y être stocké (voir commentaire
--     sur la table). Les messages ne sont pas modifiables.
--   message_blocks : blocage d'une conversation par un participant.
--     Le signalement au-delà du blocage n'est pas modélisé ici :
--     en démo, il reste local au navigateur (voir le frontend).
--
-- La messagerie du site statique actuel est une DÉMO locale
-- (localStorage, ce navigateur uniquement). Ces tables ne
-- prennent effet que lorsqu'un projet Supabase existe, que
-- l'authentification est connectée et que le frontend lit/écrit
-- via Supabase Realtime — aucune de ces étapes n'est faite ici.
-- ============================================================

create extension if not exists "pgcrypto";

-- ---------- Table : conversations ----------

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  buyer_id uuid not null,
  seller_id uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (buyer_id <> seller_id)
);

comment on table public.conversations is
  'One conversation = one buyer + one seller for one listing. buyer_id / seller_id are Auth user uuids (auth.uid()), matching sellers.user_id.';

alter table public.conversations
  add column if not exists listing_id uuid,
  add column if not exists buyer_id uuid,
  add column if not exists seller_id uuid,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

-- One open conversation per (listing, buyer, seller). Replaying the
-- file keeps the constraint via the unique index below.
create unique index if not exists conversations_one_per_listing_buyer_seller_idx
  on public.conversations (listing_id, buyer_id, seller_id);
create index if not exists conversations_buyer_id_idx on public.conversations (buyer_id);
create index if not exists conversations_seller_id_idx on public.conversations (seller_id);
create index if not exists conversations_listing_id_idx on public.conversations (listing_id);

-- ---------- Table : messages (texte uniquement) ----------

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid not null,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);

-- INTERDIT : aucune colonne de pièce jointe, d'image, d'audio ou de
-- fichier ne doit être ajoutée ici, et aucun numéro de pièce
-- d'identité, code, ou coordonnée bancaire ne doit être stocké
-- dans body par la plateforme. La modération ne lit pas le contenu
-- comme une promesse dans ce schéma.
comment on table public.messages is
  'Text-only messages. No attachment column exists by design. Messages are immutable: no UPDATE policy is granted.';

alter table public.messages
  add column if not exists conversation_id uuid,
  add column if not exists sender_id uuid,
  add column if not exists body text,
  add column if not exists created_at timestamptz not null default now();

create index if not exists messages_conversation_created_idx
  on public.messages (conversation_id, created_at);

-- Le sender doit être un participant de la conversation.
create or replace function public.validate_message_sender()
returns trigger
language plpgsql
as $$
begin
  if not exists (
    select 1 from public.conversations c
    where c.id = new.conversation_id
      and (c.buyer_id = new.sender_id or c.seller_id = new.sender_id)
  ) then
    raise exception 'message sender must be a participant of the conversation';
  end if;
  return new;
end;
$$;

drop trigger if exists messages_validate_sender on public.messages;
create trigger messages_validate_sender
  before insert on public.messages
  for each row execute function public.validate_message_sender();

-- Mettre à jour conversations.updated_at à chaque nouveau message.
create or replace function public.touch_conversation_updated_at()
returns trigger
language plpgsql
as $$
begin
  update public.conversations set updated_at = now() where id = new.conversation_id;
  return new;
end;
$$;

drop trigger if exists messages_touch_conversation on public.messages;
create trigger messages_touch_conversation
  after insert on public.messages
  for each row execute function public.touch_conversation_updated_at();

-- ---------- Table : message_blocks ----------

create table if not exists public.message_blocks (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  blocked_by uuid not null,
  reason text check (reason is null or char_length(reason) <= 200),
  created_at timestamptz not null default now()
);

comment on table public.message_blocks is
  'Blocking of a conversation by one of its participants. A block is local to the pair; it does not delete messages and does not notify a moderator in this draft.';

alter table public.message_blocks
  add column if not exists conversation_id uuid,
  add column if not exists blocked_by uuid,
  add column if not exists reason text,
  add column if not exists created_at timestamptz not null default now();

create unique index if not exists message_blocks_one_per_conversation_blocker_idx
  on public.message_blocks (conversation_id, blocked_by);
create index if not exists message_blocks_conversation_id_idx
  on public.message_blocks (conversation_id);

-- ---------- Trigger updated_at (fonction de 0001) ----------

drop trigger if exists conversations_set_updated_at on public.conversations;
create trigger conversations_set_updated_at
  before update on public.conversations
  for each row execute function public.set_updated_at();

-- ---------- RLS ----------

alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.message_blocks enable row level security;

-- conversations : seuls acheteur et vendeur de la conversation.
drop policy if exists conversations_select_participant on public.conversations;
create policy conversations_select_participant on public.conversations
  for select using (auth.uid() = buyer_id or auth.uid() = seller_id);

drop policy if exists conversations_insert_participant on public.conversations;
create policy conversations_insert_participant on public.conversations
  for insert with check (auth.uid() = buyer_id or auth.uid() = seller_id);

drop policy if exists conversations_update_participant on public.conversations;
create policy conversations_update_participant on public.conversations
  for update using (auth.uid() = buyer_id or auth.uid() = seller_id)
  with check (auth.uid() = buyer_id or auth.uid() = seller_id);

drop policy if exists conversations_delete_participant on public.conversations;
create policy conversations_delete_participant on public.conversations
  for delete using (auth.uid() = buyer_id or auth.uid() = seller_id);

-- messages : seuls les participants de la conversation ; pas de UPDATE.
drop policy if exists messages_select_participant on public.messages;
create policy messages_select_participant on public.messages
  for select using (
    exists (
      select 1 from public.conversations c
      where c.id = messages.conversation_id
        and (c.buyer_id = auth.uid() or c.seller_id = auth.uid())
    )
  );

drop policy if exists messages_insert_participant on public.messages;
create policy messages_insert_participant on public.messages
  for insert with check (
    auth.uid() = sender_id
    and exists (
      select 1 from public.conversations c
      where c.id = messages.conversation_id
        and (c.buyer_id = auth.uid() or c.seller_id = auth.uid())
    )
  );

drop policy if exists messages_delete_own on public.messages;
create policy messages_delete_own on public.messages
  for delete using (auth.uid() = sender_id);

-- message_blocks : seul le participant qui bloque (et participant de
-- la conversation) peut voir / créer / retirer son blocage.
drop policy if exists message_blocks_select_blocker on public.message_blocks;
create policy message_blocks_select_blocker on public.message_blocks
  for select using (
    auth.uid() = blocked_by
    and exists (
      select 1 from public.conversations c
      where c.id = message_blocks.conversation_id
        and (c.buyer_id = auth.uid() or c.seller_id = auth.uid())
    )
  );

drop policy if exists message_blocks_insert_blocker on public.message_blocks;
create policy message_blocks_insert_blocker on public.message_blocks
  for insert with check (
    auth.uid() = blocked_by
    and exists (
      select 1 from public.conversations c
      where c.id = message_blocks.conversation_id
        and (c.buyer_id = auth.uid() or c.seller_id = auth.uid())
    )
  );

drop policy if exists message_blocks_delete_blocker on public.message_blocks;
create policy message_blocks_delete_blocker on public.message_blocks
  for delete using (auth.uid() = blocked_by);
