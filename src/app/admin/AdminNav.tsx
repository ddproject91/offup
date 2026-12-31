import { logoutAction } from "./login/actions";

export type AdminPage = "events" | "stores" | "customers" | "up" | "up-brand_sale" | "up-timesale" | "up-groupbuy";

const OFF_PAGES: { key: AdminPage; label: string; href: string }[] = [
  { key: "events", label: "행사 관리", href: "/admin/events" },
  { key: "stores", label: "매장 관리", href: "/admin/stores" },
  { key: "customers", label: "고객 관리", href: "/admin/customers" },
];

const UP_PAGES: { key: AdminPage; label: string; href: string }[] = [
  { key: "up", label: "소식 관리", href: "/admin/up" },
  { key: "up-brand_sale", label: "온라인 브랜드 세일", href: "/admin/up?category=brand_sale" },
  { key: "up-timesale", label: "타임특가", href: "/admin/up?category=timesale" },
  { key: "up-groupbuy", label: "공동구매", href: "/admin/up?category=groupbuy" },
];

export default function AdminNav({ active }: { active: AdminPage }) {
  return (
    <div className="admin-topbar">
      <div className="admin-nav-groups">
        <div className="admin-nav-group">
          <span className="admin-nav-group-label">OFF</span>
          {OFF_PAGES.map((p) => (
            <a key={p.key} href={p.href} className={active === p.key ? "admin-nav-link on" : "admin-nav-link"}>
              {p.label}
            </a>
          ))}
        </div>
        <div className="admin-nav-group">
          <span className="admin-nav-group-label">UP</span>
          {UP_PAGES.map((p) => (
            <a key={p.key} href={p.href} className={active === p.key ? "admin-nav-link on" : "admin-nav-link"}>
              {p.label}
            </a>
          ))}
        </div>
      </div>
      <form action={logoutAction}>
        <button type="submit" className="logout-btn">로그아웃</button>
      </form>
    </div>
  );
}
