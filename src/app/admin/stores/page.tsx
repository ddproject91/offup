import { getSupabaseAdmin } from "@/lib/supabase";
import type { NewStoreRow } from "@/lib/newStores";
import AdminNav from "../AdminNav";
import StoresEditor from "./StoresEditor";
import "../admin.css";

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
      <AdminNav active="stores" />
      {loadError ? (
        <p className="admin-error">불러오지 못했어요: {loadError}</p>
      ) : (
        <StoresEditor initialStores={stores} />
      )}
    </div>
  );
}
