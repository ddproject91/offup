"use client";

import { useState } from "react";
import type { NewStoreRow } from "@/lib/newStores";
import ImageField from "@/components/ImageField";
import { saveStoreAction, deleteStoreAction, uploadImageAction, type StoreInput } from "./actions";

const EMPTY: StoreInput = {
  name: "",
  category: "",
  address: "",
  description: "",
  opened_date: "",
  link_url: "",
  image_url: "",
  verify_status: "확인 필요",
  published: true,
};

export default function StoresEditor({ initialStores }: { initialStores: NewStoreRow[] }) {
  const [stores, setStores] = useState<NewStoreRow[]>(initialStores);
  const [form, setForm] = useState<StoreInput>(EMPTY);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>("all");

  const categories = Array.from(new Set(stores.map((s) => s.category).filter((c): c is string => Boolean(c))));
  const filteredStores = filter === "all" ? stores : stores.filter((s) => s.category === filter);

  function startEdit(s: NewStoreRow) {
    setEditingId(s.id);
    setSaveNotice(null);
    setForm({
      id: s.id,
      name: s.name,
      category: s.category ?? "",
      address: s.address,
      description: s.description ?? "",
      opened_date: s.opened_date ?? "",
      link_url: s.link_url ?? "",
      image_url: s.image_url ?? "",
      verify_status: s.verify_status ?? "확인 필요",
      published: s.published,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetForm() {
    setEditingId(null);
    setForm(EMPTY);
    setSaveError(null);
    setSaveNotice(null);
  }

  async function handleSave() {
    setSaving(true);
    setSaveError(null);
    setSaveNotice(null);
    const result = await saveStoreAction(editingId ? { ...form, id: editingId } : form);
    setSaving(false);
    if (!result.ok) {
      setSaveError(result.error);
      return;
    }
    if (!result.geocoded) {
      setSaveNotice("저장했지만 주소를 좌표로 변환하지 못했어요. 주소를 다시 확인해주세요 — 좌표가 없으면 지도에 표시되지 않아요.");
    }
    location.reload();
  }

  async function handleDelete(id: string) {
    if (!confirm("이 매장을 삭제할까요?")) return;
    const result = await deleteStoreAction(id);
    if (!result.ok) {
      alert("삭제 실패: " + result.error);
      return;
    }
    setStores((prev) => prev.filter((s) => s.id !== id));
    if (editingId === id) resetForm();
  }

  return (
    <div>
      <div className="form-card">
        <h2>{editingId ? "매장 수정" : "새 매장 추가"}</h2>
        <p className="form-hint">주소를 입력하면 저장할 때 자동으로 좌표를 변환해 지도에 표시해요. 정확한 지번/도로명 주소를 입력해주세요.</p>
        <div className="grid2">
          <label className="field">
            <span className="field-label">매장명 *</span>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </label>
          <label className="field">
            <span className="field-label">카테고리</span>
            <input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="예: 카페, 편집샵, 디저트" />
          </label>
          <label className="field grid2-full">
            <span className="field-label">주소 *</span>
            <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="예: 서울 성동구 성수이로 12길 8" />
          </label>
          <label className="field">
            <span className="field-label">오픈일</span>
            <input type="date" value={form.opened_date} onChange={(e) => setForm({ ...form, opened_date: e.target.value })} />
          </label>
          <label className="field">
            <span className="field-label">인스타/홈페이지 링크</span>
            <input value={form.link_url} onChange={(e) => setForm({ ...form, link_url: e.target.value })} placeholder="https://..." />
          </label>
        </div>

        <ImageField value={form.image_url} onChange={(v) => setForm({ ...form, image_url: v })} upload={uploadImageAction} />

        <label className="field">
          <span className="field-label">소개</span>
          <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} />
        </label>

        <div className="grid2">
          <label className="field">
            <span className="field-label">검수 상태</span>
            <select value={form.verify_status} onChange={(e) => setForm({ ...form, verify_status: e.target.value })}>
              <option value="확인 필요">확인 필요</option>
              <option value="부분 확인">부분 확인</option>
              <option value="확인">확인</option>
            </select>
          </label>
          <label className="field checkbox-field">
            <input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} />
            <span>사이트에 노출</span>
          </label>
        </div>

        {saveError && <p className="field-error">{saveError}</p>}
        {saveNotice && <p className="field-notice">{saveNotice}</p>}

        <div className="form-actions">
          <button className="btn-save" onClick={handleSave} disabled={saving}>
            {saving ? "저장 중..." : editingId ? "수정 저장" : "매장 추가"}
          </button>
          {editingId && (
            <button className="btn-cancel" onClick={resetForm} type="button">취소</button>
          )}
        </div>
      </div>

      <h2 className="list-title">{filter === "all" ? "전체 매장" : filter} ({filteredStores.length})</h2>
      {categories.length > 0 && (
        <div className="filter-tabs">
          <button type="button" className={filter === "all" ? "filter-tab on" : "filter-tab"} onClick={() => setFilter("all")}>전체</button>
          {categories.map((c) => (
            <button key={c} type="button" className={filter === c ? "filter-tab on" : "filter-tab"} onClick={() => setFilter(c)}>
              {c}
            </button>
          ))}
        </div>
      )}
      <div className="event-list">
        {filteredStores.length === 0 && <p className="empty">등록된 매장이 없어요.</p>}
        {filteredStores.map((s) => (
          <div key={s.id} className="event-row">
            <div className="event-thumb">
              {s.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={s.image_url} alt="" />
              ) : (
                <span className="no-img">이미지 없음</span>
              )}
            </div>
            <div className="event-info">
              <p className="event-title">
                {s.name} {!s.published && <span className="badge-hidden">비공개</span>}
                {(s.lat === null || s.lng === null) && <span className="badge-warn">좌표 없음</span>}
              </p>
              <p className="event-meta">
                {[s.category, s.address].filter(Boolean).join(" · ")}
              </p>
            </div>
            <div className="event-actions">
              <button onClick={() => startEdit(s)}>수정</button>
              <button onClick={() => handleDelete(s.id)} className="danger">삭제</button>
            </div>
          </div>
        ))}
      </div>

      <style>{`
        .form-card { background: #fff; border: 1px solid #E1E1DD; border-radius: 16px; padding: 24px; margin-bottom: 32px; }
        .form-card h2 { font-size: 16px; font-weight: 900; margin: 0 0 8px; }
        .form-hint { font-size: 12.5px; color: #5B5D61; margin: 0 0 16px; }
        .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 14px; }
        .grid2-full { grid-column: 1 / -1; }
        .field { display: flex; flex-direction: column; gap: 6px; margin-bottom: 14px; }
        .field-label { font-size: 12px; font-weight: 700; color: #5B5D61; }
        .field input[type="text"], .field input[type="date"], .field select, .field textarea, .field input:not([type]) {
          border: 1px solid #E1E1DD; border-radius: 10px; padding: 9px 12px; font-size: 13.5px; font-family: inherit; outline: none;
        }
        .field input:focus, .field select:focus, .field textarea:focus { border-color: #FF4A2B; }
        .field-error { color: #E8380F; font-size: 12px; margin: 4px 0 0; }
        .field-notice { color: #B85B00; font-size: 12px; margin: 4px 0 0; }
        .checkbox-field { flex-direction: row; align-items: center; gap: 8px; margin-top: 20px; }
        .image-row { display: flex; gap: 8px; }
        .image-row input { flex: 1; min-width: 0; }
        .upload-btn {
          flex: none; border: 1px solid #E1E1DD; border-radius: 10px; padding: 9px 14px; font-size: 12.5px;
          cursor: pointer; white-space: nowrap; background: #F5F5F2;
        }
        .upload-btn:hover { border-color: #9A9C9F; }
        .image-preview { margin-top: 8px; width: 160px; height: 120px; object-fit: cover; border-radius: 10px; border: 1px solid #E1E1DD; }
        .form-actions { display: flex; gap: 10px; margin-top: 8px; }
        .btn-save { background: #17181A; color: #fff; border: none; border-radius: 999px; padding: 11px 22px; font-size: 13.5px; font-weight: 700; cursor: pointer; }
        .btn-save:disabled { opacity: 0.6; cursor: default; }
        .btn-cancel { background: none; border: 1px solid #E1E1DD; border-radius: 999px; padding: 11px 22px; font-size: 13.5px; cursor: pointer; }

        .list-title { font-size: 15px; font-weight: 900; margin: 0 0 12px; }
        .event-list { display: flex; flex-direction: column; gap: 10px; }
        .empty { color: #9A9C9F; font-size: 13px; }
        .event-row { display: flex; align-items: center; gap: 14px; background: #fff; border: 1px solid #E1E1DD; border-radius: 12px; padding: 10px 14px; }
        .event-thumb { width: 64px; height: 48px; flex: none; border-radius: 8px; overflow: hidden; background: #F5F5F2; display: flex; align-items: center; justify-content: center; }
        .event-thumb img { width: 100%; height: 100%; object-fit: cover; }
        .no-img { font-size: 9px; color: #9A9C9F; text-align: center; }
        .event-info { flex: 1; min-width: 0; }
        .event-title { font-size: 14px; font-weight: 700; margin: 0; }
        .badge-hidden { font-size: 10px; font-weight: 700; color: #E8380F; background: #FFE2DA; padding: 2px 7px; border-radius: 999px; margin-left: 6px; }
        .badge-warn { font-size: 10px; font-weight: 700; color: #B85B00; background: #FFEFCF; padding: 2px 7px; border-radius: 999px; margin-left: 6px; }
        .event-meta { font-size: 12px; color: #5B5D61; margin: 2px 0 0; }
        .event-actions { display: flex; gap: 6px; flex: none; }
        .event-actions button { border: 1px solid #E1E1DD; background: #fff; border-radius: 8px; padding: 6px 12px; font-size: 12.5px; cursor: pointer; }
        .event-actions button:hover { border-color: #9A9C9F; }
        .event-actions button.danger { color: #E8380F; border-color: #FFE2DA; }
        .event-actions button.danger:hover { border-color: #E8380F; }
      `}</style>
    </div>
  );
}
