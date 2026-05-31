/**
 * Point d’entrée serveur / partagé : **sans** l’instance browser `supabase`
 * (sinon import serveur → fuite du module `"use client"`).
 *
 * - Navigateur + singleton Realtime : `import { supabase } from "@/lib/supabase/browser"`
 * - Factory navigateur : `import { createClient } from "@/lib/supabase/client"`
 */
export { createClient } from "./client";
