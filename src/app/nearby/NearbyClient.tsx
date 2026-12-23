"use client";

import { useEffect, useRef, useState } from "react";
import AuthHeaderActions from "@/components/auth/AuthHeaderActions";
import { distanceKm, fmtDistance, fmtOpenedDate, type NewStoreRow } from "@/lib/newStores";

const RADIUS_OPTIONS = [1, 3, 5, 10];

type GeoStatus = "loading" | "granted" | "denied" | "unsupported";

interface Pos {
  lat: number;
  lng: number;
}

// Kakao Maps JS SDK는 별도 타입 패키지가 없어 window.kakao를 any로 다룬다.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type KakaoNS = any;

function levelForRadius(km: number): number {
  if (km <= 1) return 5;
  if (km <= 3) return 6;
  if (km <= 5) return 7;
  return 9;
}

export default function NearbyClient({ stores }: { stores: NewStoreRow[] }) {
  const [pos, setPos] = useState<Pos | null>(null);
  const [geoStatus, setGeoStatus] = useState<GeoStatus>("loading");
  const [radiusKm, setRadiusKm] = useState(5);
  const [sdkReady, setSdkReady] = useState(false);

  const mapElRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<KakaoNS>(null);
  const markersRef = useRef<KakaoNS[]>([]);

  function requestLocation() {
    if (!("geolocation" in navigator)) {
      setGeoStatus("unsupported");
      return;
    }
    setGeoStatus("loading");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setPos({ lat: p.coords.latitude, lng: p.coords.longitude });
        setGeoStatus("granted");
      },
      () => setGeoStatus("denied"),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  useEffect(() => {
    requestLocation();
  }, []);

  // 카카오맵 JS SDK 로드 (NEXT_PUBLIC_KAKAO_JS_KEY 없으면 지도 없이 목록만 표시)
  useEffect(() => {
    const jsKey = process.env.NEXT_PUBLIC_KAKAO_JS_KEY;
    if (!jsKey) return;
    if ((window as unknown as { kakao?: KakaoNS }).kakao?.maps) {
      setSdkReady(true);
      return;
    }
    const script = document.createElement("script");
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${jsKey}&autoload=false`;
    script.async = true;
    script.onload = () => {
      (window as unknown as { kakao: KakaoNS }).kakao.maps.load(() => setSdkReady(true));
    };
    document.head.appendChild(script);
  }, []);

  const withDistance = pos
    ? stores
        .filter((s) => s.lat !== null && s.lng !== null)
        .map((s) => ({ ...s, dist: distanceKm(pos.lat, pos.lng, s.lat as number, s.lng as number) }))
        .filter((s) => s.dist <= radiusKm)
        .sort((a, b) => a.dist - b.dist)
    : [];

  useEffect(() => {
    if (!sdkReady || !pos || !mapElRef.current) return;
    const kakao = (window as unknown as { kakao: KakaoNS }).kakao;

    if (!mapRef.current) {
      mapRef.current = new kakao.maps.Map(mapElRef.current, {
        center: new kakao.maps.LatLng(pos.lat, pos.lng),
        level: levelForRadius(radiusKm),
      });
    } else {
      mapRef.current.setCenter(new kakao.maps.LatLng(pos.lat, pos.lng));
      mapRef.current.setLevel(levelForRadius(radiusKm));
    }

    markersRef.current.forEach((m) => m.setMap(null));
    markersRef.current = [];

    const userMarker = new kakao.maps.Marker({
      position: new kakao.maps.LatLng(pos.lat, pos.lng),
      map: mapRef.current,
    });
    markersRef.current.push(userMarker);

    withDistance.forEach((s) => {
      const marker = new kakao.maps.Marker({
        position: new kakao.maps.LatLng(s.lat as number, s.lng as number),
        map: mapRef.current,
      });
      const infowindow = new kakao.maps.InfoWindow({ content: `<div style="padding:6px 10px;font-size:12px;white-space:nowrap;">${s.name}</div>` });
      kakao.maps.event.addListener(marker, "click", () => infowindow.open(mapRef.current, marker));
      markersRef.current.push(marker);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sdkReady, pos, radiusKm, stores]);

  return (
    <div>
      <nav className="nav">
        <div className="wrap nav-row">
          <a href="/" className="brand">
            <img src="/logo.png" alt="OFF UP" className="brand-logo" />
          </a>
          <a href="/nearby" className="nav-nearby-link on">내 주변</a>
          <AuthHeaderActions />
        </div>
      </nav>

      <div className="wrap nearby-wrap">
        <p className="section-label">NEARBY</p>
        <h1>우리 동네 신규 오픈 매장</h1>
        <p className="lede">현재 위치 기준으로 가까운 거리순으로 보여드려요.</p>

        <div className="radius-row">
          {RADIUS_OPTIONS.map((km) => (
            <button
              key={km}
              className={`radius-chip${radiusKm === km ? " on" : ""}`}
              onClick={() => setRadiusKm(km)}
            >
              {km}km
            </button>
          ))}
        </div>

        {geoStatus === "loading" && <p className="feed-empty">내 위치를 확인하는 중...</p>}

        {(geoStatus === "denied" || geoStatus === "unsupported") && (
          <div className="geo-error">
            <p>
              {geoStatus === "denied"
                ? "위치 권한이 거부돼서 가까운 매장을 보여드릴 수 없어요. 브라우저 설정에서 위치 권한을 허용한 뒤 다시 시도해주세요."
                : "이 브라우저에서는 위치 확인을 지원하지 않아요."}
            </p>
            {geoStatus === "denied" && (
              <button className="retry-btn" onClick={requestLocation}>위치 다시 확인하기</button>
            )}
            <h2 className="list-title fallback-title">전체 매장 ({stores.length})</h2>
            <div className="store-list">
              {stores.map((s) => (
                <StoreCard key={s.id} s={s} />
              ))}
            </div>
          </div>
        )}

        {geoStatus === "granted" && (
          <>
            {process.env.NEXT_PUBLIC_KAKAO_JS_KEY && <div className="map-box" ref={mapElRef} />}

            <h2 className="list-title">{radiusKm}km 이내 매장 ({withDistance.length})</h2>
            {withDistance.length === 0 ? (
              <p className="feed-empty">이 범위 안에는 아직 등록된 신규 매장이 없어요.</p>
            ) : (
              <div className="store-list">
                {withDistance.map((s) => (
                  <StoreCard key={s.id} s={s} dist={s.dist} />
                ))}
              </div>
            )}
          </>
        )}
      </div>

      <style>{`
        .nav-nearby-link.on { color: var(--text); }
        .nearby-wrap { padding-block: 28px 80px; }
        .nearby-wrap h1 { font-size: 26px; margin: 4px 0 8px; }
        .nearby-wrap .lede { color: var(--text-soft); margin-bottom: 20px; }
        .radius-row { display: flex; gap: 8px; margin-bottom: 20px; }
        .radius-chip { font-size: 12.5px; font-weight: 700; padding: 7px 16px; border-radius: 999px; background: var(--surface); border: 1px solid var(--line); color: var(--text-soft); cursor: pointer; }
        .radius-chip.on { background: var(--accent); border-color: var(--accent); color: #fff; }
        .feed-empty { color: var(--text-faint); font-size: 13.5px; padding: 20px 0; }
        .geo-error { background: var(--surface); border: 1px solid var(--line); border-radius: 14px; padding: 18px; margin-bottom: 24px; }
        .geo-error p { color: var(--text-soft); font-size: 13.5px; margin-bottom: 12px; }
        .retry-btn { background: var(--text); color: var(--bg); border: none; border-radius: 999px; padding: 9px 18px; font-size: 13px; font-weight: 700; cursor: pointer; }
        .fallback-title { margin-top: 20px; }
        .map-box { width: 100%; height: 320px; border-radius: 16px; overflow: hidden; margin-bottom: 24px; border: 1px solid var(--line); }
        .list-title { font-size: 16px; font-weight: 900; margin: 0 0 14px; }
        .store-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 14px; }
        .store-card { display: block; background: var(--surface); border: 1px solid var(--line); border-radius: 14px; overflow: hidden; text-decoration: none; color: inherit; }
        .store-thumb { width: 100%; aspect-ratio: 4 / 3; background: var(--surface-2); object-fit: cover; display: block; }
        .store-thumb-empty { width: 100%; aspect-ratio: 4 / 3; background: var(--surface-2); display: flex; align-items: center; justify-content: center; color: var(--text-faint); font-size: 12px; }
        .store-body { padding: 12px 14px 14px; }
        .store-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 4px; }
        .store-dist { font-size: 11.5px; font-weight: 700; color: var(--accent); flex: none; }
        .store-name { font-size: 14.5px; font-weight: 800; margin: 0; }
        .store-meta { font-size: 12px; color: var(--text-soft); margin: 4px 0 0; }
      `}</style>
    </div>
  );
}

function StoreCard({ s, dist }: { s: NewStoreRow; dist?: number }) {
  const inner = (
    <>
      {s.image_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={s.image_url} alt="" className="store-thumb" />
      ) : (
        <div className="store-thumb-empty">이미지 없음</div>
      )}
      <div className="store-body">
        <div className="store-top">
          <p className="store-name">{s.name}</p>
          {dist !== undefined && <span className="store-dist num">{fmtDistance(dist)}</span>}
        </div>
        <p className="store-meta">{[s.category, s.address].filter(Boolean).join(" · ")}</p>
        {s.opened_date && <p className="store-meta">{fmtOpenedDate(s.opened_date)}</p>}
      </div>
    </>
  );

  return s.link_url ? (
    <a href={s.link_url} target="_blank" rel="noopener noreferrer" className="store-card">
      {inner}
    </a>
  ) : (
    <div className="store-card">{inner}</div>
  );
}
