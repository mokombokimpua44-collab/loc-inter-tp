-- Images catalogue : réparation URLs Unsplash obsolètes (404), clichés inadaptés, paramètres CDN (net + léger).

UPDATE public.tools AS t
SET images = (
  SELECT array_agg(map.new_url ORDER BY map.ord)
  FROM (
    SELECT
      u.ord,
      CASE
        WHEN u.img NOT LIKE '%images.unsplash.com%' THEN u.img
        WHEN u.img LIKE '%photo-1504917595217%' THEN 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=1600&q=88'
        WHEN u.img LIKE '%photo-1542013936699%' THEN 'https://images.unsplash.com/photo-1585771724684-38269d6639fd?auto=format&fit=crop&w=1600&q=88'
        WHEN u.img LIKE '%photo-1581244277943%' THEN 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=1600&q=88'
        WHEN u.img LIKE '%photo-1581092160562%' THEN
          CASE t.slug
            WHEN 'vendee-nacelle-ciseaux-10m' THEN 'https://images.unsplash.com/photo-1565043666747-69f6646db940?auto=format&fit=crop&w=1600&q=88'
            WHEN 'vendee-scie-sol' THEN 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=1600&q=88'
            WHEN 'vendee-camera-canal' THEN 'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?auto=format&fit=crop&w=1600&q=88'
            ELSE 'https://images.unsplash.com/photo-1615873968403-89e068629265?auto=format&fit=crop&w=1600&q=88'
          END
        ELSE regexp_replace(u.img, '\?.*$', '?auto=format&fit=crop&w=1600&q=88')
      END AS new_url
    FROM unnest(t.images) WITH ORDINALITY AS u(img, ord)
  ) map
)
WHERE t.images IS NOT NULL
  AND cardinality(t.images) > 0;
