"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { useFavorites } from "@/components/favorites/FavoritesProvider";
import { createClient } from "@/lib/supabase/client";
import EventCard from "@/components/EventCard";
import Icons from "@/components/Icons";
import { ddayInfo, posterClassFor, type EventRow } from "@/lib/events";

export default function MyPage() {
  const router = useRouter();
  const { user, loading: authLoading, logout } = useAuth();
  const { favoriteIds, loading: favLoading } = useFavorites();
  const [events, setEvents] = useState<EventRow[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) router.push("/login");
  }, [authLoading, user, router]);

  useEffect(() => {
    if (favLoading) return;
    const ids = Array.from(favoriteIds);
    if (ids.length === 0) {
      setEvents([]);
      setEventsLoading(false);
      return;
    }
    const supabase = createClient();
    let active = true;
    setEventsLoading(true);
    supabase
      .from("events")
      .select("*")
      .in("id", ids)
      .then(({ data }) => {
        if (!active) return;
        setEvents((data ?? []) as EventRow[]);
        setEventsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [favoriteIds, favLoading]);

  const live = useMemo(() => {
    return events
      .map((ev, i) => ({ ev, dday: ddayInfo(ev.start_date, ev.end_date), posterClass: posterClassFor(i) }))
      .filter((x): x is { ev: EventRow; dday: string; posterClass: string } => x.dday !== null);
  }, [events]);

  if (authLoading || !user) return null;

  return (
    <div className="mypage">
      <Icons />
      <nav className="nav">
        <div className="wrap nav-row">
          <a href="/" className="brand">
            <svg viewBox="0 0 120 120"><use href="#cup" /></svg>
            OFF <span className="accent">UP</span>
          </a>
          <div className="nav-cta">
            <button type="button" className="btn btn-ghost" onClick={() => logout()}>로그아웃</button>
          </div>
        </div>
      </nav>

      <div className="wrap mypage-wrap">
        <p className="section-label">MY</p>
        <h1>{user.nickname || user.email}님, 반가워요</h1>
        <p className="lede">찜한 행사를 모아봤어요. 작성한 후기는 곧 여기서 모아보실 수 있어요.</p>

        <h2 className="list-title">찜한 행사 ({live.length})</h2>
        {favLoading || eventsLoading ? (
          <p className="feed-empty">불러오는 중...</p>
        ) : live.length === 0 ? (
          <p className="feed-empty">
            아직 찜한 행사가 없어요. <a href="/events">행사 둘러보기 →</a>
          </p>
        ) : (
          <div className="feed-grid">
            {live.map(({ ev, dday, posterClass }) => (
              <EventCard key={ev.id} ev={ev} dday={dday} posterClass={posterClass} />
            ))}
          </div>
        )}
      </div>

      <style>{`
        .mypage-wrap { padding-block: 48px 100px; }
        .mypage-wrap h1 { font-size: 26px; margin: 8px 0 12px; }
        .mypage-wrap .lede { font-size: 14px; color: var(--text-soft); margin-bottom: 36px; }
        .mypage-wrap .list-title { font-size: 16px; font-weight: 900; margin: 0 0 16px; }
        .mypage-wrap .feed-empty a { color: var(--accent-deep); font-weight: 700; text-decoration: none; }
      `}</style>
    </div>
  );
}
