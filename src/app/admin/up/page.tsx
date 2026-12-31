import { getSupabaseAdmin } from "@/lib/supabase";
import type { UpPost } from "@/lib/upPosts";
import AdminNav from "../AdminNav";
import UpPostsEditor from "./UpPostsEditor";
import "../admin.css";

export const dynamic = "force-dynamic";

export default async function AdminUpPage() {
  const supabase = getSupabaseAdmin();
  let posts: UpPost[] = [];
  let loadError: string | null = null;

  if (!supabase) {
    loadError = "Supabase 환경변수가 설정되지 않았습니다.";
  } else {
    const { data, error } = await supabase
      .from("up_posts")
      .select("*")
      .order("post_date", { ascending: false, nullsFirst: false });
    if (error) loadError = error.message;
    else posts = (data ?? []) as UpPost[];
  }

  return (
    <div className="admin-wrap">
      <AdminNav active="up" />
      {loadError ? (
        <p className="admin-error">불러오지 못했어요: {loadError}</p>
      ) : (
        <UpPostsEditor initialPosts={posts} />
      )}
    </div>
  );
}
