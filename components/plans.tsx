"use client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  History,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import confetti from "canvas-confetti";
import { dateLabel, dateStart, day, month, palette, vnd } from "@/lib/finance";
import {
  alertToasts,
  api,
  CategoryIcon,
  Confirm,
  Empty,
  errorToast,
  iconMap,
  Modal,
  PageHeading,
  Panel,
  QueryError,
  Select,
  Skeleton,
} from "./ui";
import { useCategories } from "./transactions";
import type { Budget, Goal, Notice } from "./types";

export function Progress({
  percent,
  status,
}: {
  percent: number;
  status: string;
}) {
  const reduced = useReducedMotion();
  return (
    <div
      className={"progress " + status}
      role="progressbar"
      aria-label="Tiến độ ngân sách"
      aria-valuenow={Math.min(100, Math.round(percent))}
    >
      <motion.span
        initial={reduced ? false : { width: 0 }}
        animate={{ width: Math.min(100, Math.max(0, percent)) + "%" }}
        transition={{ duration: 0.6 }}
      />
    </div>
  );
}
export function BudgetMini({ item }: { item: Budget }) {
  return (
    <div className="mini-budget">
      <div className="spread">
        <strong>{item.category?.name ?? "Ngân sách tổng"}</strong>
        <span className={"badge " + item.status}>
          {Math.round(item.percent)}%
        </span>
      </div>
      <Progress {...item} />
      <small className="muted">
        {vnd(item.spent)} / {vnd(item.limitAmount)}
      </small>
    </div>
  );
}
export function Budgets() {
  const client = useQueryClient();
  const [key, setKey] = useState(month());
  const [editing, setEditing] = useState<Budget | "new" | null>(null);
  const [deleting, setDeleting] = useState<Budget | null>(null);
  const [busy, setBusy] = useState(false);
  const query = useQuery({
    queryKey: ["budgets", key],
    queryFn: () => api<Budget[]>("budgets?month=" + key),
  });
  const categories = useCategories();
  async function copy() {
    setBusy(true);
    try {
      const result = await api<{ count: number; alerts: Notice[] }>(
        "budgets/copy",
        "POST",
        { month: key },
      );
      if (result.count)
        toast.success("Đã sao chép " + result.count + " ngân sách.");
      else toast.info("Không có ngân sách mới để sao chép.");
      alertToasts(result.alerts);
      await client.invalidateQueries();
    } catch (error) {
      errorToast(error);
    } finally {
      setBusy(false);
    }
  }
  const item = editing === "new" ? null : editing;
  const choices =
    categories.data?.filter(
      (c) =>
        c.type === "EXPENSE" &&
        (!query.data?.some((b) => b.categoryId === c.id) ||
          c.id === item?.categoryId),
    ) ?? [];
  if (item?.category && !choices.some((c) => c.id === item.categoryId))
    choices.push(item.category);
  return (
    <>
      <PageHeading
        title="Ngân sách"
        description="Đặt hạn mức chi tiêu và theo dõi ngân sách theo tháng."
        action={
          <button className="btn primary" onClick={() => setEditing("new")}>
            <Plus size={17} /> Thêm ngân sách
          </button>
        }
      />
      <Panel title="Tháng theo dõi" className="report-toolbar">
        <div className="range-fields">
          <label>
            Chọn tháng
            <input
              type="month"
              value={key}
              onChange={(e) => {
                if (e.target.value) setKey(e.target.value);
              }}
            />
          </label>
          <button className="btn secondary" disabled={busy} onClick={copy}>
            <Copy size={16} /> Sao chép từ tháng trước
          </button>
        </div>
      </Panel>
      {query.isPending ? (
        <Skeleton />
      ) : query.isError ? (
        <QueryError reload={() => query.refetch()} />
      ) : query.data.length ? (
        <div className="card-grid">
          {query.data.map((item) => (
            <article className="panel" key={item.id}>
              <header className="panel-head">
                <div className="budget-name">
                  <CategoryIcon
                    {...(item.category ?? { icon: "Wallet", color: "#0d9488" })}
                  />
                  <h2>{item.category?.name ?? "Ngân sách tổng"}</h2>
                </div>
                <span className={"badge " + item.status}>
                  {Math.round(item.percent)}%
                </span>
              </header>
              <div className="spread budget-values">
                <span className="muted">Đã chi</span>
                <strong>{vnd(item.spent)}</strong>
              </div>
              <Progress {...item} />
              <div className="spread muted budget-values">
                <span>Hạn mức</span>
                <span>{vnd(item.limitAmount)}</span>
              </div>
              <div className="spread budget-values">
                <span>{item.remaining < 0 ? "Vượt hạn mức" : "Còn lại"}</span>
                <b className={item.remaining < 0 ? "negative" : "positive"}>
                  {vnd(Math.abs(item.remaining))}
                </b>
              </div>
              <div className="spread muted budget-values">
                <span>Dự báo cuối tháng</span>
                <span>{vnd(item.forecast)}</span>
              </div>
              <div className="card-foot">
                <button
                  className="btn secondary"
                  onClick={() => setEditing(item)}
                >
                  <Pencil size={14} /> Sửa
                </button>
                <button
                  className="btn secondary"
                  onClick={() => setDeleting(item)}
                >
                  <Trash2 size={14} /> Xóa
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <Panel title="Hạn mức chi tiêu">
          <Empty
            title="Tháng này chưa có ngân sách"
            description="Tạo ngân sách hoặc sao chép các hạn mức từ tháng trước."
          />
        </Panel>
      )}
      <Modal
        open={!!editing}
        onOpenChange={(value) => {
          if (!value) setEditing(null);
        }}
        title={item ? "Sửa ngân sách" : "Thêm ngân sách"}
        description="Đặt số tiền tối đa muốn chi trong tháng."
      >
        {editing && (
          <form
            className="form-stack"
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              const data = new FormData(e.currentTarget);
              try {
                const result = await api<{ alerts: Notice[] }>(
                  "budgets" + (item ? "/" + item.id : ""),
                  item ? "PATCH" : "POST",
                  {
                    month: key,
                    categoryId:
                      data.get("categoryId") === "total"
                        ? null
                        : data.get("categoryId"),
                    limitAmount: Number(data.get("limitAmount")),
                  },
                );
                toast.success("Đã lưu ngân sách.");
                alertToasts(result.alerts);
                setEditing(null);
                await client.invalidateQueries();
              } catch (error) {
                errorToast(error);
              } finally {
                setBusy(false);
              }
            }}
          >
            <label>
              Danh mục
              <Select
                name="categoryId"
                required
                defaultValue={item ? (item.categoryId ?? "total") : ""}
              >
                <option value="" disabled>
                  Chọn loại ngân sách
                </option>
                {(!query.data?.some((x) => !x.categoryId) ||
                  (item && !item.categoryId)) && (
                  <option value="total">Ngân sách tổng</option>
                )}
                {choices.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </label>
            <label>
              Hạn mức (₫)
              <input
                name="limitAmount"
                type="number"
                min="1"
                step="1"
                required
                defaultValue={item?.limitAmount}
              />
            </label>
            <div className="form-actions">
              <button className="btn primary" disabled={busy}>
                Lưu ngân sách
              </button>
            </div>
          </form>
        )}
      </Modal>
      <Confirm
        title="Xóa ngân sách?"
        detail="Hạn mức này sẽ được gỡ khỏi tháng đã chọn."
        open={!!deleting}
        onClose={() => setDeleting(null)}
        busy={busy}
        onConfirm={async () => {
          if (!deleting) return;
          setBusy(true);
          try {
            await api("budgets/" + deleting.id, "DELETE");
            setDeleting(null);
            toast.success("Đã xóa ngân sách.");
            await client.invalidateQueries();
          } catch (error) {
            errorToast(error);
          } finally {
            setBusy(false);
          }
        }}
      />
    </>
  );
}
export function Appearance({
  icon,
  color,
  onIcon,
  onColor,
}: {
  icon: string;
  color: string;
  onIcon: (icon: string) => void;
  onColor: (color: string) => void;
}) {
  return (
    <>
      <div>
        <p className="muted">Biểu tượng</p>
        <div className="icon-picker">
          {Object.keys(iconMap).map((key) => (
            <button
              key={key}
              type="button"
              aria-label={iconLabels[key] ?? key}
              aria-pressed={key === icon}
              onClick={() => onIcon(key)}
            >
              <CategoryIcon icon={key} color={color} size={15} />
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="muted">Màu sắc</p>
        <div className="swatches">
          {palette.map((key, i) => (
            <button
              key={key}
              type="button"
              style={{ background: key }}
              aria-label={
                "Màu " +
                [
                  "xanh ngọc",
                  "cam san hô",
                  "tím",
                  "vàng",
                  "xanh lam",
                  "hồng",
                  "xanh lá",
                  "xám lam",
                  "chàm",
                ][i]
              }
              aria-pressed={key === color}
              onClick={() => onColor(key)}
            />
          ))}
        </div>
      </div>
    </>
  );
}
const iconLabels: Record<string, string> = {
  Wallet: "Ví tiền",
  Gift: "Quà tặng",
  TrendingUp: "Tăng trưởng",
  Briefcase: "Cặp sách",
  CirclePlus: "Dấu cộng",
  Utensils: "Ăn uống",
  ShoppingBag: "Túi mua sắm",
  GraduationCap: "Tốt nghiệp",
  Car: "Ô tô",
  Gamepad2: "Trò chơi",
  House: "Ngôi nhà",
  HeartPulse: "Sức khỏe",
  Receipt: "Hóa đơn",
  Ellipsis: "Khác",
  Laptop: "Máy tính",
  Plane: "Máy bay",
  Shield: "Lá chắn",
  Bell: "Chuông",
};
export function GoalRing({ goal }: { goal: Goal }) {
  const ratio = Math.min(1, goal.currentAmount / goal.targetAmount);
  const reduced = useReducedMotion();
  return (
    <div className="goal-ring">
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle
          cx="50"
          cy="50"
          r="43"
          fill="none"
          stroke="var(--line)"
          strokeWidth="8"
        />
        <motion.circle
          cx="50"
          cy="50"
          r="43"
          fill="none"
          stroke={goal.color}
          strokeWidth="8"
          strokeLinecap="round"
          initial={reduced ? false : { pathLength: 0 }}
          animate={{ pathLength: ratio }}
          transition={{ duration: 0.7 }}
        />
      </svg>
      <div>
        <b>{Math.round(ratio * 100)}%</b>
        <small>Đã tiết kiệm</small>
      </div>
    </div>
  );
}
type GoalAction = {
  type: "edit" | "deposit" | "withdraw" | "history" | "delete";
  goal?: Goal;
};
export function Goals() {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["goals"],
    queryFn: () => api<Goal[]>("goals"),
  });
  const [action, setAction] = useState<GoalAction | null>(null);
  const [busy, setBusy] = useState(false);
  const [icon, setIcon] = useState("Goal");
  const [color, setColor] = useState(palette[0]);
  const history = useQuery({
    queryKey: ["goal-history", action?.goal?.id],
    queryFn: () => api<Goal>("goals/" + action?.goal?.id),
    enabled: action?.type === "history" && !!action.goal,
  });
  function open(type: GoalAction["type"], goal?: Goal) {
    setIcon(goal?.icon ?? "Wallet");
    setColor(goal?.color ?? palette[0]);
    setAction({ type, goal });
  }
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!action) return;
    const form = new FormData(event.currentTarget);
    const { type, goal } = action;
    setBusy(true);
    try {
      const result =
        type === "edit"
          ? await api<{ completed: boolean }>(
              "goals" + (goal ? "/" + goal.id : ""),
              goal ? "PATCH" : "POST",
              {
                name: form.get("name"),
                targetAmount: Number(form.get("targetAmount")),
                deadline: form.get("deadline") || null,
                icon,
                color,
              },
            )
          : await api<{ completed: boolean }>(
              "goals/" + goal?.id + "/contributions",
              "POST",
              {
                direction: type,
                amount: Number(form.get("amount")),
                note: form.get("note"),
              },
            );
      if (result.completed) {
        void confetti({
          particleCount: 110,
          spread: 75,
          origin: { y: 0.7 },
          disableForReducedMotion: true,
          colors: ["#0d9488", "#34d399", "#fbbf24", "#60a5fa"],
        });
        toast.success("Chúc mừng! Bạn đã hoàn thành mục tiêu.");
      } else
        toast.success(
          type === "edit"
            ? "Đã lưu mục tiêu."
            : type === "deposit"
              ? "Đã nạp tiền."
              : "Đã rút tiền.",
        );
      setAction(null);
      await client.invalidateQueries();
    } catch (error) {
      errorToast(error);
    } finally {
      setBusy(false);
    }
  }
  const goal = action?.goal;
  return (
    <>
      <PageHeading
        title="Mục tiêu tiết kiệm"
        description="Theo dõi từng khoản đóng góp cho những dự định của bạn."
        action={
          <button className="btn primary" onClick={() => open("edit")}>
            <Plus size={17} /> Tạo mục tiêu
          </button>
        }
      />
      {query.isPending ? (
        <Skeleton />
      ) : query.isError ? (
        <QueryError reload={() => query.refetch()} />
      ) : query.data.length ? (
        <div className="card-grid">
          {query.data.map((item) => {
            const daysLeft = item.deadline
              ? Math.round(
                  (dateStart(day(item.deadline)).getTime() -
                    dateStart(day()).getTime()) /
                    86400000,
                )
              : null;
            const needed = item.targetAmount - item.currentAmount;
            return (
              <article key={item.id} className="panel">
                <header className="panel-head">
                  <div className="budget-name">
                    <CategoryIcon {...item} />
                    <h2>{item.name}</h2>
                  </div>
                  <span
                    className={
                      "badge " + (item.status === "COMPLETED" ? "good" : "")
                    }
                  >
                    {item.status === "COMPLETED"
                      ? "Hoàn thành"
                      : "Đang theo dõi"}
                  </span>
                </header>
                <GoalRing goal={item} />
                <div className="spread goal-values">
                  <strong>{vnd(item.currentAmount)}</strong>
                  <span className="muted">/ {vnd(item.targetAmount)}</span>
                </div>
                <div className="spread muted goal-values">
                  <span>
                    {daysLeft === null
                      ? "Chưa đặt hạn"
                      : daysLeft < 0
                        ? "Đã qua hạn"
                        : "Còn " + daysLeft + " ngày"}
                  </span>
                  {daysLeft !== null && daysLeft >= 0 && needed > 0 && (
                    <span>
                      {vnd(
                        Math.ceil(
                          needed / Math.max(1, Math.ceil(daysLeft / 30)),
                        ),
                      )}{" "}
                      / tháng
                    </span>
                  )}
                </div>
                <div className="card-foot">
                  <button
                    className="btn primary"
                    onClick={() => open("deposit", item)}
                  >
                    <ArrowDown size={14} /> Nạp
                  </button>
                  <button
                    className="btn secondary"
                    onClick={() => open("withdraw", item)}
                  >
                    <ArrowUp size={14} /> Rút
                  </button>
                  <button
                    className="btn secondary"
                    title="Lịch sử đóng góp"
                    aria-label={"Lịch sử " + item.name}
                    onClick={() => open("history", item)}
                  >
                    <History size={14} />
                  </button>
                  <button
                    className="btn secondary"
                    aria-label={"Sửa " + item.name}
                    onClick={() => open("edit", item)}
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    className="btn secondary"
                    aria-label={"Xóa " + item.name}
                    onClick={() => open("delete", item)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <Panel title="Kế hoạch tiết kiệm">
          <Empty
            title="Chưa có mục tiêu"
            description="Tạo một mục tiêu để theo dõi tiến độ tiết kiệm."
          />
        </Panel>
      )}
      <Modal
        open={!!action && action.type !== "delete"}
        onOpenChange={(value) => {
          if (!value && !busy) setAction(null);
        }}
        title={
          action?.type === "history"
            ? "Lịch sử đóng góp"
            : action?.type === "withdraw"
              ? "Rút tiền"
              : action?.type === "deposit"
                ? "Nạp tiền"
                : goal
                  ? "Sửa mục tiêu"
                  : "Tạo mục tiêu"
        }
        description={goal?.name ?? "Đặt số tiền và thời hạn bạn muốn đạt tới."}
      >
        {action?.type === "history" ? (
          history.isPending ? (
            <Skeleton />
          ) : history.isError ? (
            <QueryError reload={() => history.refetch()} />
          ) : history.data?.contributions?.length ? (
            history.data.contributions.map((row) => (
              <div className="record" key={row.id}>
                <div className="record-text">
                  <strong>
                    {row.note || (row.amount > 0 ? "Nạp tiền" : "Rút tiền")}
                  </strong>
                  <small>{dateLabel(row.date)}</small>
                </div>
                <b className={row.amount > 0 ? "positive" : "negative"}>
                  {vnd(row.amount)}
                </b>
              </div>
            ))
          ) : (
            <Empty title="Chưa có khoản đóng góp" />
          )
        ) : (
          action && (
            <form
              className="form-stack"
              key={action.type + (goal?.id ?? "")}
              onSubmit={save}
            >
              {action.type === "edit" ? (
                <>
                  <label>
                    Tên mục tiêu
                    <input
                      name="name"
                      required
                      minLength={2}
                      maxLength={80}
                      defaultValue={goal?.name}
                    />
                  </label>
                  <div className="form-grid">
                    <label>
                      Số tiền mục tiêu (₫)
                      <input
                        name="targetAmount"
                        type="number"
                        required
                        min="1"
                        defaultValue={goal?.targetAmount}
                      />
                    </label>
                    <label>
                      Ngày hoàn thành
                      <input
                        type="date"
                        name="deadline"
                        defaultValue={goal?.deadline ? day(goal.deadline) : ""}
                      />
                    </label>
                  </div>
                  <Appearance
                    {...{ icon, color, onIcon: setIcon, onColor: setColor }}
                  />
                </>
              ) : (
                <>
                  <label>
                    Số tiền (₫)
                    <input
                      name="amount"
                      type="number"
                      min="1"
                      max={
                        action.type === "withdraw"
                          ? goal?.currentAmount
                          : undefined
                      }
                      required
                    />
                  </label>
                  <label>
                    Ghi chú
                    <textarea name="note" maxLength={400} />
                  </label>
                </>
              )}
              <div className="form-actions">
                <button className="btn primary" disabled={busy}>
                  {busy ? "Đang lưu…" : "Xác nhận"}
                </button>
              </div>
            </form>
          )
        )}
      </Modal>
      <Confirm
        title="Xóa mục tiêu?"
        detail="Mục tiêu và lịch sử đóng góp sẽ được xóa."
        open={action?.type === "delete"}
        onClose={() => setAction(null)}
        busy={busy}
        onConfirm={async () => {
          if (!goal) return;
          setBusy(true);
          try {
            await api("goals/" + goal.id, "DELETE");
            setAction(null);
            toast.success("Đã xóa mục tiêu.");
            await client.invalidateQueries();
          } catch (error) {
            errorToast(error);
          } finally {
            setBusy(false);
          }
        }}
      />
    </>
  );
}
