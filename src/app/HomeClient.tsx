"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import Link from "next/link";
import Icons from "@/components/Icons";
import EventCard from "@/components/EventCard";
import AuthHeaderActions from "@/components/auth/AuthHeaderActions";
import FavoriteButton from "@/components/favorites/FavoriteButton";
import {
  CATEGORY_LABEL, CATEGORY_OPTIONS, fmtPeriod, fmtLocation, ddayInfo, posterClassFor, parseHashtags,
  type EventRow,
} from "@/lib/events";
import { fmtPostDate, fmtPeriodRange, type UpPost } from "@/lib/upPosts";

const CAL_DOW = ["월", "화", "수", "목", "금", "토", "일"];

interface CalCell {
  date: Date;
  day: number;
  out: boolean;
}

function dateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function buildCalendarGrid(year: number, month: number): CalCell[] {
  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7; // Monday = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: CalCell[] = [];
  for (let i = firstWeekday; i > 0; i--) {
    const d = new Date(year, month, 1 - i);
    cells.push({ date: d, day: d.getDate(), out: true });
  }
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push({ date: new Date(year, month, day), day, out: false });
  }
  while (cells.length % 7 !== 0) {
    const last = cells[cells.length - 1].date;
    const d = new Date(last.getFullYear(), last.getMonth(), last.getDate() + 1);
    cells.push({ date: d, day: d.getDate(), out: true });
  }
  return cells;
}

