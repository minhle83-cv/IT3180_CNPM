"use client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { useState } from "react";
import { format } from "date-fns";
import { vi } from "date-fns/locale";
import { z } from "zod";
import { toast } from "sonner";
import { dateLabel, day, vnd } from "@/lib/finance";
import { transactionInput } from "@/lib/validation";
import {
  alertToasts,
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
} from "./ui";
import type { Category, Notice, Paged, Tx } from "./types";

export function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: () => api<Category[]>("categories"),
  });
}
export function TransactionEditor({
  item,
  close,
}: {
  item?: Tx;
  close: () => void;
}) {
  const client = useQueryClient();
  const categories = useCategories();
  const form = useForm<z.infer<typeof transactionInput>>({
    resolver: zodResolver(transactionInput),
    defaultValues: {
      type: item?.type ?? "EXPENSE",
      categoryId: item?.categoryId ?? "",
      amount: item?.amount,
      note: item?.note ?? "",
      date: day(item?.date),
    },
  });
  const selectedType = form.watch("type");
  const choices = [...(categories.data ?? [])];
  if (item && !choices.some((c) => c.id === item.categoryId))
    choices.push(item.category);
  const categoryId = form.watch("categoryId");
  const picked = choices.find((category) => category.id === categoryId);
  const errors = form.formState.errors;
  return (
    <form
      className="form-stack"
      onSubmit={form.handleSubmit(async (values) => {
        try {
          const result = await api<{ alerts: Notice[] }>(
            "transactions" + (item ? "/" + item.id : ""),
            item ? "PATCH" : "POST",
            values,
          );
          toast.success(item ? "Đã cập nhật giao dịch." : "Đã thêm giao dịch.");
          alertToasts(result.alerts);
          close();
          await client.invalidateQueries();
        } catch (error) {
          errorToast(error);
        }
      })}
    >
      <div className="segmented" aria-label="Loại giao dịch">
        {(["EXPENSE", "INCOME"] as const).map((kind) => (
          <button
            key={kind}
            type="button"
            className={selectedType === kind ? "selected" : ""}
            aria-pressed={selectedType === kind}
            onClick={() => {
              if (selectedType !== kind) {
                form.setValue("type", kind);
                form.setValue("categoryId", "");
              }
            }}
          >
            {kind === "EXPENSE" ? (
              <ArrowUpRight size={16} />
            ) : (
              <ArrowDownLeft size={16} />
            )}{" "}
            {kind === "EXPENSE" ? "Khoản chi" : "Khoản thu"}
          </button>
        ))}
      </div>
      <label>
        Số tiền (₫)
        <input
          type="number"
          min="1"
          step="1"
          inputMode="numeric"
          placeholder="VD 250000"
          {...form.register("amount", { valueAsNumber: true })}
        />
        <small className="field-error">{errors.amount?.message}</small>
      </label>
      <div className="form-grid">
        <label>
          Danh mục
          <Select {...form.register("categoryId")}>
            <option value="">
              {categories.isPending ? "Đang tải…" : "Chọn danh mục"}
            </option>
            {choices
              .filter((c) => c.type === selectedType)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
          </Select>
          <small className="field-error">{errors.categoryId?.message}</small>
        </label>
        <label>
          Ngày giao dịch
          <input type="date" {...form.register("date")} />
          <small className="field-error">{errors.date?.message}</small>
        </label>
      </div>
      {picked && (
        <div className="budget-name">
          <CategoryIcon {...picked} size={15} />
          <span className="muted">{picked.name}</span>
        </div>
      )}
      <label>
        Ghi chú
        <textarea
          placeholder="VD Cơm trưa cùng bạn"
          {...form.register("note")}
        />
        <small className="field-error">{errors.note?.message}</small>
      </label>
      <div className="form-actions">
        <button type="button" className="btn secondary" onClick={close}>
          Hủy
        </button>
        <button className="btn primary" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? "Đang lưu…" : "Lưu giao dịch"}
        </button>
      </div>
    </form>
  );
}
export function TransactionModal({
  open,
  close,
  item,
}: {
  open: boolean;
  close: () => void;
  item?: Tx;
}) {
  return (
    <Modal
      open={open}
      onOpenChange={(value) => {
        if (!value) close();
      }}
      title={item ? "Sửa giao dịch" : "Thêm giao dịch"}
      description="Ghi nhận một khoản thu hoặc chi bằng VND."
    >
      {open && <TransactionEditor item={item} close={close} />}
    </Modal>
  );
}
export function TxRow({
  item,
  onOpen,
  onEdit,
  onDelete,
  showDate,
}: {
  item: Tx;
  onOpen?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  showDate?: boolean;
}) {
  return (
    <div className="record">
      <CategoryIcon {...item.category} />
      {onOpen ? (
        <button className="record-text record-open" onClick={onOpen}>
          <strong>{item.note || item.category.name}</strong>
          <small>{item.category.name}</small>
        </button>
      ) : (
        <div className="record-text">
          <strong>{item.note || item.category.name}</strong>
          <small>
            {item.category.name}
            {showDate && " · " + dateLabel(item.date)}
          </small>
        </div>
      )}
      <span
        className={
          "record-amount " + (item.type === "INCOME" ? "positive" : "negative")
        }
      >
        {item.type === "INCOME" ? "+" : "−"}
        {vnd(item.amount)}
      </span>
      {onEdit && (
        <div className="record-actions">
          <button
            className="icon-btn"
            aria-label="Sửa giao dịch"
            onClick={onEdit}
          >
            <Pencil size={15} />
          </button>
          <button
            className="icon-btn"
            aria-label="Xóa giao dịch"
            onClick={onDelete}
          >
            <Trash2 size={15} />
          </button>
        </div>
      )}
    </div>
  );
}
export function Transactions({ initialSearch }: { initialSearch: string }) {
  const client = useQueryClient();
  const categories = useCategories();
  const [filters, setFilters] = useState({
    q: initialSearch,
    type: "",
    categoryId: "",
    from: "",
    to: "",
  });
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Tx | "new" | null>(null);
  const [detail, setDetail] = useState<Tx | null>(null);
  const [deleting, setDeleting] = useState<Tx | null>(null);
  const [busy, setBusy] = useState(false);
  const invalidDateRange =
    !!filters.from && !!filters.to && filters.from > filters.to;
  const params = new URLSearchParams(
    Object.entries({ ...filters, page: String(page) }).filter(
      ([, value]) => value,
    ),
  );
  const validRange =
    !filters.from || !filters.to || filters.from <= filters.to;
  const query = useQuery({
    queryKey: ["transactions", params.toString()],
    queryFn: () => api<Paged<Tx>>("transactions?" + params),
    enabled: validRange,
  });
  function filter(key: keyof typeof filters, value: string) {
    setPage(1);
    setFilters((current) => ({
      ...current,
      [key]: value,
      ...(key === "type" ? { categoryId: "" } : {}),
    }));
  }
  async function remove() {
    if (!deleting) return;
    setBusy(true);
    try {
      await api("transactions/" + deleting.id, "DELETE");
      setDeleting(null);
      if (query.data?.items.length === 1 && page > 1) setPage(page - 1);
      toast.success("Đã xóa giao dịch.");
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
        title="Giao dịch"
        description="Theo dõi từng khoản thu và chi của bạn."
        action={
          <button className="btn primary" onClick={() => setEditing("new")}>
            <Plus size={17} /> Thêm giao dịch
          </button>
        }
      />
      <Panel title="Lịch sử giao dịch">
        <div className="filters">
          <label className="search-field">
            Tìm kiếm
            <span className="search-wrap">
              <Search size={16} />
              <input
                placeholder="Tìm theo ghi chú"
                value={filters.q}
                onChange={(e) => filter("q", e.target.value)}
              />
            </span>
          </label>
          <label>
            Loại
            <Select
              value={filters.type}
              onChange={(e) => filter("type", e.target.value)}
            >
              <option value="">Tất cả</option>
              <option value="EXPENSE">Khoản chi</option>
              <option value="INCOME">Khoản thu</option>
            </Select>
          </label>
          <label>
            Danh mục
            <Select
              value={filters.categoryId}
              onChange={(e) => filter("categoryId", e.target.value)}
            >
              <option value="">Tất cả</option>
              {categories.data
                ?.filter((c) => !filters.type || c.type === filters.type)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} · {c.type === "INCOME" ? "Thu" : "Chi"}
                  </option>
                ))}
            </Select>
          </label>
          <label>
            Từ ngày
            <input
              type="date"
              value={filters.from}
              onChange={(e) => filter("from", e.target.value)}
            />
          </label>
          <label>
            Đến ngày
            <input
              type="date"
              value={filters.to}
              onChange={(e) => filter("to", e.target.value)}
              aria-invalid={invalidDateRange}
              aria-describedby={
                invalidDateRange ? "transaction-date-error" : undefined
              }
            />
            {invalidDateRange && (
              <small
                className="field-error"
                id="transaction-date-error"
                role="alert"
              >
                Từ ngày phải trước hoặc bằng Đến ngày.
              </small>
            )}
          </label>
        </div>
        {!validRange ? (
          <Empty
            title="Chọn khoảng ngày hợp lệ"
            description="Ngày bắt đầu không được sau ngày kết thúc."
          />
        ) : query.isPending ? (
          <Skeleton />
        ) : query.isError ? (
          <QueryError reload={() => query.refetch()} />
        ) : query.data.items.length ? (
          <>
            {[...Map.groupBy(query.data.items, (item) => day(item.date))].map(
              ([key, items]) => (
                <div key={key}>
                  <h3 className="group-date">
                    {format(new Date(key + "T12:00:00"), "EEEE, dd/MM/yyyy", {
                      locale: vi,
                    })}
                  </h3>
                  {items.map((item) => (
                    <TxRow
                      key={item.id}
                      item={item}
                      onOpen={() => setDetail(item)}
                      onEdit={() => setEditing(item)}
                      onDelete={() => setDeleting(item)}
                    />
                  ))}
                </div>
              ),
            )}
            <Pagination {...query.data} onPage={setPage} />
          </>
        ) : (
          <Empty
            title="Không có giao dịch phù hợp"
            description="Thay đổi bộ lọc hoặc thêm một giao dịch."
          />
        )}
      </Panel>
      <TransactionModal
        open={editing !== null}
        close={() => setEditing(null)}
        item={editing === "new" ? undefined : (editing ?? undefined)}
      />
      <Modal
        open={!!detail}
        onOpenChange={(open) => {
          if (!open) setDetail(null);
        }}
        title="Chi tiết giao dịch"
        description={detail?.type === "INCOME" ? "Khoản thu" : "Khoản chi"}
      >
        {detail && (
          <div className="stack">
            <div className="record">
              <CategoryIcon {...detail.category} />
              <div className="record-text">
                <strong>{detail.category.name}</strong>
                <small>{dateLabel(detail.date)}</small>
              </div>
              <strong
                className={detail.type === "INCOME" ? "positive" : "negative"}
              >
                {vnd(detail.amount)}
              </strong>
            </div>
            <p>{detail.note || "Không có ghi chú."}</p>
            <div className="form-actions">
              <button
                className="btn secondary"
                onClick={() => {
                  setEditing(detail);
                  setDetail(null);
                }}
              >
                <Pencil size={15} /> Sửa giao dịch
              </button>
            </div>
          </div>
        )}
      </Modal>
      <Confirm
        open={!!deleting}
        title="Xóa giao dịch?"
        detail="Giao dịch này sẽ được xóa khỏi lịch sử thu chi."
        onClose={() => setDeleting(null)}
        onConfirm={remove}
        busy={busy}
      />
    </>
  );
}
