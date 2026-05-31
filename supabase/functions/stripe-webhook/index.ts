/**
 * Edge Function optionnelle : dupliquer la logique du webhook Next.js
 * ou appeler l’URL /api/stripe/webhook via Stripe (non recommandé en double).
 *
 * Déploiement : `supabase functions deploy stripe-webhook --no-verify-jwt`
 * Variables : STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, SUPABASE_SERVICE_ROLE_KEY
 */
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

serve(() => {
  return new Response(
    JSON.stringify({
      ok: true,
      hint: "Préférez le webhook Next.js /api/stripe/webhook sur Vercel.",
    }),
    { headers: { "Content-Type": "application/json" } }
  );
});
