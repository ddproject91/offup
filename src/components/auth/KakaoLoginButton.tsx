export default function KakaoLoginButton() {
  return (
    <a href="/api/auth/kakao" className="kakao-btn">
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path
          fill="#000"
          fillOpacity="0.85"
          d="M12 3C6.48 3 2 6.49 2 10.8c0 2.76 1.86 5.19 4.66 6.58-.2.76-.73 2.74-.84 3.17-.13.53.2.52.42.38.17-.11 2.7-1.84 3.8-2.6.63.09 1.28.14 1.96.14 5.52 0 10-3.49 10-7.8S17.52 3 12 3z"
        />
      </svg>
      카카오로 계속하기
    </a>
  );
}
