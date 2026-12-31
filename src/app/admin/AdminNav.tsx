import { logoutAction } from "./login/actions";

type AdminPage = "events" | "stores" | "customers" | "up";

const OFF_PAGES: { key: AdminPage; label: string; href: string }[] = [
  { key: "events", label: "행사 관리", href: "/admin/events" },
  { key: "stores", label: "매장 관리", href: "/admin/stores" },
  { key: "customers", label: "고객 관리", href: "/admin/customers" },
];

const UP_PAGES: { key: AdminPage; label: string; href: string }[] = [
  { key: "up", label: "UP 소식 관리", href: "/admin/up" },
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
