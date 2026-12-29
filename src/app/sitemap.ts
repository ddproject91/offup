import type { MetadataRoute } from "next";
import { getSupabasePublic } from "@/lib/supabasePublic";

const BASE_URL = "https://offup.co.kr";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: BASE_URL, changeFrequency: "daily", priority: 1 },
    { url: `${BASE_URL}/events`, changeFrequency: "daily", priority: 0.8 },
    { url: `${BASE_URL}/nearby`, changeFrequency: "daily", priority: 0.6 },
    { url: `${BASE_URL}/login`, changeFrequency: "monthly", priority: 0.2 },
    { url: `${BASE_URL}/signup`, changeFrequency: "monthly", priority: 0.2 },
  ];

  const supabase = getSupabasePublic();
  if (!supabase) return staticRoutes;

  const { data } = await supabase
    .from("events")
    .select("id, updated_at")
    .eq("published", true);

  const eventRoutes: MetadataRoute.Sitemap = (data ?? []).map((ev) => ({
    url: `${BASE_URL}/events/${ev.id}`,
    lastModified: ev.updated_at ?? undefined,
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  return [...staticRoutes, ...eventRoutes];
}
