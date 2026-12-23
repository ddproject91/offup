"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { useFavorites } from "@/components/favorites/FavoritesProvider";
import { createClient } from "@/lib/supabase/client";
import EventCard from "@/components/EventCard";
import Icons from "@/components/Icons";
import { ddayInfo, posterClassFor, type EventRow } from "@/lib/events";
import { SENTIMENT_LABEL, fmtReviewDate, type ReviewRow } from "@/lib/reviews";

interface MyReview extends ReviewRow {
  eventTitle: string | null;
}

export default function MyPage() {
  const router = useRouter();
  const { user, loading: authLoading, logout } = useAuth();
  const { favoriteIds, loading: favLoading } = useFavorites();
  const [events, setEvents] = useState<EventRow[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [myReviews, setMyReviews] = useState<MyReview[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);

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

  useEffect(() => {
    if (!user) return;
    const supabase = createClient();
    let active = true;
    setReviewsLoading(true);
    supabase
      .from("reviews")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .then(async ({ data }) => {
        if (!active) return;
        const list = (data ?? []) as ReviewRow[];
        const eventIds = Array.from(new Set(list.map((r) => r.event_id)));
        const titles = new Map<string, string>();
        if (eventIds.length > 0) {
          const { data: evRows } = await supabase.from("events").select("id, title").in("id", eventIds);
          for (const e of evRows ?? []) titles.set(e.id as string, e.title as string);
        }
        if (!active) return;
        setMyReviews(list.map((r) => ({ ...r, eventTitle: titles.get(r.event_id) ?? null })));
        setReviewsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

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
            <img src="/logo.png" alt="OFF UP" className="brand-logo" />
          </a>
          <a href="/nearby" className="nav-nearby-link">내 주변</a>
          <div className="nav-cta">
            <button type="button" className="btn btn-ghost" onClick={() => logout()}>로그아웃</button>
          </div>
        </div>
      </nav>

      <div className="wrap mypage-wrap">
        <p className="section-label">MY</p>
        <h1>{user.nickname || user.email}님, 반가워요</h1>
        <p className="lede">찜한 행사와 내가 쓴 댓글을 모아봤어요.</p>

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

        <h2 className="list-title my-reviews-title">내가 쓴 댓글 ({myReviews.length})</h2>
        {reviewsLoading ? (
          <p className="feed-empty">불러오는 중...</p>
        ) : myReviews.length === 0 ? (
          <p className="feed-empty">아직 작성한 댓글이 없어요.</p>
        ) : (
          <ul className="my-review-list">
            {myReviews.map((r) => (
              <li key={r.id} className="my-review-item">
                <a href={`/events/${r.event_id}`} className="my-review-event">
                  {r.eventTitle ?? "삭제된 행사"}
                </a>
                <div className="my-review-head">
                  <span className="my-review-sentiment">{SENTIMENT_LABEL[r.sentiment]}</span>
                  <span className="my-review-date">{fmtReviewDate(r.created_at)}</span>
                </div>
                <p className="my-review-content">{r.content}</p>
              </li>
            ))}
          </ul>
        )}
      </div>

      <style>{`
        .mypage-wrap { padding-block: 48px 100px; }
        .mypage-wrap h1 { font-size: 26px; margin: 8px 0 12px; }
        .mypage-wrap .lede { font-size: 14px; color: var(--text-soft); margin-bottom: 36px; }
        .mypage-wrap .list-title { font-size: 16px; font-weight: 900; margin: 0 0 16px; }
        .mypage-wrap .list-title.my-reviews-title { margin-top: 48px; }
        .mypage-wrap .feed-empty a { color: var(--accent-deep); font-weight: 700; text-decoration: none; }
        .my-review-list { display: flex; flex-direction: column; gap: 14px; list-style: none; padding: 0; margin: 0; }
        .my-review-item {
          background: var(--surface); border: 1px solid var(--line); border-radius: 14px; padding: 16px;
        }
        .my-review-event {
          display: block; font-size: 14px; font-weight: 800; color: var(--text); text-decoration: none; margin-bottom: 8px;
        }
        .my-review-event:hover { color: var(--accent-deep); }
        .my-review-head { display: flex; align-items: baseline; gap: 10px; margin-bottom: 6px; }
        .my-review-sentiment { font-size: 13px; }
        .my-review-date { font-size: 11.5px; color: var(--text-faint); margin-left: auto; }
        .my-review-content { font-size: 13.5px; color: var(--text-soft); line-height: 1.55; margin: 0; white-space: pre-wrap; }
      `}</style>
    </div>
  );
}
