"use client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  KeyRound,
  LockKeyhole,
  LockKeyholeOpen,
  Pencil,
  Plus,
  Search,
  Shield,
  Trash2,
  Users,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { dateLabel, day, number, palette } from "@/lib/finance";
import { sixMonths } from "@/lib/range";
import { RangeFields } from "./analytics";
import { CashBars, CashLegend, Trend } from "./charts";
import { Appearance } from "./plans";
import { Avatar } from "./shell";
import type { Breakdown, Category, Paged, Series, UserView } from "./types";
import {
  api,
  CategoryIcon,
  Confirm,
  Empty,
  errorToast,
  Modal,
  PageHeading,
  Pagination,
  Panel,
  QueryError,
  Select,
  Skeleton,
  Stat,
} from "./ui";

type Overview = {
  users: number;
  activeUsers: number;
  newCount: number;
  transactionCount: number;
  income: number;
  expense: number;
  balance: number;
  categories: Breakdown[];
  time: Series[];
  registrations: { key: string; count: number }[];
};
export function AdminOverview() {
  const [from, setFrom] = useState(sixMonths());
  const [to, setTo] = useState(day());
  const [step, setStep] = useState("month");
  const valid = !!from && !!to && from <= to;
  const query = useQuery({
    queryKey: ["admin-overview", from, to, step],
    queryFn: () =>
      api<Overview>(
        "admin/overview?" + new URLSearchParams({ from, to, step }),
      ),
    enabled: valid,
  });
  return (
    <>
      <PageHeading
        eyebrow="QUẢN TRỊ HỆ THỐNG"
        title="Tổng quan quản trị"
        description="Theo dõi người dùng, giao dịch và dòng tiền trên FinTrack."
      />
      <Panel title="Khoảng thời gian" className="report-toolbar">
        <RangeFields {...{ from, to, onFrom: setFrom, onTo: setTo }}>
          <label>
            Nhóm theo
            <Select value={step} onChange={(e) => setStep(e.target.value)}>
              <option value="day">Ngày</option>
              <option value="week">Tuần</option>
              <option value="month">Tháng</option>
            </Select>
          </label>
        </RangeFields>
      </Panel>
      {!valid ? (
        <Empty title="Chọn khoảng ngày hợp lệ" />
      ) : query.isPending ? (
        <Skeleton />
      ) : query.isError ? (
        <QueryError reload={() => query.refetch()} />
      ) : (
        <>
          <div className="admin-metrics">
            <article className="panel">
              <small>Tổng người dùng</small>
              <strong>{number(query.data.users)}</strong>
              <small>{number(query.data.activeUsers)} đang hoạt động</small>
            </article>
            <article className="panel">
              <small>Người dùng mới</small>
              <strong>{number(query.data.newCount)}</strong>
              <small>Trong khoảng đã chọn</small>
            </article>
            <article className="panel">
              <small>Tổng giao dịch</small>
              <strong>{number(query.data.transactionCount)}</strong>
              <small>Trong khoảng đã chọn</small>
            </article>
          </div>
          <div className="stat-grid">
            <Stat label="Tổng thu" value={query.data.income} tone="income" />
            <Stat label="Tổng chi" value={query.data.expense} tone="expense" />
            <Stat label="Chênh lệch thu chi" value={query.data.balance} />
          </div>
          <div className="bento">
            <Panel title="Dòng tiền hệ thống" action={<CashLegend />}>
              <CashBars rows={query.data.time} />
            </Panel>
            <Panel title="Người dùng mới" action={<Users size={18} />}>
              <Trend rows={query.data.registrations} count />
            </Panel>
            <Panel className="full" title="Danh mục được dùng nhiều nhất">
              {query.data.categories.length ? (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Danh mục</th>
                        <th>Loại</th>
                        <th>Số giao dịch</th>
                      </tr>
                    </thead>
                    <tbody>
                      {query.data.categories.map((row) => (
                        <tr key={row.category.id}>
                          <td>
                            <div className="budget-name">
                              <CategoryIcon {...row.category} />
                              {row.category.name}
                            </div>
                          </td>
                          <td>{row.type === "INCOME" ? "Thu" : "Chi"}</td>
                          <td>{number(row.count)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <Empty />
              )}
            </Panel>
          </div>
        </>
      )}
    </>
  );
}
type AdminUser = UserView & { _count: { transactions: number } };
type UserAction = {
  user: AdminUser;
  type: "role" | "password" | "delete" | "lock";
};
export function AdminUsers({ actor }: { actor: string }) {
  const client = useQueryClient();
  const [filters, setFilters] = useState({ q: "", role: "", active: "" });
  const [page, setPage] = useState(1);
  const [action, setAction] = useState<UserAction | null>(null);
  const [busy, setBusy] = useState(false);
  const params = new URLSearchParams(
    Object.entries({ ...filters, page: String(page) }).filter(([, v]) => v),
  );
  const query = useQuery({
    queryKey: ["admin-users", params.toString()],
    queryFn: () => api<Paged<AdminUser>>("admin/users?" + params),
  });
  function filter(key: keyof typeof filters, value: string) {
    setFilters({ ...filters, [key]: value });
    setPage(1);
  }
  async function change(form?: FormData) {
    if (!action) return;
    setBusy(true);
    const path = "admin/users/" + action.user.id;
    try {
      if (action.type === "password")
        await api(path + "/password", "PATCH", {
          password: form?.get("password"),
        });
      if (action.type === "role")
        await api(path, "PATCH", { role: form?.get("role") });
      if (action.type === "lock")
        await api(path, "PATCH", { isActive: !action.user.isActive });
      if (action.type === "delete") {
        await api(path, "DELETE");
        if (query.data?.items.length === 1 && page > 1) setPage(page - 1);
      }
      toast.success("Đã cập nhật tài khoản.");
      setAction(null);
      await client.invalidateQueries();
    } catch (error) {
      errorToast(error);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <PageHeading
        title="Quản lý người dùng"
        description="Tìm tài khoản và quản lý quyền truy cập."
      />
      <Panel title="Danh sách người dùng">
        <div className="filters">
          <label className="search-field">
            Tìm người dùng
            <span className="search-wrap">
              <Search size={16} />
              <input
                placeholder="Họ tên hoặc email"
                value={filters.q}
                onChange={(e) => filter("q", e.target.value)}
              />
            </span>
          </label>
          <label>
            Vai trò
            <Select
              value={filters.role}
              onChange={(e) => filter("role", e.target.value)}
            >
              <option value="">Tất cả</option>
              <option value="USER">Người dùng</option>
              <option value="ADMIN">Quản trị</option>
            </Select>
          </label>
          <label>
            Trạng thái
            <Select
              value={filters.active}
              onChange={(e) => filter("active", e.target.value)}
            >
              <option value="">Tất cả</option>
              <option value="true">Đang hoạt động</option>
              <option value="false">Đã khóa</option>
            </Select>
          </label>
        </div>
        {query.isPending ? (
          <Skeleton />
        ) : query.isError ? (
          <QueryError reload={() => query.refetch()} />
        ) : query.data.items.length ? (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Tài khoản</th>
                    <th>Vai trò</th>
                    <th>Trạng thái</th>
                    <th>Ngày tạo</th>
                    <th>Giao dịch</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {query.data.items.map((user) => {
                    const self = user.id === actor;
                    return (
                      <tr key={user.id}>
                        <td>
                          <div className="table-person">
                            <Avatar user={user} />
                            <div>
                              <strong>{user.fullName}</strong>
                              <small>{user.email}</small>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className="badge">
                            {user.role === "ADMIN" ? "Quản trị" : "Người dùng"}
                          </span>
                        </td>
                        <td>
                          <span
                            className={
                              "badge " + (user.isActive ? "good" : "danger")
                            }
                          >
                            {user.isActive ? "Hoạt động" : "Đã khóa"}
                          </span>
                        </td>
                        <td>{dateLabel(user.createdAt)}</td>
                        <td>{number(user._count.transactions)}</td>
                        <td>
                          <div className="record-actions">
                            <button
                              className="icon-btn"
                              disabled={self}
                              title={
                                user.isActive ? "Khóa tài khoản" : "Mở khóa"
                              }
                              aria-label={
                                user.isActive ? "Khóa tài khoản" : "Mở khóa"
                              }
                              onClick={() => setAction({ user, type: "lock" })}
                            >
                              {user.isActive ? (
                                <LockKeyhole size={15} />
                              ) : (
                                <LockKeyholeOpen size={15} />
                              )}
                            </button>
                            <button
                              className="icon-btn"
                              disabled={self}
                              aria-label="Đổi vai trò"
                              title="Đổi vai trò"
                              onClick={() => setAction({ user, type: "role" })}
                            >
                              <Shield size={15} />
                            </button>
                            <button
                              className="icon-btn"
                              aria-label="Đặt lại mật khẩu"
                              title="Đặt lại mật khẩu"
                              onClick={() =>
                                setAction({ user, type: "password" })
                              }
                            >
                              <KeyRound size={15} />
                            </button>
                            <button
                              className="icon-btn"
                              disabled={self}
                              aria-label="Xóa người dùng"
                              title="Xóa người dùng"
                              onClick={() =>
                                setAction({ user, type: "delete" })
                              }
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination {...query.data} onPage={setPage} />
          </>
        ) : (
          <Empty title="Không tìm thấy người dùng" />
        )}
      </Panel>
      <Modal
        open={action?.type === "role" || action?.type === "password"}
        onOpenChange={(value) => {
          if (!value && !busy) setAction(null);
        }}
        title={action?.type === "role" ? "Đổi vai trò" : "Đặt lại mật khẩu"}
        description={action?.user.email ?? ""}
      >
        {action && (
          <form
            className="form-stack"
            onSubmit={(e) => {
              e.preventDefault();
              void change(new FormData(e.currentTarget));
            }}
          >
            {action.type === "role" ? (
              <label>
                Vai trò
                <Select name="role" defaultValue={action.user.role}>
                  <option value="USER">Người dùng</option>
                  <option value="ADMIN">Quản trị</option>
                </Select>
              </label>
            ) : (
              <label>
                Mật khẩu mới
                <input
                  type="password"
                  name="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
              </label>
            )}
            <div className="form-actions">
              <button className="btn primary" disabled={busy}>
                Lưu thay đổi
              </button>
            </div>
          </form>
        )}
      </Modal>
      <Confirm
        open={action?.type === "delete" || action?.type === "lock"}
        title={
          action?.type === "delete"
            ? "Xóa người dùng?"
            : action?.user.isActive
              ? "Khóa tài khoản?"
              : "Mở khóa tài khoản?"
        }
        detail={
          action?.type === "delete"
            ? "Tài khoản và dữ liệu tài chính của người dùng sẽ bị xóa."
            : (action?.user.email ?? "")
        }
        busy={busy}
        onClose={() => setAction(null)}
        onConfirm={() => void change()}
      />
    </>
  );
}
type AdminCategory = Category & { _count: { transactions: number } };
export function AdminCategories() {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["admin-categories"],
    queryFn: () => api<AdminCategory[]>("admin/categories"),
  });
  const [editing, setEditing] = useState<AdminCategory | "new" | null>(null);
  const [deleting, setDeleting] = useState<AdminCategory | null>(null);
  const [icon, setIcon] = useState("Wallet");
  const [color, setColor] = useState(palette[0]);
  const [busy, setBusy] = useState(false);
  const item = editing === "new" ? null : editing;
  function open(category?: AdminCategory) {
    setIcon(category?.icon ?? "Wallet");
    setColor(category?.color ?? palette[0]);
    setEditing(category ?? "new");
  }
  async function execute(action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
      await client.invalidateQueries();
    } catch (error) {
      errorToast(error);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <PageHeading
        title="Quản lý danh mục"
        description="Chỉnh sửa danh mục thu chi dùng chung trong hệ thống."
        action={
          <button className="btn primary" onClick={() => open()}>
            <Plus size={17} /> Thêm danh mục
          </button>
        }
      />
      <Panel title="Danh mục hệ thống">
        {query.isPending ? (
          <Skeleton />
        ) : query.isError ? (
          <QueryError reload={() => query.refetch()} />
        ) : query.data.length ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Tên danh mục</th>
                  <th>Loại</th>
                  <th>Trạng thái</th>
                  <th>Số giao dịch</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {query.data.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <div className="budget-name">
                        <CategoryIcon {...row} />
                        <strong>{row.name}</strong>
                      </div>
                    </td>
                    <td>{row.type === "INCOME" ? "Thu" : "Chi"}</td>
                    <td>
                      <span
                        className={
                          "badge " + (row.isActive ? "good" : "danger")
                        }
                      >
                        {row.isActive ? "Hoạt động" : "Vô hiệu hóa"}
                      </span>
                    </td>
                    <td>{number(row._count.transactions)}</td>
                    <td>
                      <div className="record-actions">
                        <button
                          className="icon-btn"
                          title="Sửa danh mục"
                          aria-label="Sửa danh mục"
                          onClick={() => open(row)}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          className="icon-btn"
                          aria-label={
                            row.isActive
                              ? "Vô hiệu hóa danh mục"
                              : "Kích hoạt danh mục"
                          }
                          title={row.isActive ? "Vô hiệu hóa" : "Kích hoạt"}
                          disabled={busy}
                          onClick={() =>
                            execute(async () => {
                              await api("admin/categories/" + row.id, "PATCH", {
                                isActive: !row.isActive,
                              });
                              toast.success("Đã cập nhật trạng thái.");
                            })
                          }
                        >
                          {row.isActive ? (
                            <LockKeyhole size={15} />
                          ) : (
                            <LockKeyholeOpen size={15} />
                          )}
                        </button>
                        <button
                          className="icon-btn"
                          title="Xóa danh mục"
                          aria-label="Xóa danh mục"
                          onClick={() => setDeleting(row)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty title="Chưa có danh mục" />
        )}
      </Panel>
      <Modal
        open={!!editing}
        onOpenChange={(value) => {
          if (!value && !busy) setEditing(null);
        }}
        title={item ? "Sửa danh mục" : "Thêm danh mục"}
        description="Chọn tên, loại, biểu tượng và màu nhận diện."
      >
        {editing && (
          <form
            className="form-stack"
            onSubmit={(event) => {
              event.preventDefault();
              const values = new FormData(event.currentTarget);
              void execute(async () => {
                await api(
                  "admin/categories" + (item ? "/" + item.id : ""),
                  item ? "PATCH" : "POST",
                  {
                    name: values.get("name"),
                    type: values.get("type") ?? item?.type,
                    isActive: item?.isActive ?? true,
                    icon,
                    color,
                  },
                );
                setEditing(null);
                toast.success("Đã lưu danh mục.");
              });
            }}
          >
            <div className="form-grid">
              <label>
                Tên danh mục
                <input
                  name="name"
                  required
                  minLength={2}
                  maxLength={80}
                  defaultValue={item?.name}
                />
              </label>
              <label>
                Loại
                <Select
                  name="type"
                  disabled={!!item?._count.transactions}
                  defaultValue={item?.type ?? "EXPENSE"}
                >
                  <option value="EXPENSE">Khoản chi</option>
                  <option value="INCOME">Khoản thu</option>
                </Select>
              </label>
            </div>
            <Appearance
              {...{ icon, color, onIcon: setIcon, onColor: setColor }}
            />
            <div className="form-actions">
              <button className="btn primary" disabled={busy}>
                Lưu danh mục
              </button>
            </div>
          </form>
        )}
      </Modal>
      <Confirm
        open={!!deleting}
        title="Gỡ danh mục?"
        detail={
          deleting?._count.transactions
            ? "Danh mục đang có giao dịch và sẽ được vô hiệu hóa."
            : "Danh mục sẽ được xóa khỏi hệ thống."
        }
        busy={busy}
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting)
            void execute(async () => {
              const result = await api<{ disabled: boolean }>(
                "admin/categories/" + deleting.id,
                "DELETE",
              );
              toast.success(
                result.disabled
                  ? "Đã vô hiệu hóa danh mục."
                  : "Đã xóa danh mục.",
              );
              setDeleting(null);
            });
        }}
      />
    </>
  );
}
