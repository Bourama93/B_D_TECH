-- B_D_Tech – Base de données Supabase. À coller dans Supabase > SQL Editor > Run

-- Contenus du site (services et réalisations) au format JSON
create table content (key text primary key, data jsonb not null default '[]');

-- Commandes clients : un code client relie les commandes à leur propriétaire
create table orders (
  id uuid primary key default gen_random_uuid(),
  client text not null, code text not null, service text not null,
  statut text not null default 'Reçue', created_at timestamptz not null default now()
);

-- Recherche rapide par code client
create index on orders (upper(code));

-- Sécurité : accès contrôlé ligne par ligne (RLS)
alter table content enable row level security;
alter table orders enable row level security;

-- Tout le monde peut lire les contenus ; seul l’administrateur connecté peut modifier
create policy "lecture publique" on content for select using (true);
create policy "admin gere contenus" on content for all to authenticated using (true) with check (true);
create policy "admin gere commandes" on orders for all to authenticated using (true) with check (true);

-- Fonction publique : un client voit uniquement les commandes de son code, sans accès direct à la table
create function get_orders(p_code text) returns table (service text, statut text, created_at timestamptz)
language sql security definer set search_path = public as $$
  select service, statut, created_at from orders where upper(code) = upper(trim(p_code)) order by created_at desc
$$;
revoke all on function get_orders(text) from public;
grant execute on function get_orders(text) to anon, authenticated;
