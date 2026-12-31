"use client";

import { useAuth } from "@/components/auth/AuthProvider";

interface NavProps {
  active?: "events" | "nearby" | "mypage";
  mode?: "off" | "up";
  onModeChange?: (mode: "off" | "up") => void;
}

export default function Nav({ active, mode, onModeChange }: NavProps) {
  const { user } = useAuth();
  const myPageHref = user ? "/mypage" : "/login";

  return (
    <nav className="nav">
      <div className="wrap nav-row">
        <a href="/" className="brand">
          <img src="/logo.png" alt="OFF UP" className="brand-logo" />
        </a>
        <div className="search-wrap">
          <svg viewBox="0 0 24 24"><use href="#search" /></svg>
          <input type="text" placeholder="행사·지역·테마·이름으로 검색하세요" />
        </div>
        <div className="nav-right">
          <div className="nav-links">
            <a href="/events" className={active === "events" ? "nav-link on" : "nav-link"}>전체행사</a>
            <a href="/nearby" className={active === "nearby" ? "nav-link on" : "nav-link"}>우리동네</a>
            <a href={myPageHref} className={active === "mypage" ? "nav-link on" : "nav-link"}>마이페이지</a>
          </div>
          {mode && onModeChange && (
            <div className="mode-switch mode-switch-nav" data-active={mode}>
              <span className="mode-thumb" />
              <button
                type="button"
                className={mode === "off" ? "mode-btn on" : "mode-btn"}
                onClick={() => onModeChange("off")}
              >
                OFF
              </button>
              <button
                type="button"
                className={mode === "up" ? "mode-btn on" : "mode-btn"}
                onClick={() => onModeChange("up")}
              >
                UP
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
