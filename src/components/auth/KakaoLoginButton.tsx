"use client";

import { useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";

export default function KakaoLoginButton() {
  const { loginWithKakao } = useAuth();
  const [pending, setPending] = useState(false);

  async function handleClick() {
    setPending(true);
    await loginWithKakao();
    // 성공 시 카카오 인증 화면으로 리다이렉트되므로 pending 해제는 보통 불필요.
  }

  return (
    <button type="button" className="kakao-btn" onClick={handleClick} disabled={pending}>
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path
          fill="#000"
          fillOpacity="0.85"
          d="M12 3C6.48 3 2 6.49 2 10.8c0 2.76 1.86 5.19 4.66 6.58-.2.76-.73 2.74-.84 3.17-.13.53.2.52.42.38.17-.11 2.7-1.84 3.8-2.6.63.09 1.28.14 1.96.14 5.52 0 10-3.49 10-7.8S17.52 3 12 3z"
        />
      </svg>
      카카오로 계속하기
    </button>
  );
}
