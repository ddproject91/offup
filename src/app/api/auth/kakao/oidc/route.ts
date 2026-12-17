import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// 2단계: 카카오가 돌려준 code를 ID 토큰으로 교환하고, 그 토큰으로 Supabase에 로그인한다.
// supabase.auth.signInWithOAuth의 카카오 제공자는 account_email 동의항목을 무조건 요청하도록
// 고정돼 있어서(카카오 KOE205 에러 원인) 쓸 수 없었다 — 이 OIDC 경로는 openid + 우리가 설정한
// 동의항목만 요청하므로 이메일 없이도 작동한다.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=kakao`);
  }

  const clientId = process.env.KAKAO_REST_API_KEY;
  const clientSecret = process.env.KAKAO_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return new NextResponse("카카오 로그인 환경변수가 설정되지 않았습니다.", { status: 500 });
  }

  const redirectUri = `${origin}/api/auth/kakao/oidc`;
  const tokenRes = await fetch("https://kauth.kakao.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      code,
    }),
  });
  const tokenData: { id_token?: string } = await tokenRes.json();
  if (!tokenRes.ok || !tokenData.id_token) {
    return NextResponse.redirect(`${origin}/login?error=kakao`);
  }

  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        },
      },
    },
  );

  const { error } = await supabase.auth.signInWithIdToken({
    provider: "kakao",
    token: tokenData.id_token,
  });
  if (error) {
    return NextResponse.redirect(`${origin}/login?error=kakao`);
  }

  return NextResponse.redirect(origin);
}
