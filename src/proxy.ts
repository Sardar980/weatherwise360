import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();
  const pathname = request.nextUrl.pathname;
  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");
  const isSettingsRoute = pathname === "/settings" || pathname.startsWith("/settings/");

  if (user) {
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("is_blocked")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError || profile?.is_blocked === true || !profile) {
      await supabase.auth.signOut();
      const blockedResponse = NextResponse.redirect(new URL("/login?blocked=1", request.url));
      response.cookies.getAll().forEach(cookie => blockedResponse.cookies.set(cookie));
      return blockedResponse;
    }

    if (isAdminRoute) {
      const { data: isAdmin, error } = await supabase.rpc("is_current_user_admin");
      if (error || isAdmin !== true) {
        return NextResponse.redirect(new URL("/", request.url));
      }
    }
  }

  if ((isSettingsRoute || isAdminRoute) && !user) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|mp3|ogg|wav|m4a|txt|json|ico|webmanifest)$).*)",
  ],
};
