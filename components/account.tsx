"use client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck, KeyRound, UserRound } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { dateLabel } from "@/lib/finance";
import type { Notice, UserView } from "./types";
import {
  api,
  CategoryIcon,
  Empty,
  errorToast,
  PageHeading,
  Panel,
  QueryError,
  Skeleton,
} from "./ui";

export function Notifications() {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["notifications"],
    queryFn: () => api<{ items: Notice[]; unread: number }>("notifications"),
  });
  const [busy, setBusy] = useState("");
  async function read(id: string) {
    setBusy(id);
    try {
      await api("notifications/" + id, "PATCH");
      toast.success(
        id === "read-all"
          ? "Đã đánh dấu tất cả là đã đọc."
          : "Đã đánh dấu là đã đọc.",
      );
      await client.invalidateQueries({ queryKey: ["notifications"] });
    } catch (error) {
      errorToast(error);
    } finally {
      setBusy("");
    }
  }
  return (
    <>
      <PageHeading
        title="Thông báo"
        description="Xem cảnh báo và cập nhật về ngân sách."
        action={
          <button
            className="btn secondary"
            disabled={!!busy || !query.data?.unread}
            onClick={() => read("read-all")}
          >
            <CheckCheck size={17} /> Đọc tất cả
          </button>
        }
      />
      <Panel
        title="Hộp thông báo"
        action={
          <span className="badge">
            <Bell size={12} /> {query.data?.unread ?? 0} chưa đọc
          </span>
        }
      >
        {query.isPending ? (
          <Skeleton />
        ) : query.isError ? (
          <QueryError reload={() => query.refetch()} />
        ) : query.data.items.length ? (
          query.data.items.map((row) => (
            <article
              className={"notice-row " + (!row.isRead ? "unread" : "")}
              key={row.id}
            >
              <CategoryIcon
                icon="Bell"
                color={
                  row.type === "BUDGET_LIMIT" || row.dedupeKey?.endsWith(":100")
                    ? "#c7474c"
                    : "#ae7911"
                }
              />
              <div>
                <strong>{row.title}</strong>
                <p>{row.message}</p>
                <small>{dateLabel(row.createdAt)}</small>
              </div>
              {!row.isRead && (
                <button
                  className="btn secondary"
                  disabled={!!busy}
                  onClick={() => read(row.id)}
                >
                  Đánh dấu đã đọc
                </button>
              )}
            </article>
          ))
        ) : (
          <Empty title="Hộp thông báo đang trống" />
        )}
      </Panel>
    </>
  );
}
export function Profile() {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["profile"],
    queryFn: () => api<UserView>("me"),
  });
  const [busy, setBusy] = useState("");
  async function save(
    event: React.FormEvent<HTMLFormElement>,
    isPassword: boolean,
  ) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setBusy(isPassword ? "password" : "profile");
    try {
      if (isPassword) {
        if (values.get("password") !== values.get("confirm"))
          throw new Error("Mật khẩu nhập lại chưa khớp.");
        await api("me/password", "PATCH", {
          current: values.get("current"),
          password: values.get("password"),
        });
        form.reset();
        toast.success("Đã đổi mật khẩu.");
      } else {
        const result = await api<UserView>("me", "PATCH", {
          fullName: values.get("fullName"),
          phone: values.get("phone") || null,
          avatarUrl: values.get("avatarUrl") || null,
        });
        client.setQueryData(["profile"], result);
        toast.success("Đã cập nhật hồ sơ.");
      }
    } catch (error) {
      errorToast(error);
    } finally {
      setBusy("");
    }
  }
  return (
    <>
      <PageHeading
        title="Hồ sơ cá nhân"
        description="Cập nhật thông tin tài khoản và mật khẩu."
      />
      {query.isPending ? (
        <Skeleton />
      ) : query.isError ? (
        <QueryError reload={() => query.refetch()} />
      ) : (
        <div className="profile-grid">
          <Panel title="Thông tin cá nhân" action={<UserRound size={18} />}>
            <form className="form-stack" onSubmit={(e) => save(e, false)}>
              <label>
                Email
                <input type="email" value={query.data.email} readOnly />
              </label>
              <label>
                Họ và tên
                <input
                  name="fullName"
                  minLength={2}
                  maxLength={80}
                  required
                  defaultValue={query.data.fullName}
                />
              </label>
              <label>
                Số điện thoại
                <input
                  name="phone"
                  type="tel"
                  defaultValue={query.data.phone ?? ""}
                />
              </label>
              <label>
                Đường dẫn ảnh đại diện
                <input
                  name="avatarUrl"
                  type="url"
                  placeholder="https://…"
                  defaultValue={query.data.avatarUrl ?? ""}
                />
              </label>
              <div className="form-actions">
                <button className="btn primary" disabled={!!busy}>
                  Lưu hồ sơ
                </button>
              </div>
            </form>
          </Panel>
          <Panel title="Đổi mật khẩu" action={<KeyRound size={18} />}>
            <form className="form-stack" onSubmit={(e) => save(e, true)}>
              <label>
                Mật khẩu hiện tại
                <input
                  name="current"
                  type="password"
                  autoComplete="current-password"
                  required
                />
              </label>
              <label>
                Mật khẩu mới
                <input
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
              </label>
              <label>
                Nhập lại mật khẩu
                <input
                  name="confirm"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
              </label>
              <div className="form-actions">
                <button className="btn primary" disabled={!!busy}>
                  Đổi mật khẩu
                </button>
              </div>
            </form>
          </Panel>
        </div>
      )}
    </>
  );
}
