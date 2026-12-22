"use client";
import * as Dialog from "@radix-ui/react-dialog";
import {
  ArrowLeft,
  ArrowRight,
  ArrowDown,
  ArrowDownLeft,
  ArrowUp,
  ArrowUpRight,
  Bell,
  Briefcase,
  Car,
  ChevronDown,
  CirclePlus,
  Ellipsis,
  Gamepad2,
  Gift,
  GraduationCap,
  HeartPulse,
  House,
  Laptop,
  Moon,
  Plane,
  Receipt,
  Shield,
  ShoppingBag,
  Sun,
  TrendingUp,
  Utensils,
  Wallet,
  X,
} from "lucide-react";
import Link from "next/link";
import { useTheme } from "next-themes";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  animate,
} from "framer-motion";
import { useEffect } from "react";
import { vnd } from "@/lib/finance";
import { toast } from "sonner";

export async function api<T>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const response = await fetch("/api/" + path, {
    method,
    headers:
      body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error?.message ?? "Đã xảy ra lỗi.");
  return payload.data;
}
export function errorToast(error: unknown) {
  toast.error(error instanceof Error ? error.message : "Đã xảy ra lỗi.");
}
export function alertToasts(alerts: { title: string; message: string }[]) {
  alerts.forEach((alert) =>
    toast.warning(alert.title, { description: alert.message, duration: 6500 }),
  );
}
export const iconMap = {
  Wallet,
  Gift,
  TrendingUp,
  Briefcase,
  CirclePlus,
  Utensils,
  ShoppingBag,
  GraduationCap,
  Car,
  Gamepad2,
  House,
  HeartPulse,
  Receipt,
  Ellipsis,
  Laptop,
  Plane,
  Shield,
  Bell,
};
export function CategoryIcon({
  icon,
  color,
  size = 18,
}: {
  icon: string;
  color: string;
  size?: number;
}) {
  const Icon = iconMap[icon as keyof typeof iconMap] ?? Wallet;
  return (
    <span
      className="category-icon"
      style={{ color, backgroundColor: color + "20" }}
    >
      <Icon size={size} strokeWidth={1.85} />
    </span>
  );
}
export function Brand({ inverted = false }: { inverted?: boolean }) {
  return (
    <Link
      href="/"
      className={"brand " + (inverted ? "brand-inverted" : "")}
      aria-label="FinTrack, trang chủ"
    >
      <span className="brand-icon">
        <TrendingUp size={20} strokeWidth={2.4} />
      </span>
      <span>
        Fin<span>Track</span>
      </span>
    </Link>
  );
}
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <button
      className="icon-btn theme-btn"
      aria-label="Đổi chế độ sáng tối"
      title="Đổi chế độ sáng tối"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
    >
      <Sun size={19} className="theme-sun" />
      <Moon size={18} className="theme-moon" />
    </button>
  );
}
export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content">
          <Dialog.Close className="icon-btn dialog-close" aria-label="Đóng">
            <X size={20} />
          </Dialog.Close>
          <Dialog.Title className="dialog-title">{title}</Dialog.Title>
          <Dialog.Description className="dialog-description">
            {description}
          </Dialog.Description>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
