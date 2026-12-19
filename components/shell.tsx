"use client";
import {
  Bell,
  ChartNoAxesCombined,
  ChevronDown,
  Goal,
  LayoutGrid,
  LogOut,
  PanelLeft,
  Plus,
  Receipt,
  Search,
  Shield,
  Tags,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion, useReducedMotion } from "framer-motion";
import { toast } from "sonner";
import { api, Brand, errorToast, Modal, ThemeToggle } from "./ui";
import { TransactionModal } from "./transactions";
import type { Notice, UserView } from "./types";

const userLinks = [
  { href: "/dashboard", title: "Tổng quan", icon: LayoutGrid },
  { href: "/transactions", title: "Giao dịch", icon: Receipt },
  { href: "/budgets", title: "Ngân sách", icon: Wallet },
  { href: "/goals", title: "Mục tiêu", icon: Goal },
  { href: "/reports", title: "Báo cáo", icon: ChartNoAxesCombined },
];
const adminLinks = [
  { href: "/admin", title: "Tổng quan", icon: LayoutGrid },
  { href: "/admin/users", title: "Người dùng", icon: Users },
  { href: "/admin/categories", title: "Danh mục", icon: Tags },
];
export function Avatar({
  user,
}: {
  user: Pick<UserView, "fullName" | "avatarUrl">;
}) {
  return (
    <span className="avatar">
      {user.avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={user.avatarUrl} alt="" referrerPolicy="no-referrer" />
      ) : (
        user.fullName
          .trim()
          .split(/\s+/)
          .slice(-2)
          .map((word) => word[0])
          .join("")
          .toUpperCase()
      )}
    </span>
  );
}
export function Shell({
  user,
  children,
}: {
  user: UserView;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const client = useQueryClient();
  const [collapsed, setCollapsed] = useState(false);
  const [transaction, setTransaction] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const reduced = useReducedMotion();
  const inAdmin = pathname.startsWith("/admin");
  const links = inAdmin ? adminLinks : userLinks;
  const profile = useQuery({
    queryKey: ["profile"],
    queryFn: () => api<UserView>("me"),
    initialData: user,
  });
  const notifications = useQuery({
    queryKey: ["notifications"],
    queryFn: () => api<{ items: Notice[]; unread: number }>("notifications"),
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);
  async function logout() {
    try {
      await api("auth/logout", "POST");
      client.clear();
      toast.success("Đã đăng xuất.");
      router.replace("/login");
      router.refresh();
    } catch (error) {
      errorToast(error);
    }
  }
  function navigateSearch() {
    router.push("/transactions?q=" + encodeURIComponent(search.trim()));
    setSearchOpen(false);
  }
  const nav = (mobile: boolean) =>
    links.map(({ href, title, icon: Icon }) => (
      <Link
        key={href}
        href={href}
        title={title}
        className={
          (mobile ? "" : "side-link ") + (pathname === href ? "active" : "")
        }
        aria-current={pathname === href ? "page" : undefined}
      >
        <Icon size={mobile ? 18 : 19} />
        <span>{title}</span>
      </Link>
    ));
  return (
    <div className={"shell " + (collapsed ? "collapsed" : "")}>
      <aside className="sidebar">
        <Brand />
        <p className="nav-section">
          {inAdmin ? "QUẢN TRỊ HỆ THỐNG" : "TÀI CHÍNH CÁ NHÂN"}
        </p>
        <nav aria-label="Điều hướng chính">
          {nav(false)}
          {!inAdmin && (
            <Link
              href="/notifications"
              title="Thông báo"
              className={
                "side-link " + (pathname === "/notifications" ? "active" : "")
              }
            >
              <Bell size={19} />
              <span>Thông báo</span>
            </Link>
          )}
        </nav>
        <div className="side-footer">
          {user.role === "ADMIN" && (
            <Link
              href={inAdmin ? "/dashboard" : "/admin"}
              className="side-link"
              title={inAdmin ? "Tài chính cá nhân" : "Khu quản trị"}
            >
              <Shield size={19} />
              <span>{inAdmin ? "Tài chính cá nhân" : "Khu quản trị"}</span>
            </Link>
          )}
          <div className="side-identity">
            <Avatar user={profile.data} />
            <div>
              <strong>{profile.data.fullName}</strong>
              <small>
                {user.role === "ADMIN" ? "Quản trị viên" : "Tài khoản cá nhân"}
              </small>
            </div>
          </div>
        </div>
      </aside>
      <div className="shell-main">
        <header className="topbar">
          <div className="top-left">
            <div className="mobile-brand">
              <Brand />
            </div>
            <button
              className="icon-btn collapse-btn"
              aria-label="Thu gọn hoặc mở sidebar"
              onClick={() => setCollapsed(!collapsed)}
            >
              <PanelLeft size={18} />
            </button>
            <button
              className="quick-search"
              onClick={() => setSearchOpen(true)}
              aria-label="Tìm kiếm nhanh"
            >
              <Search size={17} />
              <span>Tìm kiếm nhanh</span>
              <kbd>Ctrl K</kbd>
            </button>
          </div>
          <div className="top-actions">
            <ThemeToggle />
            <Link
              href="/notifications"
              className="icon-btn bell-btn"
              aria-label="Thông báo"
            >
              <Bell size={18} />
              {!!notifications.data?.unread && (
                <i>
                  {notifications.data.unread > 99
                    ? "99+"
                    : notifications.data.unread}
                </i>
              )}
            </Link>
            <details className="user-menu" key={pathname}>
              <summary aria-label="Menu người dùng">
                <Avatar user={profile.data} />
                <ChevronDown size={13} />
              </summary>
              <div className="user-dropdown">
                <Link href="/profile">
                  <UserRound size={16} /> Hồ sơ cá nhân
                </Link>
                {user.role === "ADMIN" && (
                  <Link href={inAdmin ? "/dashboard" : "/admin"}>
                    <Shield size={16} />
                    {inAdmin ? "Tài chính cá nhân" : "Khu quản trị"}
                  </Link>
                )}
                <button onClick={logout}>
                  <LogOut size={16} /> Đăng xuất
                </button>
              </div>
            </details>
          </div>
        </header>
        <motion.main
          className="content"
          key={pathname}
          initial={reduced ? false : { opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          {children}
        </motion.main>
      </div>
      <nav className="bottom-nav" aria-label="Điều hướng di động">
        {nav(true)}
      </nav>
      <button
        className="btn primary floating-add"
        aria-label="Thêm giao dịch nhanh"
        title="Thêm giao dịch nhanh"
        onClick={() => setTransaction(true)}
      >
        <Plus size={24} />
      </button>
      <TransactionModal
        open={transaction}
        close={() => setTransaction(false)}
      />
      <Modal
        open={searchOpen}
        onOpenChange={setSearchOpen}
        title="Tìm kiếm nhanh"
        description="Tìm giao dịch theo ghi chú hoặc mở một trang."
      >
        <form
          className="form-stack"
          onSubmit={(event) => {
            event.preventDefault();
            navigateSearch();
          }}
        >
          <input
            className="search-input"
            aria-label="Ghi chú giao dịch"
            placeholder="VD Cà phê"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button className="btn primary">
            <Search size={16} /> Tìm giao dịch
          </button>
        </form>
        <div className="search-results">
          {links.map(({ href, title, icon: Icon }) => (
            <Link key={href} href={href} onClick={() => setSearchOpen(false)}>
              <Icon size={16} />
              {title}
            </Link>
          ))}
        </div>
      </Modal>
    </div>
  );
}
