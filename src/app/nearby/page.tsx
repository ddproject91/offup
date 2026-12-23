import { getSupabasePublic } from "@/lib/supabasePublic";
import type { NewStoreRow } from "@/lib/newStores";
import NearbyClient from "./NearbyClient";

export const revalidate = 60;

export default async function NearbyPage() {
  const supabase = getSupabasePublic();
  let stores: NewStoreRow[] = [];

  if (supabase) {
    const { data } = await supabase
      .from("new_stores")
      .select("*")
      .eq("published", true)
      .not("lat", "is", null)
      .not("lng", "is", null);
    stores = (data ?? []) as NewStoreRow[];
  }

  return <NearbyClient stores={stores} />;
}
