import { NextResponse, type NextRequest } from "next/server";

// 1단계: 카카오 인가 화면으로 보낸다. 이메일(account_email) 동의항목은 요청하지 않는다 —
// 그걸 요청하려면 카카오 "비즈 앱 전환" 심사가 필요한데, 저희는 닉네임/프로필사진만 쓴다.
export async function GET(request: NextRequest) {
  const clientId = process.env.KAKAO_REST_API_KEY;
  if (!clientId) {
    return new NextResponse("KAKAO_REST_API_KEY 환경변수가 설정되지 않았습니다.", { status: 500 });
  }

  const redirectUri = `${new URL(request.url).origin}/api/auth/kakao/oidc`;
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid profile_nickname profile_image",
  });

  return NextResponse.redirect(`https://kauth.kakao.com/oauth/authorize?${params.toString()}`);
}
