"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { createClient } from "@/lib/supabase/client";
import {
  SENTIMENT_LABEL,
  SENTIMENT_OPTIONS,
  fmtReviewDate,
  type ReviewRow,
  type Sentiment,
} from "@/lib/reviews";

interface ReviewWithNickname extends ReviewRow {
  nickname: string;
}

export default function ReviewsSection({ eventId }: { eventId: string }) {
  const { user } = useAuth();
  const [supabase] = useState(() => createClient());
  const [reviews, setReviews] = useState<ReviewWithNickname[]>([]);
  const [loading, setLoading] = useState(true);
  const [sentiment, setSentiment] = useState<Sentiment | null>(null);
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const { data: rows } = await supabase
      .from("reviews")
      .select("*")
      .eq("event_id", eventId)
      .order("created_at", { ascending: false });
    const list = (rows ?? []) as ReviewRow[];

    const userIds = Array.from(new Set(list.map((r) => r.user_id)));
    const nicknames = new Map<string, string>();
    if (userIds.length > 0) {
      const { data: profiles } = await supabase.from("profiles").select("id, nickname").in("id", userIds);
      for (const p of profiles ?? []) nicknames.set(p.id as string, p.nickname as string);
    }

    setReviews(list.map((r) => ({ ...r, nickname: nicknames.get(r.user_id) || "익명" })));
    setLoading(false);
  }, [supabase, eventId]);

  useEffect(() => {
    load();
  }, [load]);

  const myReview = useMemo(
    () => (user ? reviews.find((r) => r.user_id === user.id) ?? null : null),
    [reviews, user],
  );

  useEffect(() => {
    if (myReview) {
      setSentiment(myReview.sentiment);
      setContent(myReview.content);
    }
  }, [myReview]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !sentiment || !content.trim()) return;
    setSaving(true);
    setError(null);
    const { error: err } = await supabase
      .from("reviews")
      .upsert(
        { event_id: eventId, user_id: user.id, sentiment, content: content.trim() },
        { onConflict: "event_id,user_id" },
      );
    setSaving(false);
    if (err) {
      setError("댓글 저장에 실패했어요. 다시 시도해주세요.");
      return;
    }
    await load();
  }

  async function handleDelete() {
    if (!user) return;
    setSaving(true);
    await supabase.from("reviews").delete().eq("event_id", eventId).eq("user_id", user.id);
    setSaving(false);
    setSentiment(null);
    setContent("");
    await load();
  }

  return (
    <div className="reviews-section">
      <h2 className="list-title">댓글{reviews.length > 0 && ` (${reviews.length})`}</h2>

      {user ? (
        <form className="review-form" onSubmit={handleSubmit}>
          <div className="review-sentiment-row">
            {SENTIMENT_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className={`review-sentiment-btn${sentiment === opt.value ? " on" : ""}`}
                onClick={() => setSentiment(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <textarea
            className="review-textarea"
            placeholder="이 행사에 대한 생각을 남겨주세요"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            maxLength={500}
          />
          <div className="review-form-foot">
            {myReview && (
              <button type="button" className="btn btn-ghost" onClick={handleDelete} disabled={saving}>
                내 댓글 삭제
              </button>
            )}
            <button
              type="submit"
              className="btn btn-accent"
              disabled={saving || !sentiment || !content.trim()}
            >
              {myReview ? "댓글 수정" : "댓글 남기기"}
            </button>
          </div>
          {error && <p className="review-error">{error}</p>}
        </form>
      ) : (
        <p className="review-login-cta">
          <a href="/login">로그인</a> 후 댓글을 남길 수 있어요.
        </p>
      )}

      {loading ? (
        <p className="feed-empty">불러오는 중...</p>
      ) : reviews.length === 0 ? (
        <p className="feed-empty">아직 댓글이 없어요. 첫 댓글을 남겨보세요.</p>
      ) : (
        <ul className="review-list">
          {reviews.map((r) => (
            <li key={r.id} className="review-item">
              <div className="review-item-head">
                <span className="review-sentiment-tag">{SENTIMENT_LABEL[r.sentiment]}</span>
                <span className="review-author">{r.nickname}</span>
                <span className="review-date">{fmtReviewDate(r.created_at)}</span>
              </div>
              <p className="review-content">{r.content}</p>
            </li>
          ))}
        </ul>
      )}

      <style>{`
        .reviews-section { margin-top: 48px; padding-top: 32px; border-top: 1px solid var(--line); }
        .review-form {
          display: flex; flex-direction: column; gap: 12px; background: var(--surface);
          border: 1px solid var(--line); border-radius: 16px; padding: 18px; margin-bottom: 24px;
        }
        .review-sentiment-row { display: flex; gap: 8px; flex-wrap: wrap; }
        .review-sentiment-btn {
          font-size: 13px; font-weight: 700; padding: 8px 14px; border-radius: 999px;
          border: 1.5px solid var(--line); background: var(--surface-2); color: var(--text-soft); cursor: pointer;
        }
        .review-sentiment-btn.on { border-color: var(--accent); color: var(--text); background: var(--spark); }
        .review-textarea {
          border: 1px solid var(--line); border-radius: 10px; padding: 10px 14px; font-size: 14px;
          font-family: var(--font-body); outline: none; background: var(--bg); color: var(--text);
          min-height: 80px; resize: vertical;
        }
        .review-textarea:focus { border-color: var(--accent); }
        .review-form-foot { display: flex; justify-content: flex-end; gap: 10px; }
        .review-error { color: var(--accent-deep); font-size: 13px; margin: 0; }
        .review-login-cta { font-size: 13.5px; color: var(--text-soft); margin-bottom: 24px; }
        .review-login-cta a { color: var(--accent-deep); font-weight: 700; text-decoration: none; }
        .review-list { display: flex; flex-direction: column; gap: 16px; list-style: none; padding: 0; margin: 0; }
        .review-item { border-bottom: 1px solid var(--line); padding-bottom: 16px; }
        .review-item:last-child { border-bottom: none; padding-bottom: 0; }
        .review-item-head { display: flex; align-items: baseline; gap: 10px; margin-bottom: 6px; }
        .review-sentiment-tag { font-size: 13px; }
        .review-author { font-size: 12.5px; font-weight: 700; color: var(--text); }
        .review-date { font-size: 11.5px; color: var(--text-faint); margin-left: auto; }
        .review-content { font-size: 13.5px; color: var(--text-soft); line-height: 1.55; margin: 0; white-space: pre-wrap; }
      `}</style>
    </div>
  );
}