function Countdown({ target }: { target: string }) {
  const [remainingMs, setRemainingMs] = useState<number | null>(null);

  useEffect(() => {
    const end = new Date(target).getTime();
    const tick = () => setRemainingMs(end - Date.now());
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [target]);

  if (remainingMs === null) return null;
  if (remainingMs <= 0) return <span className="countdown ended num">종료</span>;

  const pad = (n: number) => String(n).padStart(2, "0");
  const totalSec = Math.floor(remainingMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  const text = days > 0
    ? `${days}일 ${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
    : `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;

  return <span className="countdown num">{text} 남음</span>;
}

/**
 * 자동재생 + 양옆 화살표 + 마우스 드래그 스크롤 + 점 인디케이터를 갖춘 가로 캐러셀 동작.
 * OFF 히어로 배너와 UP 세일 배너 둘 다 이 로직을 그대로 공유한다 — 슬라이드는
 * trackRef의 직계 자식 엘리먼트면 어떤 마크업이든 상관없다.
 */
function useCarousel({
  trackRef, dotsRef, counterRef, prevBtnRef, nextBtnRef, pauseBtnRef, slideCount,
}: {
  trackRef: RefObject<HTMLDivElement | null>;
  dotsRef: RefObject<HTMLDivElement | null>;
  counterRef: RefObject<HTMLSpanElement | null>;
  prevBtnRef: RefObject<HTMLButtonElement | null>;
  nextBtnRef: RefObject<HTMLButtonElement | null>;
  pauseBtnRef?: RefObject<HTMLButtonElement | null>;
  slideCount: number;
}) {
  useEffect(() => {
    const track = trackRef.current;
    const dotsWrap = dotsRef.current;
    const counter = counterRef.current;
    if (!track || !dotsWrap || !counter) return;
    const trackEl = track;
    const prevBtn = prevBtnRef.current;
    const nextBtn = nextBtnRef.current;
    const pauseBtn = pauseBtnRef?.current ?? null;

    const slides = Array.from(track.children) as HTMLElement[];
    const count = slides.length;
    if (!count) return;
    let current = 0;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    dotsWrap.innerHTML = "";
    const dots: HTMLButtonElement[] = [];
    slides.forEach((_, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "dot" + (i === 0 ? " on" : "");
      b.setAttribute("aria-label", `${i + 1}번째 슬라이드로 이동`);
      b.addEventListener("click", () => goTo(i));
      dotsWrap.appendChild(b);
      dots.push(b);
    });

    const pad = (n: number) => (n < 10 ? "0" + n : String(n));
    function updateUI(i: number) {
      dots.forEach((d, idx) => d.classList.toggle("on", idx === i));
      if (counter) counter.textContent = `${pad(i + 1)} / ${pad(count)}`;
    }
    function goTo(i: number) {
      current = (i + count) % count;
      const slide = slides[current];
      const trackRect = trackEl.getBoundingClientRect();
      const slideRect = slide.getBoundingClientRect();
      const delta = (slideRect.left + slideRect.width / 2) - (trackRect.left + trackRect.width / 2);
      trackEl.scrollBy({ left: delta, behavior: reduceMotion ? "auto" : "smooth" });
      updateUI(current);
    }

    let timer: number | null = null;
    let userPaused = false;
    function startAuto() {
      if (reduceMotion || userPaused) return;
      if (timer) clearInterval(timer);
      timer = window.setInterval(() => goTo(current + 1), 4500);
    }
    function stopAuto() { if (timer) clearInterval(timer); }

    function handlePrevClick() { stopAuto(); goTo(current - 1); startAuto(); }
    function handleNextClick() { stopAuto(); goTo(current + 1); startAuto(); }
    prevBtn?.addEventListener("click", handlePrevClick);
    nextBtn?.addEventListener("click", handleNextClick);

    function handlePauseClick() {
      userPaused = !userPaused;
      pauseBtn?.classList.toggle("paused", userPaused);
      if (userPaused) stopAuto(); else startAuto();
    }
    pauseBtn?.addEventListener("click", handlePauseClick);

    track.addEventListener("pointerdown", stopAuto);
    track.addEventListener("pointerup", startAuto);
    track.addEventListener("mouseenter", stopAuto);
    track.addEventListener("mouseleave", startAuto);

    // Mouse drag-to-scroll (touch already scrolls natively via scroll-snap).
    let isDragging = false;
    let dragMoved = false;
    let dragStartX = 0;
    let dragStartScroll = 0;

    function handlePointerDown(e: PointerEvent) {
      if (e.pointerType !== "mouse") return;
      isDragging = true;
      dragMoved = false;
      dragStartX = e.clientX;
      dragStartScroll = trackEl.scrollLeft;
      trackEl.classList.add("dragging");
    }
    function handlePointerMove(e: PointerEvent) {
      if (!isDragging) return;
      const dx = e.clientX - dragStartX;
      if (Math.abs(dx) > 4) dragMoved = true;
      trackEl.scrollLeft = dragStartScroll - dx;
    }
    function handlePointerUpDrag() {
      isDragging = false;
      trackEl.classList.remove("dragging");
    }
    function handleClickCapture(e: MouseEvent) {
      if (dragMoved) {
        e.preventDefault();
        e.stopPropagation();
      }
    }

    track.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUpDrag);
    track.addEventListener("click", handleClickCapture, true);

    let scrollTimeout: number;
    const onScroll = () => {
      clearTimeout(scrollTimeout);
      scrollTimeout = window.setTimeout(() => {
        const trackRect = track.getBoundingClientRect();
        const center = trackRect.left + trackRect.width / 2;
        let closest = 0, minDist = Infinity;
        slides.forEach((s, idx) => {
          const r = s.getBoundingClientRect();
          const dist = Math.abs(r.left + r.width / 2 - center);
          if (dist < minDist) { minDist = dist; closest = idx; }
        });
        current = closest;
        updateUI(current);
      }, 100);
    };
    track.addEventListener("scroll", onScroll, { passive: true });

    updateUI(0);
    startAuto();

    return () => {
      stopAuto();
      track.removeEventListener("scroll", onScroll);
      prevBtn?.removeEventListener("click", handlePrevClick);
      nextBtn?.removeEventListener("click", handleNextClick);
      pauseBtn?.removeEventListener("click", handlePauseClick);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUpDrag);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slideCount]);
}

export default function HomeClient({ events, upPosts }: { events: EventRow[]; upPosts: UpPost[] }) {
  const live = useMemo(() => {
    return events
      .map((ev, i) => ({ ev, dday: ddayInfo(ev.start_date, ev.end_date), posterClass: posterClassFor(i) }))
      .filter((x): x is { ev: EventRow; dday: string; posterClass: string } => x.dday !== null);
  }, [events]);

  const heroSlides = useMemo(() => {
    const featured = live.filter((x) => x.ev.featured);
    return featured.length ? featured : live;
  }, [live]);

  const sections = useMemo(() => {
    return CATEGORY_OPTIONS
      .map((o) => ({ ...o, items: live.filter((x) => x.ev.category === o.value) }))
      .filter((s) => s.items.length > 0);
  }, [live]);

  const [calDate, setCalDate] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const calYear = calDate.getFullYear();
  const calMonth = calDate.getMonth();
  const calCells = useMemo(() => buildCalendarGrid(calYear, calMonth), [calYear, calMonth]);
  const shiftMonth = (delta: number) => setCalDate((d) => new Date(d.getFullYear(), d.getMonth() + delta, 1));

  const eventsByDate = useMemo(() => {
    const map = new Map<string, EventRow[]>();
    for (const ev of events) {
      if (!ev.start_date) continue;
      const start = new Date(`${ev.start_date}T00:00:00`);
      const end = ev.end_date ? new Date(`${ev.end_date}T00:00:00`) : start;
      if (isNaN(start.getTime()) || isNaN(end.getTime())) continue;
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        const key = dateKey(d);
        const list = map.get(key);
        if (list) list.push(ev);
        else map.set(key, [ev]);
      }
    }
    return map;
  }, [events]);

  const todayKey = dateKey(new Date());
  const selectedKey = dateKey(selectedDate);
  const selectedEvents = eventsByDate.get(selectedKey) ?? [];

  const trackRef = useRef<HTMLDivElement>(null);
  const dotsRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);
  const prevBtnRef = useRef<HTMLButtonElement>(null);
  const nextBtnRef = useRef<HTMLButtonElement>(null);
  useCarousel({ trackRef, dotsRef, counterRef, prevBtnRef, nextBtnRef, slideCount: heroSlides.length });

  const upHeroSlides = useMemo(() => upPosts.filter((p) => p.image_url), [upPosts]);
  const upTrackRef = useRef<HTMLDivElement>(null);
  const upDotsRef = useRef<HTMLDivElement>(null);
  const upCounterRef = useRef<HTMLSpanElement>(null);
  const upPrevBtnRef = useRef<HTMLButtonElement>(null);
  const upNextBtnRef = useRef<HTMLButtonElement>(null);
  const upPauseBtnRef = useRef<HTMLButtonElement>(null);
  useCarousel({
    trackRef: upTrackRef, dotsRef: upDotsRef, counterRef: upCounterRef,
    prevBtnRef: upPrevBtnRef, nextBtnRef: upNextBtnRef, pauseBtnRef: upPauseBtnRef,
    slideCount: upHeroSlides.length,
  });

  function handleModeClick(mode: "off" | "up") {
    document.querySelectorAll<HTMLElement>(".mode-switch").forEach((sw) => {
      sw.dataset.active = mode;
      sw.querySelectorAll<HTMLButtonElement>(".mode-btn").forEach((btn) => {
        btn.classList.toggle("on", btn.dataset.mode === mode);
      });
    });
    const off = document.getElementById("off");
    const up = document.getElementById("up");
    if (off) off.hidden = mode !== "off";
    if (up) up.hidden = mode !== "up";
  }

  return (
    <>
      <Icons />

      <nav className="nav">
        <div className="wrap nav-row">
          <a href="/" className="brand">
            <img src="/logo.png" alt="OFF UP" className="brand-logo" />
          </a>
          <a href="/nearby" className="nav-nearby-link">내 주변</a>
          <div className="search-wrap">
            <svg viewBox="0 0 24 24"><use href="#search" /></svg>
            <input type="text" placeholder="지역, 행사 이름, 테마로 검색해보세요" />
          </div>
          <AuthHeaderActions />
          <div className="mode-switch mode-switch-nav" data-active="off">
            <span className="mode-thumb" />
            <button className="mode-btn on" data-mode="off" onClick={() => handleModeClick("off")}>OFF</button>
            <button className="mode-btn" data-mode="up" onClick={() => handleModeClick("up")}>UP</button>
          </div>
        </div>
      </nav>

      <div className="wrap">
        <section className="hero">
          <p className="eyebrow">Platform concept · Demo</p>
          <h1>오프라인에서 지금<br />열리는 모든 것</h1>
          <p className="lede">팝업스토어, 지역 축제, 신규 브랜드 오픈, 오프라인 이벤트를 한 곳에 모았어요. 관심사를 등록하면 놓치기 전에 알림으로 알려드려요.</p>
          <div className="hero-actions">
            <a className="btn btn-accent" href="#">무료로 회원가입</a>
            <a className="btn btn-ghost" href="#off">행사 둘러보기</a>
          </div>

          <p className="mode-hint">오프라인 행사는 OFF, 핫딜·설문·소식 같은 온라인 정보는 UP에서 확인하세요 — 오른쪽 위 스위치로 전환할 수 있어요.</p>

          <div className="hero-carousel">
            <button type="button" className="carousel-arrow carousel-arrow-prev" ref={prevBtnRef} aria-label="이전 슬라이드">
              <svg viewBox="0 0 24 24" width="20" height="20">
                <path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <button type="button" className="carousel-arrow carousel-arrow-next" ref={nextBtnRef} aria-label="다음 슬라이드">
              <svg viewBox="0 0 24 24" width="20" height="20">
                <path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <div className="carousel-track" ref={trackRef}>
              {heroSlides.map(({ ev, dday, posterClass }) => (
                <div key={ev.id} className="slide">
                  <Link href={`/events/${ev.id}`} className="slide-media-link">
                    <div
                      className={ev.image_url ? "slide-media poster" : `slide-media poster ${posterClass}`}
                      style={ev.image_url ? { backgroundImage: `url('${ev.image_url}')` } : undefined}
                    >
                      <div className="poster-top">
                        <span className="poster-tag">{CATEGORY_LABEL[ev.category]}</span>
                        <span className="poster-dday">{dday}</span>
                      </div>
                    </div>
                  </Link>
                  <div className="slide-content">
                    <div className="slide-content-head">
                      <p className="slide-period">{fmtPeriod(ev.start_date, ev.end_date)}</p>
                      <FavoriteButton eventId={ev.id} />
                    </div>
                    <Link href={`/events/${ev.id}`} className="slide-text-link">
                      <h3 className="slide-title">{ev.title}</h3>
                      <p className="slide-loc">{fmtLocation(ev.sido, ev.sigungu, ev.place)}</p>
                      {parseHashtags(ev.hashtags).length > 0 && (
                        <p className="slide-tags">{parseHashtags(ev.hashtags).map((t) => `#${t}`).join(" ")}</p>
                      )}
                    </Link>
                  </div>
                </div>
              ))}
            </div>
            <div className="carousel-nav">
              <div className="dots" ref={dotsRef} />
              <span className="carousel-counter" ref={counterRef}>01 / {String(heroSlides.length).padStart(2, "0")}</span>
            </div>
          </div>

          <div className="stats-row">
            <div className="stat"><div className="v num">27,412</div><div className="l">가입 회원</div></div>
            <div className="stat"><div className="v num">312</div><div className="l">이번 달 등록된 행사</div></div>
            <div className="stat"><div className="v num">18</div><div className="l">진행 중인 타임세일</div></div>
            <div className="stat"><div className="v num">94,208</div><div className="l">누적 알림 발송</div></div>
          </div>
          <p className="stats-note">* 가입 회원·누적 알림 수치는 데모용 가상 데이터입니다.</p>
        </section>

        <section className="section" id="off">
          <div className="section-head">
            <div>
              <p className="section-label">OFF · 오프라인</p>
              <h2 className="section-title">전국에서 지금 열리는 오프라인</h2>
            </div>
            <a className="section-link" href="/events">전체 행사 보기 →</a>
          </div>

          {sections.length === 0 ? (
            <p className="feed-empty">아직 등록된 행사가 없어요 — 곧 채워질 예정이에요.</p>
          ) : (
            <div className="cat-sections">
              {sections.map((section) => (
                <div key={section.value} className="cat-section">
                  <div className="cat-section-head">
                    <h3>{section.label}</h3>
                    <a className="section-link" href={`/events?category=${section.value}`}>전체보기 →</a>
                  </div>
                  <div className="cat-row">
                    {section.items.slice(0, 8).map(({ ev, dday, posterClass }) => (
                      <EventCard key={ev.id} ev={ev} dday={dday} posterClass={posterClass} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="section" id="up" hidden>
          <div className="section-head">
            <div>
              <p className="section-label">UP · 온라인</p>
              <h2 className="section-title">온라인에서 바로</h2>
            </div>
          </div>

          {upHeroSlides.length > 0 && (
            <div className="hero-carousel up-hero-carousel">
              <button type="button" className="carousel-arrow carousel-arrow-prev" ref={upPrevBtnRef} aria-label="이전 슬라이드">
                <svg viewBox="0 0 24 24" width="20" height="20">
                  <path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <button type="button" className="carousel-arrow carousel-arrow-next" ref={upNextBtnRef} aria-label="다음 슬라이드">
                <svg viewBox="0 0 24 24" width="20" height="20">
                  <path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <div className="carousel-track up-carousel-track" ref={upTrackRef}>
                {upHeroSlides.map((p) => (
                  <div key={p.id} className="up-slide">
                    {p.link_url ? (
                      <a
                        href={p.link_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="up-slide-media"
                        style={{ backgroundImage: `url('${p.image_url}')` }}
                      >
                        {p.tag && <span className="up-slide-tag">{p.tag}</span>}
                        <div className="up-slide-overlay">
                          {p.ends_at && <Countdown target={p.ends_at} />}
                          <h3 className="up-slide-title">{p.title}</h3>
                          {p.description && <p className="up-slide-desc">{p.description}</p>}
                        </div>
                      </a>
                    ) : (
                      <div className="up-slide-media" style={{ backgroundImage: `url('${p.image_url}')` }}>
                        {p.tag && <span className="up-slide-tag">{p.tag}</span>}
                        <div className="up-slide-overlay">
                          {p.ends_at && <Countdown target={p.ends_at} />}
                          <h3 className="up-slide-title">{p.title}</h3>
                          {p.description && <p className="up-slide-desc">{p.description}</p>}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <div className="carousel-nav">
                <button type="button" className="carousel-pause-btn" ref={upPauseBtnRef} aria-label="자동재생 일시정지/재생">
                  <svg viewBox="0 0 24 24" width="14" height="14" className="icon-pause">
                    <rect x="6" y="5" width="4" height="14" fill="currentColor" />
                    <rect x="14" y="5" width="4" height="14" fill="currentColor" />
                  </svg>
                  <svg viewBox="0 0 24 24" width="14" height="14" className="icon-play">
                    <path d="M7 5l12 7-12 7z" fill="currentColor" />
                  </svg>
                </button>
                <div className="dots" ref={upDotsRef} />
                <span className="carousel-counter" ref={upCounterRef}>01 / {String(upHeroSlides.length).padStart(2, "0")}</span>
              </div>
            </div>
          )}

          <div className="timesale">
            <div className="up-subhead" style={{ marginTop: 0 }}>
              <h3>UP 소식</h3>
            </div>
            <div className="news-list">
              {upPosts.map((p) => (
                <div key={p.id} className="news-item">
                  {p.image_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.image_url} alt="" className="news-thumb" />
                  )}
                  {!p.image_url && <span className="date num">{fmtPostDate(p.post_date)}</span>}
                  {p.tag && <span className="ntag">{p.tag}</span>}
                  <div className="news-body">
                    <span className="headline">
                      {p.link_url ? (
                        <a href={p.link_url} target="_blank" rel="noopener noreferrer">{p.title}</a>
                      ) : (
                        p.title
                      )}
                    </span>
                    {(p.starts_at || p.ends_at) && (
                      <p className="news-desc">{fmtPeriodRange(p.starts_at, p.ends_at)}</p>
                    )}
                    {p.description && <p className="news-desc">{p.description}</p>}
                  </div>
                  {p.ends_at && <Countdown target={p.ends_at} />}
                </div>
              ))}
              {upPosts.length === 0 && (
                <p className="feed-empty">아직 등록된 UP 소식이 없어요.</p>
              )}
            </div>
          </div>
        </section>

        <section className="section" id="alerts">
          <div className="section-head">
            <div>
              <p className="section-label">관심사 알림</p>
              <h2 className="section-title">키워드를 등록하면, 놓치기 전에 알려드려요</h2>
            </div>
          </div>

          <div className="alerts-grid">
            <div className="alerts-col">
              <div className="panel">
                <p className="hint">관심 있는 카테고리를 선택하면, 일치하는 행사가 등록되거나 오픈일이 가까워질 때 알림을 보내드려요.</p>
                <div className="chip-row">
                  <span className="chip on">팝업스토어</span>
                  <span className="chip on">페스티벌</span>
                  <span className="chip on">캠핑/아웃도어</span>
                  <span className="chip">신규매장</span>
                  <span className="chip">플리마켓</span>
                  <span className="chip">전시·사진전</span>
                  <span className="chip">뮤지컬</span>
                  <span className="chip">스포츠경기</span>
                  <span className="chip">지역축제</span>
                  <span className="chip">핫딜</span>
                </div>
                <div className="keyword-follow">
                  <span className="who">현재 &ldquo;캠핑/아웃도어&rdquo;를 구독 중인 회원</span>
                  <b className="num">1,204명</b>
                </div>
              </div>

              <div className="panel">
                <div className="cal-head">
                  <span>{calYear}년 {calMonth + 1}월</span>
                  <span className="nav-btn num">
                    <button type="button" onClick={() => shiftMonth(-1)} aria-label="이전 달">‹</button>
                    <button type="button" onClick={() => shiftMonth(1)} aria-label="다음 달">›</button>
                  </span>
                </div>
                <div className="cal-grid">
                  {CAL_DOW.map((d) => <span key={d} className="cal-dow">{d}</span>)}
                  {calCells.map((c) => {
                    const key = dateKey(c.date);
                    const cls = `cal-cell${c.out ? " out" : ""}${key === todayKey ? " today" : ""}${key === selectedKey ? " selected" : ""}${!c.out && eventsByDate.has(key) ? " evt" : ""}`;
                    if (c.out) return <span key={key} className={cls}>{c.day}</span>;
                    return (
                      <button type="button" key={key} className={cls} onClick={() => setSelectedDate(c.date)}>
                        {c.day}
                      </button>
                    );
                  })}
                </div>
                <p className="cal-note"><span className="dot" />등록된 행사가 있는 날 — 클릭해서 확인하세요</p>
              </div>
            </div>

            <div className="phone">
              <div className="phone-frame">
                <div className="phone-screen">
                  <p className="phone-time">
                    {selectedDate.getMonth() + 1}월 {selectedDate.getDate()}일
                    {selectedKey === todayKey ? " · 오늘" : ""} 등록된 행사
                  </p>
                  {selectedEvents.length === 0 ? (
                    <div className="notif">
                      <div className="notif-icon"><svg viewBox="0 0 120 120"><use href="#cup" /></svg></div>
                      <div className="notif-body">
                        <p className="app">OFF UP</p>
                        <p className="title">이 날짜에 등록된 행사가 없어요</p>
                        <p className="desc">달력에서 다른 날짜를 눌러보세요</p>
                      </div>
                    </div>
                  ) : (
                    selectedEvents.map((ev) => (
                      <Link key={ev.id} href={`/events/${ev.id}`} className="notif">
                        <div className="notif-icon"><svg viewBox="0 0 120 120"><use href="#cup" /></svg></div>
                        <div className="notif-body">
                          <p className="app">{CATEGORY_LABEL[ev.category]}</p>
                          <p className="title">{ev.title}</p>
                          <p className="desc">{fmtLocation(ev.sido, ev.sigungu, ev.place)}</p>
                        </div>
                      </Link>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="cta-footer">
            <h2>알림 하나로,<br />오프라인을 놓치지 마세요</h2>
            <form className="cta-form" onSubmit={(e) => e.preventDefault()}>
              <input type="email" placeholder="이메일 주소" required />
              <button className="btn btn-light" type="submit">무료로 알림받기</button>
            </form>
          </div>
        </section>
      </div>

      <footer>
        <p>OFF UP · 서비스 준비 중인 플랫폼입니다. 일부 수치는 서비스 소개를 위한 가상 데이터예요.</p>
      </footer>
    </>
  );
}
