import { notFound } from "next/navigation";
import { getSupabasePublic } from "@/lib/supabasePublic";
import {
  CATEGORY_LABEL, fmtPeriod, fmtLocation, ddayInfo, posterClassFor, parseHashtags, splitParagraphs,
  type EventRow,
} from "@/lib/events";
import Icons from "@/components/Icons";
import AuthHeaderActions from "@/components/auth/AuthHeaderActions";
import FavoriteButton from "@/components/favorites/FavoriteButton";
import ReviewsSection from "@/components/reviews/ReviewsSection";

export const revalidate = 60;

export default async function EventDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = getSupabasePublic();
  if (!supabase) notFound();

  const { data } = await supabase
    .from("events")
    .select("*")
    .eq("id", id)
    .eq("published", true)
    .maybeSingle();
  if (!data) notFound();

  const ev = data as EventRow;
  const dday = ddayInfo(ev.start_date, ev.end_date);
  const hashtags = parseHashtags(ev.hashtags);

  return (
    <>
      <Icons />

      <nav className="nav">
        <div className="wrap nav-row">
          <a href="/" className="brand">
            <img src="/logo.png" alt="OFF UP" className="brand-logo" />
          </a>
          <a href="/nearby" className="nav-nearby-link">내 주변</a>
          <AuthHeaderActions />
        </div>
      </nav>

      <div className="wrap detail-wrap">
        <a href="/events" className="back-link">← 전체 행사 보기</a>

        <div className="detail-grid">
          <div
            className={ev.image_url ? "detail-image poster" : `detail-image poster ${posterClassFor(0)}`}
            style={ev.image_url ? { backgroundImage: `url('${ev.image_url}')` } : undefined}
          />
          <div className="detail-body">
            <div className="card-badges">
              <div className="card-badges-left">
                <span className="card-cat-badge">{CATEGORY_LABEL[ev.category]}</span>
                {dday && <span className="card-dday-badge">{dday}</span>}
              </div>
              <FavoriteButton eventId={ev.id} />
            </div>
            <p className="card-period num">{fmtPeriod(ev.start_date, ev.end_date)}</p>
            <h1>{ev.title}</h1>
            <p className="detail-loc">{fmtLocation(ev.sido, ev.sigungu, ev.place)}</p>
            {hashtags.length > 0 && (
              <p className="card-tags">{hashtags.map((t) => `#${t}`).join(" ")}</p>
            )}
            {ev.intro && (
              <div className="detail-intro">
                {splitParagraphs(ev.intro).map((para, i) => (
                  <p key={i}>
                    {para.split("\n").map((line, j, arr) => (
                      <span key={j}>
                        {line}
                        {j < arr.length - 1 && <br />}
                      </span>
                    ))}
                  </p>
                ))}
              </div>
            )}
            {ev.source_url && (
              <a className="btn btn-accent" href={ev.source_url} target="_blank" rel="noopener noreferrer">
                공식 정보 보러가기 →
              </a>
            )}
          </div>
        </div>

        <ReviewsSection eventId={ev.id} />
      </div>

      <footer>
        <p>OFF UP · 서비스 준비 중인 플랫폼입니다.</p>
      </footer>
    </>
  );
}
