import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { getPublicEnv } from "@/lib/env";

const protectedPrefixes = ["/dashboard", "/admin", "/account"];

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;

  let supabaseResponse = NextResponse.next({ request });

  const { supabaseUrl, supabaseAnonKey } = getPublicEnv();

  if (!supabaseUrl || !supabaseAnonKey) {
    return supabaseResponse;
  }

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (protectedPrefixes.some((p) => path.startsWith(p)) && !user) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", path);
    return NextResponse.redirect(login);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    /**
     * Exclut les assets statiques (et leurs 404 éventuels comme
     * `/assets/fonts/Inter-*.woff2` demandés par d'anciens SW Workbox ou par
     * des extensions navigateur) afin d'éviter le round-trip Supabase auth
     * et ses 3 s de latence sur chaque fetch font/image.
     */
    "/((?!_next/static|_next/image|_next/data|favicon.ico|manifest.webmanifest|sw.js|workbox-.*|fallback-.*|robots.txt|sitemap.xml|assets/|brand/|icons/|images/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|woff2?|ttf|otf|eot|css|js|map|json)$).*)",
  ],
};
