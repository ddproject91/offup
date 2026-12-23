export interface NewStoreRow {
  id: string;
  name: string;
  category: string | null;
  description: string | null;
  address: string;
  lat: number | null;
  lng: number | null;
  opened_date: string | null;
  link_url: string | null;
  image_url: string | null;
  verify_status: string | null;
  published: boolean;
}

/** Haversine distance in kilometers between two lat/lng points. */
export function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function fmtDistance(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)}m`;
  return `${km.toFixed(1)}km`;
}

export function fmtOpenedDate(d: string | null): string {
  if (!d) return "";
  const [y, m, day] = d.split("-");
  return `${y}.${Number(m)}.${Number(day)} 오픈`;
}
