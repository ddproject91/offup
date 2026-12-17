"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import KakaoLoginButton from "@/components/auth/KakaoLoginButton";
import Icons from "@/components/Icons";

export default function LoginPage() {
  const router = useRouter();
  const { login, authError } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    const ok = await login(email, password);
    setSubmitting(false);
    if (ok) router.push("/");
  }

  return (
    <div className="auth-page">
      <Icons />
      <div className="wrap auth-wrap">
        <a href="/" className="brand">
          <img src="/logo.png" alt="OFF UP" className="brand-logo" />
        </a>
        <h1>로그인</h1>

        <form onSubmit={handleSubmit} className="auth-form">
          <label className="field">
            <span className="field-label">이메일</span>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">비밀번호</span>
            <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>

          {authError && <p className="auth-error">{authError}</p>}

          <button type="submit" className="btn btn-accent" disabled={submitting} style={{ justifyContent: "center" }}>
            {submitting ? "로그인 중..." : "로그인"}
          </button>

          <p className="auth-switch">
            아직 계정이 없으신가요? <a href="/signup">회원가입</a>
          </p>
        </form>

        <div className="auth-divider"><span>또는</span></div>
        <KakaoLoginButton />
      </div>

      <style>{`
        .auth-page { min-height: 100dvh; display: flex; align-items: center; background: var(--bg); }
        .auth-wrap { max-width: 400px; width: 100%; margin-inline: auto; padding-block: 60px; }
        .auth-wrap h1 { font-size: 24px; margin: 24px 0 24px; }
        .auth-form { display: flex; flex-direction: column; gap: 16px; }
        .field { display: flex; flex-direction: column; gap: 6px; }
        .field-label { font-size: 12.5px; font-weight: 700; color: var(--text-soft); }
        .field input {
          border: 1px solid var(--line); border-radius: 10px; padding: 10px 14px; font-size: 14px;
          font-family: var(--font-body); outline: none; background: var(--surface); color: var(--text);
        }
        .field input:focus { border-color: var(--accent); }
        .auth-error { color: var(--accent-deep); font-size: 13px; margin: 0; }
        .auth-switch { text-align: center; font-size: 13px; color: var(--text-soft); margin: 4px 0 0; }
        .auth-switch a { color: var(--accent-deep); font-weight: 700; text-decoration: none; }
        .auth-divider { display: flex; align-items: center; gap: 12px; margin: 24px 0; color: var(--text-faint); font-size: 12.5px; }
        .auth-divider::before, .auth-divider::after { content: ''; flex: 1; height: 1px; background: var(--line); }
        .kakao-btn {
          width: 100%; display: flex; align-items: center; justify-content: center; gap: 8px;
          background: #FEE500; color: #000; border: none; border-radius: 10px; padding: 12px 16px;
          font-family: var(--font-body); font-size: 14px; font-weight: 700; cursor: pointer;
          text-decoration: none; box-sizing: border-box;
        }
        .kakao-btn:hover { background: #FDD800; }
        .kakao-btn:disabled { opacity: 0.6; cursor: default; }
      `}</style>
    </div>
  );
}
