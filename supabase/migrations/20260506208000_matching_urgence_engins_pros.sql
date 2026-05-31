-- LOC INTER TP — Matching urgence (engins + pros) avec score pondéré.
-- Poids par défaut : Distance 40% + Note 30% + Prix 20% + Dispo 10%.

create extension if not exists postgis;

create or replace function public.match_urgence_engins (
  p_query text,
  p_user_lat double precision,
  p_user_lng double precision,
  p_city text default null,
  p_type text default null,
  p_hours int default 24,
  p_limit int default 10
)
returns table (
  engin_id uuid,
  engin_type text,
  engin_ville text,
  prix_jour numeric,
  tel text,
  pro_id uuid,
  pro_name text,
  note_avg numeric,
  distance_km numeric,
  dispo_24h boolean,
  score numeric
)
language plpgsql
stable
set search_path = public
as $$
declare
  ref geography := st_setsrid(st_makepoint(p_user_lng, p_user_lat), 4326)::geography;
  lim int := greatest(1, least(coalesce(p_limit, 10), 50));
  horizon interval := (greatest(coalesce(p_hours, 24), 1)::text || ' hours')::interval;
  max_km numeric := 50; -- normalisation distance (au-delà = score distance ~0)
begin
  return query
  with base as (
    select
      e.id as engin_id,
      e.type as engin_type,
      e.ville as engin_ville,
      e.prix_jour,
      e.tel,
      coalesce(e.user_id, e.published_by) as pro_id,
      p.full_name as pro_name,
      -- note moyenne (quality/delay/price)
      round((
        coalesce(p.rating_quality, 0) +
        coalesce(p.rating_delay, 0) +
        coalesce(p.rating_price, 0)
      ) / 3.0, 2) as note_avg,
      case
        when e.location is null then null
        else round((st_distance(e.location, ref) / 1000.0)::numeric, 2)
      end as distance_km,
      -- dispo 24h : pas de réservation active qui chevauche [now, now+horizon)
      not exists (
        select 1
        from public.engin_reservations r
        where r.engin_id = e.id
          and r.status in ('pending', 'confirmed')
          and tstzrange(r.start_at, r.end_at, '[)') && tstzrange(now(), now() + horizon, '[)')
      ) as dispo_24h
    from public.engins e
    left join public.profiles p on p.id = coalesce(e.user_id, e.published_by)
    where e.availability = 'available'
      and (p_type is null or e.type ilike ('%' || p_type || '%'))
      and (p_city is null or p_city = '' or e.ville ilike ('%' || p_city || '%'))
  ),
  price_bounds as (
    select
      min(prix_jour) as pmin,
      max(prix_jour) as pmax
    from base
    where prix_jour is not null
  )
  select
    b.engin_id,
    b.engin_type,
    b.engin_ville,
    b.prix_jour,
    b.tel,
    b.pro_id,
    b.pro_name,
    b.note_avg,
    b.distance_km,
    b.dispo_24h,
    -- score final (0..1 env)
    round((
      -- Distance (40%) : 1 si 0 km, 0 si >= max_km
      0.40 * coalesce(greatest(0, 1 - (coalesce(b.distance_km, max_km) / max_km)), 0)
      +
      -- Note (30%) : note/5
      0.30 * coalesce(least(greatest(b.note_avg, 0), 5) / 5.0, 0)
      +
      -- Prix (20%) : inverse normalisé
      0.20 * (
        case
          when pb.pmin is null or pb.pmax is null or pb.pmax = pb.pmin then 0.5
          else 1 - least(greatest((b.prix_jour - pb.pmin) / nullif(pb.pmax - pb.pmin, 0), 0), 1)
        end
      )
      +
      -- Dispo (10%)
      0.10 * (case when b.dispo_24h then 1 else 0 end)
    )::numeric, 4) as score
  from base b
  cross join price_bounds pb
  order by score desc nulls last, b.distance_km asc nulls last
  limit lim;
end;
$$;

comment on function public.match_urgence_engins (text, double precision, double precision, text, text, int, int) is
  'Matching urgence engins/pros : distance+note+prix+dispo (24h).';

grant execute on function public.match_urgence_engins (text, double precision, double precision, text, text, int, int)
  to anon, authenticated, service_role;

