"use server";

import { revalidatePath } from "next/cache";
import { getSupabaseAdmin } from "@/lib/supabase";
import { assertAdmin } from "@/lib/adminAuth";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export async function uploadImageAction(formData: FormData) {
  await assertAdmin();
  const file = formData.get("file");
  if (!(file instanceof File)) return { ok: false as const, error: "파일이 없습니다." };
  if (!file.type.startsWith("image/")) return { ok: false as const, error: "이미지 파일만 업로드할 수 있어요." };
  if (file.size > MAX_UPLOAD_BYTES) return { ok: false as const, error: "파일이 너무 커요 (최대 5MB)." };

  const supabase = getSupabaseAdmin();
  if (!supabase) return { ok: false as const, error: "Supabase가 설정되지 않았습니다." };

  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `stores/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error } = await supabase.storage.from("images").upload(path, file, {
    contentType: file.type,
    cacheControl: "31536000",
  });
  if (error) return { ok: false as const, error: error.message };

  const { data } = supabase.storage.from("images").getPublicUrl(path);
  return { ok: true as const, url: data.publicUrl };
}

/** Kakao Local API로 주소 → 위/경도 변환. 키가 없거나 매칭 실패 시 null. */
async function geocodeAddress(address: string): Promise<{ lat: number; lng: number } | null> {
  const key = process.env.KAKAO_REST_API_KEY;
  if (!key || !address.trim()) return null;

  async function query(url: string) {
    const res = await fetch(url, { headers: { Authorization: `KakaoAK ${key}` } });
    if (!res.ok) return null;
    const data: { documents?: Array<{ x: string; y: string }> } = await res.json();
    const doc = data.documents?.[0];
    if (!doc) return null;
    return { lat: parseFloat(doc.y), lng: parseFloat(doc.x) };
  }

  const addressResult = await query(
    `https://dapi.kakao.com/v2/local/search/address.json?query=${encodeURIComponent(address)}`,
  );
  if (addressResult) return addressResult;

  // 정확한 지번/도로명 형식이 아니면 키워드 검색으로 재시도 (상호명이 섞인 주소 등).
  return query(`https://dapi.kakao.com/v2/local/search/keyword.json?query=${encodeURIComponent(address)}`);
}

export interface StoreInput {
  id?: string;
  name: string;
  category: string;
  address: string;
  description: string;
  opened_date: string;
  link_url: string;
  image_url: string;
  verify_status: string;
  published: boolean;
}

export async function saveStoreAction(input: StoreInput) {
  await assertAdmin();
  const supabase = getSupabaseAdmin();
  if (!supabase) return { ok: false as const, error: "Supabase가 설정되지 않았습니다." };
  if (!input.name.trim()) return { ok: false as const, error: "매장명을 입력해주세요." };
  if (!input.address.trim()) return { ok: false as const, error: "주소를 입력해주세요." };

  const geocoded = await geocodeAddress(input.address.trim());

  const row = {
    name: input.name.trim(),
    category: input.category || null,
    address: input.address.trim(),
    lat: geocoded?.lat ?? null,
    lng: geocoded?.lng ?? null,
    description: input.description || null,
    opened_date: input.opened_date || null,
    link_url: input.link_url || null,
    image_url: input.image_url || null,
    verify_status: input.verify_status || "확인 필요",
    published: input.published,
  };

  const query = input.id
    ? supabase.from("new_stores").update(row).eq("id", input.id)
    : supabase.from("new_stores").insert(row);

  const { error } = await query;
  if (error) return { ok: false as const, error: error.message };

  revalidatePath("/nearby");
  revalidatePath("/admin/stores");
  return { ok: true as const, geocoded: !!geocoded };
}

export async function deleteStoreAction(id: string) {
  await assertAdmin();
  const supabase = getSupabaseAdmin();
  if (!supabase) return { ok: false as const, error: "Supabase가 설정되지 않았습니다." };

  const { error } = await supabase.from("new_stores").delete().eq("id", id);
  if (error) return { ok: false as const, error: error.message };

  revalidatePath("/nearby");
  revalidatePath("/admin/stores");
  return { ok: true as const };
}
