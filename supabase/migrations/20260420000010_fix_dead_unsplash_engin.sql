-- Remplace une photo Unsplash retirée (404) utilisée pour les engins de chantier.
UPDATE public.tools AS t
SET images = (
  SELECT coalesce(
    array_agg(
      replace(x.img, 'photo-1590644368507-1d8090c8a8b0', 'photo-1559827260-dc66d52bef19')
      ORDER BY x.ord
    ),
    ARRAY[]::text[]
  )
  FROM unnest(coalesce(t.images, ARRAY[]::text[])) WITH ORDINALITY AS x(img, ord)
)
WHERE t.images IS NOT NULL
  AND cardinality(t.images) > 0
  AND EXISTS (
    SELECT 1 FROM unnest(t.images) AS i WHERE i LIKE '%1590644368507-1d8090c8a8b0%'
  );
