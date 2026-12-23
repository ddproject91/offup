import { getSupabaseAdmin } from "@/lib/supabase";
import type { NewStoreRow } from "@/lib/newStores";
import { logoutAction } from "../login/actions";
import StoresEditor from "./StoresEditor";

export const dynamic = "force-dynamic";

export default async function AdminStoresPage() {
  const supabase = getSupabaseAdmin();
  let stores: NewStoreRow[] = [];
  let loadError: string | null = null;

  if (!supabase) {
    loadError = "Supabase 환경변수가 설정되지 않았습니다.";
  } else {
    const { data, error } = await supabase
      .from("new_stores")
      .select("*")
      .order("opened_date", { ascending: false, nullsFirst: false });
    if (error) loadError = error.message;
    else stores = (data ?? []) as NewStoreRow[];
  }

  return (
    <div className="admin-wrap">
      <div className="admin-topbar">
        <div>
          <h1>OFF UP · 우리 동네 신규 매장 관리</h1>
          <div className="admin-nav-links">
            <a className="admin-nav-link" href="/admin/events">행사(OFF) 관리로 →</a>
            <a className="admin-nav-link" href="/admin/up">UP 소식 관리로 →</a>
          </div>
        </div>
        <form action={logoutAction}>
          <button type="submit" className="logout-btn">로그아웃</button>
        </form>
      </div>
      {loadError ? (
        <p className="admin-error">불러오지 못했어요: {loadError}</p>
      ) : (
        <StoresEditor initialStores={stores} />
      )}

      <style>{`
        .admin-wrap {
          max-width: 980px; margin: 0 auto; padding: 24px 20px 80px; min-height: 100vh;
          font-family: 'Pretendard', 'Apple SD Gothic Neo', sans-serif; color: #17181A; background: #F2F2EF;
          color-scheme: light;
        }
        .admin-topbar { display: flex; align-items: center; justify-content: space-between; margin-bottom: 24px; gap: 12px; }
        .admin-topbar h1 { font-size: 20px; font-weight: 900; margin: 0 0 4px; }
        .admin-nav-links { display: flex; gap: 12px; flex-wrap: wrap; }
        .admin-nav-link { font-size: 12.5px; color: #5B5D61; text-decoration: none; }
        .admin-nav-link:hover { color: #17181A; }
        .logout-btn { background: none; border: 1px solid #E1E1DD; border-radius: 999px; padding: 8px 16px; font-size: 13px; cursor: pointer; }
        .logout-btn:hover { border-color: #9A9C9F; }
        .admin-error { color: #E8380F; font-size: 14px; }
      `}</style>
    </div>
  );
}
