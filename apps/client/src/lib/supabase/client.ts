import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getPublicEnv } from "@/lib/env";

/**
 * Type explicite avec les génériques par défaut (`<any, "public">`) pour
 * matcher exactement ce que `createBrowserClient(url, key)` infère sans args
 * additionnels. `ReturnType<typeof createBrowserClient>` part sur l'overload
 * deprecated et casse l'inférence aux call sites (`Binding 'data' implicitly any`).
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SupabaseBrowserClient = SupabaseClient<any, "public">;

/**
 * Client Supabase **navigateur** pour Next.js App Router.
 * Préférez ceci à `createClient` de `@supabase/supabase-js` seul : la session (cookies)
 * reste cohérente avec les routes serveur (`@supabase/ssr`).
 *
 * Variables : `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (voir `getPublicEnv`).
 *
 * Tolérance dev :
 *   Si les env publiques sont absentes (poste sans `.env.local` Supabase configuré),
 *   on retourne un **stub silencieux** plutôt que de throw `@supabase/ssr: Your project's
 *   URL and API key are required`. Cela évite que chaque composant client (SiteHeaderAuth,
 *   ToolAvailabilitySection, AuthCard, etc.) déclenche un unhandledRejection qui remonte
 *   à l'`error.tsx` boundary ("Une erreur s'est produite").
 *   En production, on lève une erreur claire — un déploiement sans Supabase est une
 *   anomalie qu'on doit voir tout de suite.
 */
export function createClient(): SupabaseBrowserClient {
  const { supabaseUrl, supabaseAnonKey } = getPublicEnv();
  if (!supabaseUrl || !supabaseAnonKey) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "Supabase non configuré : NEXT_PUBLIC_SUPABASE_URL et NEXT_PUBLIC_SUPABASE_ANON_KEY sont requis en production."
      );
    }
    warnSupabaseMissingOnce();
    return getStubClient();
  }
  return createBrowserClient(supabaseUrl, supabaseAnonKey);
}

let _warned = false;
function warnSupabaseMissingOnce() {
  if (_warned) return;
  _warned = true;
  if (typeof console !== "undefined") {
    console.warn(
      "[supabase/client] NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY manquants — utilisation d'un stub no-op (dev uniquement)."
    );
  }
}

let _stub: SupabaseBrowserClient | null = null;

/**
 * Stub minimal compatible avec les usages effectifs dans le client :
 *   `auth.getUser/getSession/signOut/onAuthStateChange/...`
 *   `from(...).select(...).eq(...).maybeSingle()` (await => { data: null, error })
 *   `channel(...).on(...).subscribe()` + `removeChannel(...)`
 *   `storage.from(...)`
 */
function getStubClient(): SupabaseBrowserClient {
  if (_stub) return _stub;

  const stubError = {
    message: "Supabase non configuré (mode dev sans env publiques).",
    code: "supabase_not_configured",
  };

  // Chainable thenable : `.foo.bar(x).baz()` puis `await` → résout en { data: null, error }
  const makeChainable = (): unknown => {
    const target: { (...args: unknown[]): unknown } = function noop() {
      return chain;
    };
    const chain: unknown = new Proxy(target, {
      get(_t, prop) {
        if (prop === "then") {
          return (resolve: (v: unknown) => unknown) =>
            resolve({ data: null, error: stubError });
        }
        if (prop === "catch" || prop === "finally") return undefined;
        if (prop === "subscribe") {
          return () => ({ unsubscribe: () => {} });
        }
        if (prop === "unsubscribe") return () => {};
        if (prop === Symbol.toPrimitive) return () => "[SupabaseStub]";
        return chain;
      },
      apply() {
        return chain;
      },
    });
    return chain;
  };

  const auth = {
    getUser: () =>
      Promise.resolve({ data: { user: null }, error: null as null }),
    getSession: () =>
      Promise.resolve({ data: { session: null }, error: null as null }),
    getClaims: () =>
      Promise.resolve({ data: { claims: null }, error: null as null }),
    signOut: () => Promise.resolve({ error: null as null }),
    signInWithPassword: () =>
      Promise.resolve({ data: null, error: stubError }),
    signInWithOAuth: () => Promise.resolve({ data: null, error: stubError }),
    signUp: () => Promise.resolve({ data: null, error: stubError }),
    resetPasswordForEmail: () =>
      Promise.resolve({ data: null, error: stubError }),
    updateUser: () => Promise.resolve({ data: null, error: stubError }),
    exchangeCodeForSession: () =>
      Promise.resolve({ data: null, error: stubError }),
    onAuthStateChange: () => ({
      data: { subscription: { unsubscribe: () => {} } },
    }),
  };

  const channelLike = {
    on: () => channelLike,
    subscribe: () => ({ unsubscribe: () => {} }),
    unsubscribe: () => {},
  };

  const stub = {
    auth,
    from: () => makeChainable(),
    rpc: () => makeChainable(),
    channel: () => channelLike,
    removeChannel: () => {},
    removeAllChannels: () => {},
    storage: { from: () => makeChainable() },
  } as unknown as SupabaseBrowserClient;

  _stub = stub;
  return stub;
}
