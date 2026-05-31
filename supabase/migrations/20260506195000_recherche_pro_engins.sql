-- LOC INTER TP — Recherche Pro : filtres enseigne/marque + RPC PostGIS + budget quantité.

-- Champs métier (partenaires Loxam/Kiloutou, etc.)
alter table public.engins
  add column if not exists enseigne text,
  add column if not exists marque text;

comment on column public.engins.enseigne is 'Enseigne / réseau : Loxam, Kiloutou, etc.';
comment on column public.engins.marque is 'Marque constructeur : JCB, CAT, etc.';

create index if not exists engins_enseigne_idx on public.engins (enseigne)
  where enseigne is not null;
create index if not exists engins_marque_idx on public.engins (marque)
  where marque is not null;

-- RPC : recherche avancée (type/marque/enseigne, prix, budget pour quantité, rayon km)
create or replace function public.search_engins_pro (
  p_type text default null,
  p_enseigne text default null,
  p_marque text default null,
  p_min_prix numeric default null,
  p_max_prix numeric default null,
  p_quantite int default 1,
  p_budget_max numeric default null,
  p_user_lat double precision default null,
  p_user_lng double precision default null,
  p_distance_km numeric default null,
  p_limit int default 40
)
returns table (
  id uuid,
  type text,
  ville text,
  prix_jour numeric,
  tel text,
  enseigne text,
  marque text,
  distance_km numeric
)
language plpgsql
stable
set search_path = public
as $$
declare
  q int := greatest(1, least(coalesce(p_quantite, 1), 1000));
  lim int := greatest(1, least(coalesce(p_limit, 40), 200));
  budget_jour numeric := case
    when p_budget_max is null then null
    else (p_budget_max / 30.0)
  end;
  ref geography := case
    when p_user_lat is null or p_user_lng is null then null
    else st_setsrid(st_makepoint(p_user_lng, p_user_lat), 4326)::geography
  end;
begin
  return query
  select
    e.id,
    e.type,
    e.ville,
    e.prix_jour,
    e.tel,
    e.enseigne,
    e.marque,
    case
      when ref is null or e.location is null then null
      else round((st_distance(e.location, ref) / 1000.0)::numeric, 2)
    end as distance_km
  from public.engins e
  where 1=1
    and (p_type is null or e.type ilike ('%' || p_type || '%'))
    and (p_enseigne is null or p_enseigne = '' or e.enseigne = p_enseigne)
    and (p_marque is null or p_marque = '' or e.marque ilike ('%' || p_marque || '%'))
    and (p_min_prix is null or e.prix_jour >= p_min_prix)
    and (p_max_prix is null or e.prix_jour <= p_max_prix)
    -- Budget mensuel → budget/jour, puis contrainte prix_jour × quantité.
    and (budget_jour is null or (e.prix_jour * q) <= budget_jour)
    -- Rayon (km) si coordonnées dispo.
    and (
      p_distance_km is null
      or ref is null
      or e.location is null
      or st_dwithin(e.location, ref, (p_distance_km * 1000)::double precision)
    )
  order by
    -- si géoloc, trier par distance, sinon par prix
    case when ref is null or e.location is null then null else st_distance(e.location, ref) end asc nulls last,
    e.prix_jour asc
  limit lim;
end;
$$;

comment on function public.search_engins_pro (
  text, text, text, numeric, numeric, int, numeric, double precision, double precision, numeric, int
) is 'Recherche pro engins : filtres + budget/quantité + ST_DWithin (km).';

grant execute on function public.search_engins_pro (
  text, text, text, numeric, numeric, int, numeric, double precision, double precision, numeric, int
) to anon, authenticated, service_role;

