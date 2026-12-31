import { getSupabaseAdmin } from "@/lib/supabase";
import type { EventRow } from "@/lib/events";
import AdminNav from "../AdminNav";
import EventsEditor from "./EventsEditor";
import "../admin.css";

export const dynamic = "force-dynamic";

export default async function AdminEventsPage() {
  const supabase = getSupabaseAdmin();
  let events: EventRow[] = [];
  let loadError: string | null = null;

  if (!supabase) {
    loadError = "Supabase 환경변수가 설정되지 않았습니다.";
  } else {
    const { data, error } = await supabase
      .from("events")
      .select("*")
      .order("start_date", { ascending: true, nullsFirst: false });
    if (error) loadError = error.message;
    else events = (data ?? []) as EventRow[];
  }

  return (
    <div className="admin-wrap">
      <AdminNav active="events" />
      {loadError ? (
        <p className="admin-error">행사를 불러오지 못했어요: {loadError}</p>
      ) : (
        <EventsEditor initialEvents={events} />
      )}
    </div>
  );
}