export function PageHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <header className="page-heading">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        <p className="muted">{description}</p>
      </div>
      {action}
    </header>
  );
}
export function Panel({
  title,
  subtitle,
  action,
  children,
  className = "",
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={"panel " + className}>
      <header className="panel-head">
        <div>
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}
export function Empty({
  title = "Chưa có dữ liệu",
  description = "Dữ liệu sẽ xuất hiện tại đây khi bạn bắt đầu.",
  action,
}: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="empty">
      <div className="empty-art" aria-hidden="true">
        <svg viewBox="0 0 96 72" width="96" height="72" fill="none">
          <ellipse
            cx="48"
            cy="62"
            rx="35"
            ry="5"
            fill="currentColor"
            opacity=".12"
          />
          <rect
            x="26"
            y="12"
            width="44"
            height="46"
            rx="9"
            fill="currentColor"
            opacity=".1"
          />
          <path
            d="M38 25h20m-20 9h20m-20 9h12M17 23v10m-5-5h10m59 9v8m-4-4h8"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <rect
            x="26"
            y="12"
            width="44"
            height="46"
            rx="9"
            stroke="currentColor"
            strokeWidth="2"
          />
        </svg>
      </div>
      <strong>{title}</strong>
      <p>{description}</p>
      {action}
    </div>
  );
}
export function Skeleton() {
  return (
    <div className="skeleton-layout" aria-label="Đang tải dữ liệu">
      <div className="skeleton skeleton-heading" />
      <div className="stat-grid">
        {[1, 2, 3].map((x) => (
          <div className="skeleton skeleton-stat" key={x} />
        ))}
      </div>
      <div className="skeleton skeleton-wide" />
      <div className="skeleton skeleton-wide" />
    </div>
  );
}
export function QueryError({ reload }: { reload: () => void }) {
  return (
    <Empty
      title="Không tải được dữ liệu"
      description="Bạn có thể tải lại trang này."
      action={
        <button className="btn secondary" onClick={reload}>
          Thử lại
        </button>
      }
    />
  );
}
export function Currency({ value }: { value: number }) {
  const reduced = useReducedMotion();
  const count = useMotionValue(reduced ? value : 0);
  const display = useTransform(count, (raw) => vnd(Math.round(raw)));
  useEffect(() => {
    if (reduced) {
      count.set(value);
      return;
    }
    const feedback = animate(count, value, { duration: 0.65 });
    return () => feedback.stop();
  }, [count, value, reduced]);
  return <motion.span>{display}</motion.span>;
}
export function Stat({
  label,
  value,
  change,
  tone = "brand",
}: {
  label: string;
  value: number;
  change?: number | null;
  tone?: "income" | "expense" | "brand";
}) {
  const Icon =
    tone === "income"
      ? ArrowDownLeft
      : tone === "expense"
        ? ArrowUpRight
        : Wallet;
  const DeltaIcon = (change ?? 0) < 0 ? ArrowDown : ArrowUp;
  return (
    <article className={"stat-card stat-" + tone}>
      <div className="stat-top">
        <span className="stat-icon">
          <Icon size={20} />
        </span>
        <span>{label}</span>
      </div>
      <p className="stat-value">
        <Currency value={value} />
      </p>
      {change !== undefined && (
        <div className="stat-foot">
          <span className="delta">
            <DeltaIcon size={13} />
            {change === null
              ? "—"
              : new Intl.NumberFormat("vi-VN", {
                  maximumFractionDigits: 1,
                  signDisplay: "exceptZero",
                }).format(change) + "%"}
          </span>
          <span>so với tháng trước</span>
        </div>
      )}
    </article>
  );
}
export function Select({
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className="select-wrap">
      <select {...props}>{children}</select>
      <ChevronDown size={15} aria-hidden="true" />
    </span>
  );
}
export function Pagination({
  page,
  size,
  total,
  onPage,
}: {
  page: number;
  size: number;
  total: number;
  onPage: (page: number) => void;
}) {
  const max = Math.max(1, Math.ceil(total / size));
  return (
    <div className="pagination">
      <span>
        {total ? (page - 1) * size + 1 : 0}–{Math.min(page * size, total)} /{" "}
        {total} mục
      </span>
      <div>
        <button
          className="icon-btn"
          aria-label="Trang trước"
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
        >
          <ArrowLeft size={16} />
        </button>
        <span>
          {page} / {max}
        </span>
        <button
          className="icon-btn"
          aria-label="Trang sau"
          disabled={page >= max}
          onClick={() => onPage(page + 1)}
        >
          <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}
export function Confirm({
  title,
  detail,
  open,
  onClose,
  onConfirm,
  busy,
}: {
  title: string;
  detail: string;
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  busy: boolean;
}) {
  return (
    <Modal
      open={open}
      onOpenChange={(value) => {
        if (!value && !busy) onClose();
      }}
      title={title}
      description={detail}
    >
      <div className="form-actions">
        <button className="btn secondary" onClick={onClose} disabled={busy}>
          Hủy
        </button>
        <button className="btn danger" onClick={onConfirm} disabled={busy}>
          {busy ? "Đang xử lý…" : "Xác nhận"}
        </button>
      </div>
    </Modal>
  );
}
