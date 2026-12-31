import { redirect } from "next/navigation";
import { getSupabaseAdmin } from "@/lib/supabase";
import { assertAdmin } from "@/lib/adminAuth";
import AdminNav from "../AdminNav";
import "../admin.css";

export const dynamic = "force-dynamic";

interface CustomerRow {
  id: string;
  nickname: string;
  provider: string;
  email: string | null;
  kakaoId: string | null;
  avatarUrl: string | null;
  createdAt: string;
}

const PROVIDER_LABEL: Record<string, string> = {
  kakao: "카카오",
  email: "이메일",
};

function fmtDate(iso: string): string {
  return iso.slice(0, 10).replaceAll("-", ".");
}

export default async function AdminCustomersPage() {
  try {
    await assertAdmin();
  } catch {
    redirect("/admin/login?next=/admin/customers");
  }

  const supabase = getSupabaseAdmin();
  let rows: CustomerRow[] = [];
  let loadError: string | null = null;

  if (!supabase) {
    loadError = "Supabase 환경변수가 설정되지 않았습니다.";
  } else {
    const [authRes, profileRes] = await Promise.all([
      supabase.auth.admin.listUsers({ perPage: 200 }),
      supabase.from("profiles").select("id, nickname"),
    ]);

    if (authRes.error) {
      loadError = authRes.error.message;
    } else {
      const nicknameById = new Map(
        (profileRes.data ?? []).map((p) => [p.id as string, p.nickname as string]),
      );
      rows = authRes.data.users
        .map((u) => {
          const meta = (u.user_metadata ?? {}) as Record<string, unknown>;
          const provider = (u.app_metadata?.provider as string | undefined) ?? "email";
          return {
            id: u.id,
            nickname: nicknameById.get(u.id) || (meta.nickname as string) || (meta.name as string) || "이름 없음",
            provider,
            email: u.email ?? null,
            kakaoId: provider === "kakao" ? ((meta.provider_id as string) ?? (meta.sub as string) ?? null) : null,
            avatarUrl: (meta.picture as string) ?? null,
            createdAt: u.created_at,
          };
        })
        .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    }
  }

  return (
    <div className="admin-wrap">
      <AdminNav active="customers" />

      <h2 className="list-title">전체 회원 ({rows.length})</h2>
      <p className="customer-hint">연락처·관심 카테고리는 아직 가입 과정에서 입력받지 않아 비어 있어요.</p>

      {loadError ? (
        <p className="admin-error">불러오지 못했어요: {loadError}</p>
      ) : rows.length === 0 ? (
        <p className="empty">가입한 회원이 없어요.</p>
      ) : (
        <div className="customer-list">
          <div className="customer-row customer-head">
            <span>회원</span>
            <span>가입 방식</span>
            <span>이메일 / 카카오ID</span>
            <span>연락처</span>
            <span>관심 카테고리</span>
            <span>가입일</span>
          </div>
          {rows.map((r) => (
            <div key={r.id} className="customer-row">
              <span className="customer-id">
                {r.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={r.avatarUrl} alt="" className="customer-avatar" />
                ) : (
                  <span className="customer-avatar customer-avatar-empty">{r.nickname.slice(0, 1)}</span>
                )}
                {r.nickname}
              </span>
              <span>{PROVIDER_LABEL[r.provider] ?? r.provider}</span>
              <span>{r.email || r.kakaoId || "-"}</span>
              <span className="customer-muted">미수집</span>
              <span className="customer-muted">미수집</span>
              <span>{fmtDate(r.createdAt)}</span>
            </div>
          ))}
        </div>
      )}

      <style>{`
        .list-title { font-size: 15px; font-weight: 900; margin: 0 0 4px; }
        .customer-hint { font-size: 12.5px; color: #9A9C9F; margin: 0 0 14px; }
        .empty { color: #9A9C9F; font-size: 13px; }
        .customer-list { display: flex; flex-direction: column; background: #fff; border: 1px solid #E1E1DD; border-radius: 12px; overflow: hidden; }
        .customer-row { display: grid; grid-template-columns: 1.6fr 0.8fr 1.6fr 0.9fr 1.1fr 0.9fr; align-items: center; gap: 10px; padding: 10px 14px; font-size: 13px; border-bottom: 1px solid #F0F0EC; }
        .customer-row:last-child { border-bottom: none; }
        .customer-head { background: #F5F5F2; font-size: 11.5px; font-weight: 700; color: #5B5D61; }
        .customer-id { display: flex; align-items: center; gap: 8px; font-weight: 700; min-width: 0; }
        .customer-avatar { width: 28px; height: 28px; border-radius: 999px; object-fit: cover; flex: none; }
        .customer-avatar-empty { display: flex; align-items: center; justify-content: center; background: #E1E1DD; color: #5B5D61; font-weight: 900; font-size: 12px; }
        .customer-muted { color: #9A9C9F; }
      `}</style>
    </div>
  );
}
