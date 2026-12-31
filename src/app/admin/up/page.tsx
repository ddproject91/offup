import { getSupabaseAdmin } from "@/lib/supabase";
import { UP_CATEGORY_OPTIONS, type UpPost } from "@/lib/upPosts";
import AdminNav, { type AdminPage } from "../AdminNav";
import UpPostsEditor from "./UpPostsEditor";
import "../admin.css";

export const dynamic = "force-dynamic";

const SHORTCUT_CATEGORIES = new Set(["brand_sale", "timesale", "groupbuy"]);
const VALID_CATEGORIES = new Set<string>(UP_CATEGORY_OPTIONS.map((o) => o.value));

export default async function AdminUpPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const sp = await searchParams;
  const category = sp.category && VALID_CATEGORIES.has(sp.category) ? sp.category : undefined;
  const active: AdminPage = category && SHORTCUT_CATEGORIES.has(category) ? (`up-${category}` as AdminPage) : "up";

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
      <AdminNav active={active} />
      {loadError ? (
        <p className="admin-error">불러오지 못했어요: {loadError}</p>
      ) : (
        <UpPostsEditor initialPosts={posts} initialFilter={category ?? "all"} />
      )}
    </div>
  );
}
