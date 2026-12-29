import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import { CATEGORY_OPTIONS, type EventCategory } from "@/lib/events";

const VALID_CATEGORIES = new Set<string>(CATEGORY_OPTIONS.map((o) => o.value));
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function checkAuth(request: NextRequest): boolean {
  const token = process.env.AUTOMATION_API_TOKEN;
  if (!token) return false;
  const header = request.headers.get("authorization") ?? "";
  return header === `Bearer ${token}`;
}

/**
 * 자동화(예: 정기 스케줄 에이전트)가 신규 행사 "초안"을 등록하기 위한 전용 엔드포인트.
 * service role 키처럼 DB 전체에 대한 권한을 주지 않기 위해 일부러 범위를 좁혔다:
 * - events 테이블만 다룬다 (다른 테이블은 전혀 건드릴 수 없음).
 * - POST는 항상 published=false로 강제 저장한다 — 이 토큰만으로는 절대 사이트에 바로
 *   노출시킬 수 없고, 반드시 관리자가 /admin/events에서 검수 후 공개해야 한다.
 * - GET은 중복 등록 방지를 위한 최소 필드만 돌려준다 (이미지/소개글 등은 제외).
 */

export async function GET(request: NextRequest) {
  if (!checkAuth(request)) return new NextResponse("Unauthorized", { status: 401 });

  const supabase = getSupabaseAdmin();
  if (!supabase) return NextResponse.json({ error: "Supabase가 설정되지 않았습니다." }, { status: 500 });

  const { data, error } = await supabase
    .from("events")
    .select("title, category, start_date, end_date, sido, sigungu")
    .order("start_date", { ascending: true, nullsFirst: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ events: data ?? [] });
}

interface IncomingEvent {
  title?: string;
  category?: string;
  start_date?: string | null;
  end_date?: string | null;
  sido?: string | null;
  sigungu?: string | null;
  place?: string | null;
  source_url?: string | null;
  intro?: string | null;
  hashtags?: string | null;
}

function validate(ev: IncomingEvent): string | null {
  if (!ev.title || !ev.title.trim()) return "title이 비어있습니다.";
  if (!ev.category || !VALID_CATEGORIES.has(ev.category)) return `category가 올바르지 않습니다: ${ev.category}`;
  if (ev.start_date && !DATE_RE.test(ev.start_date)) return `start_date 형식이 올바르지 않습니다: ${ev.start_date}`;
  if (ev.end_date && !DATE_RE.test(ev.end_date)) return `end_date 형식이 올바르지 않습니다: ${ev.end_date}`;
  return null;
}

export async function POST(request: NextRequest) {
  if (!checkAuth(request)) return new NextResponse("Unauthorized", { status: 401 });

  const supabase = getSupabaseAdmin();
  if (!supabase) return NextResponse.json({ error: "Supabase가 설정되지 않았습니다." }, { status: 500 });

  let body: { events?: IncomingEvent[] };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON 본문을 읽을 수 없습니다." }, { status: 400 });
  }

  const incoming = Array.isArray(body.events) ? body.events : [];
  if (incoming.length === 0) {
    return NextResponse.json({ error: "events 배열이 비어있습니다." }, { status: 400 });
  }

  const rejected: { title: string | undefined; reason: string }[] = [];
  const rows = incoming
    .map((ev) => {
      const reason = validate(ev);
      if (reason) {
        rejected.push({ title: ev.title, reason });
        return null;
      }
      return {
        title: ev.title!.trim(),
        category: ev.category as EventCategory,
        start_date: ev.start_date || null,
        end_date: ev.end_date || null,
        sido: ev.sido || null,
        sigungu: ev.sigungu || null,
        place: ev.place || null,
        source_url: ev.source_url || null,
        intro: ev.intro || null,
        hashtags: ev.hashtags || null,
        verify_status: "확인 필요",
        // 자동화는 절대 사이트에 바로 노출할 수 없다 — 항상 비공개 초안으로만 저장.
        published: false,
      };
    })
    .filter((r): r is NonNullable<typeof r> => r !== null);

  if (rows.length === 0) {
    return NextResponse.json({ inserted: [], rejected }, { status: 400 });
  }

  const { data, error } = await supabase.from("events").insert(rows).select("id, title");
  if (error) return NextResponse.json({ error: error.message, rejected }, { status: 500 });

  return NextResponse.json({ inserted: data, rejected });
}
