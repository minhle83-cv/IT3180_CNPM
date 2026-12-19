"use client";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  CalendarDays,
  ChartNoAxesCombined,
  Download,
  List,
  Plus,
  Sparkles,
} from "lucide-react";
import { useState } from "react";
import Link from "next/link";
import {
  dateLabel,
  day,
  daysInMonth,
  delta,
  month,
  shiftMonth,
  vnd,
} from "@/lib/finance";
import {
  api,
  CategoryIcon,
  Empty,
  PageHeading,
  Panel,
  QueryError,
  Select,
  Skeleton,
  Stat,
} from "./ui";
import { CashBars, CashLegend, Donut, Trend } from "./charts";
import { BudgetMini, Progress } from "./plans";
import { TransactionModal, TxRow } from "./transactions";
import type { Breakdown, Budget, Goal, Series, Totals, Tx } from "./types";

const now = () => month();
const lastDay = (key: string) => key + "-" + daysInMonth(key);
function LinkTo({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link className="text-link" href={href}>
      {children}
      <ArrowRight size={14} />
    </Link>
  );
}
export function Dashboard() {
  const [add, setAdd] = useState(false);
  const query = useQuery({
    queryKey: ["dashboard"],
    queryFn: () =>
      api<{
        current: Totals;
        previous: Totals;
        bars: Series[];
        categories: Breakdown[];
        line: Series[];
        recent: Tx[];
        budgets: Budget[];
        goals: Goal[];
      }>("dashboard"),
  });
  const key = now();
  const data = query.data;
  const top = data?.categories[0];
  return (
    <>
      <PageHeading
        eyebrow="TÀI CHÍNH CÁ NHÂN"
        title="Tổng quan"
        description="Tình hình thu chi và các kế hoạch tài chính của bạn."
        action={
          <div className="heading-actions">
            <span className="month-label">
              <CalendarDays size={16} /> Tháng {Number(key.slice(5))}/
              {key.slice(0, 4)}
            </span>
            <button className="btn primary" onClick={() => setAdd(true)}>
              <Plus size={17} /> Thêm giao dịch
            </button>
          </div>
        }
      />
      {query.isPending ? (
        <Skeleton />
      ) : query.isError || !data ? (
        <QueryError reload={() => query.refetch()} />
      ) : (
        <>
          <div className="stat-grid">
            <Stat
              label="Tổng thu"
              value={data.current.income}
              change={delta(data.current.income, data.previous.income)}
              tone="income"
            />
            <Stat
              label="Tổng chi"
              value={data.current.expense}
              change={delta(data.current.expense, data.previous.expense)}
              tone="expense"
            />
            <Stat
              label="Số dư tháng"
              value={data.current.balance}
              change={delta(data.current.balance, data.previous.balance)}
            />
          </div>
          {top && (
            <div className="insight">
              <Sparkles size={16} />
              <span>
                Bạn chi nhiều nhất cho <strong>{top.category.name}</strong>,
                chiếm{" "}
                <strong>
                  {Math.round((top.amount * 100) / data.current.expense)}%
                </strong>{" "}
                tháng này.
              </span>
            </div>
          )}
          <div className="bento">
            <Panel
              title="Thu và chi trong 6 tháng"
              subtitle="So sánh dòng tiền theo tháng"
              action={<CashLegend />}
            >
              <CashBars rows={data.bars} />
            </Panel>
            <Panel
              title="Chi tiêu theo danh mục"
              subtitle="Tỷ trọng trong tháng này"
            >
              <Donut rows={data.categories} />
            </Panel>
            <Panel
              title="Chi tiêu theo ngày"
              subtitle="Các khoản chi từ đầu tháng"
            >
              <Trend rows={data.line} />
            </Panel>
            <Panel
              title="Ngân sách cần chú ý"
              action={<LinkTo href="/budgets">Xem ngân sách</LinkTo>}
            >
              {data.budgets.length ? (
                data.budgets
                  .slice(0, 4)
                  .map((item) => <BudgetMini key={item.id} item={item} />)
              ) : (
                <Empty title="Chưa có ngân sách gần hạn mức" />
              )}
            </Panel>
            <Panel
              title="Giao dịch gần đây"
              action={<LinkTo href="/transactions">Xem tất cả</LinkTo>}
            >
              {data.recent.length ? (
                data.recent.map((item) => (
                  <TxRow key={item.id} item={item} showDate />
                ))
              ) : (
                <Empty title="Chưa có giao dịch" />
              )}
            </Panel>
            <Panel
              title="Mục tiêu đang theo dõi"
              action={<LinkTo href="/goals">Xem mục tiêu</LinkTo>}
            >
              {data.goals.length ? (
                data.goals.map((goal) => {
                  const percent =
                    (goal.currentAmount * 100) / goal.targetAmount;
                  return (
                    <div className="mini-budget" key={goal.id}>
                      <div className="spread">
                        <strong>{goal.name}</strong>
                        <span className="badge">{Math.round(percent)}%</span>
                      </div>
                      <Progress percent={percent} status="good" />
                      <small className="muted">
                        {vnd(goal.currentAmount)} / {vnd(goal.targetAmount)}
                      </small>
                    </div>
                  );
                })
              ) : (
                <Empty title="Chưa có mục tiêu đang theo dõi" />
              )}
            </Panel>
          </div>
        </>
      )}
      <TransactionModal open={add} close={() => setAdd(false)} />
    </>
  );
}
export function RangeFields({
  from,
  to,
  onFrom,
  onTo,
  children,
}: {
  from: string;
  to: string;
  onFrom: (value: string) => void;
  onTo: (value: string) => void;
  children?: React.ReactNode;
}) {
  return (
    <div className="range-fields">
      <label>
        Từ ngày
        <input
          aria-label="Từ ngày"
          type="date"
          value={from}
          onChange={(e) => onFrom(e.target.value)}
        />
      </label>
      <label>
        Đến ngày
        <input
          aria-label="Đến ngày"
          type="date"
          value={to}
          onChange={(e) => onTo(e.target.value)}
        />
      </label>
      {children}
    </div>
  );
}
const options = {
  current: "Tháng này",
  previous: "Tháng trước",
  quarter: "Quý này",
  year: "Năm nay",
  custom: "Tùy chọn",
};
export function Reports() {
  const key = now();
  const [preset, setPreset] = useState<keyof typeof options>("current");
  const [from, setFrom] = useState(key + "-01");
  const [to, setTo] = useState(day());
  const [tables, setTables] = useState(false);
  const valid = !!from && !!to && from <= to;
  const params = new URLSearchParams({ from, to });
  const query = useQuery({
    queryKey: ["reports", from, to],
    queryFn: () =>
      api<{ categories: Breakdown[]; time: Series[]; totals: Totals }>(
        "reports?" + params,
      ),
    enabled: valid,
  });
  function change(value: keyof typeof options) {
    setPreset(value);
    if (value === "custom") return;
    const prev = shiftMonth(key, -1);
    const quarterStart = String(
      Math.floor((Number(key.slice(5)) - 1) / 3) * 3 + 1,
    ).padStart(2, "0");
    setFrom(
      value === "previous"
        ? prev + "-01"
        : value === "quarter"
          ? key.slice(0, 4) + "-" + quarterStart + "-01"
          : value === "year"
            ? key.slice(0, 4) + "-01-01"
            : key + "-01",
    );
    setTo(value === "previous" ? lastDay(prev) : day());
  }
  return (
    <>
      <PageHeading
        title="Báo cáo"
        description="Phân tích dòng tiền theo thời gian và danh mục."
        action={
          <a
            className="btn primary"
            href={valid ? "/api/reports/csv?" + params : undefined}
            aria-disabled={!valid}
          >
            <Download size={17} /> Xuất CSV
          </a>
        }
      />
      <Panel title="Khoảng thời gian" className="report-toolbar">
        <RangeFields
          {...{
            from,
            to,
            onFrom: (v: string) => {
              setFrom(v);
              setPreset("custom");
            },
            onTo: (v: string) => {
              setTo(v);
              setPreset("custom");
            },
          }}
        >
          <label>
            Khoảng nhanh
            <Select
              value={preset}
              onChange={(e) => change(e.target.value as keyof typeof options)}
            >
              {Object.entries(options).map(([value, label]) => (
                <option value={value} key={value}>
                  {label}
                </option>
              ))}
            </Select>
          </label>
          <div className="segmented">
            <button
              className={!tables ? "selected" : ""}
              onClick={() => setTables(false)}
            >
              <ChartNoAxesCombined size={15} /> Biểu đồ
            </button>
            <button
              className={tables ? "selected" : ""}
              onClick={() => setTables(true)}
            >
              <List size={15} /> Bảng
            </button>
          </div>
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
          <div className="stat-grid">
            <Stat
              label="Tổng thu"
              value={query.data.totals.income}
              tone="income"
            />
            <Stat
              label="Tổng chi"
              value={query.data.totals.expense}
              tone="expense"
            />
            <Stat label="Số dư" value={query.data.totals.balance} />
          </div>
          <div className="bento">
            <Panel
              title="Dòng tiền theo thời gian"
              action={!tables && <CashLegend />}
            >
              {tables ? (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Thời gian</th>
                        <th>Thu</th>
                        <th>Chi</th>
                        <th>Số dư</th>
                      </tr>
                    </thead>
                    <tbody>
                      {query.data.time.map((row) => (
                        <tr key={row.key}>
                          <td>
                            {row.key.length === 7
                              ? row.key.split("-").reverse().join("/")
                              : dateLabel(row.key + "T12:00:00+07:00")}
                          </td>
                          <td>{vnd(row.income)}</td>
                          <td>{vnd(row.expense)}</td>
                          <td>{vnd(row.balance)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <CashBars rows={query.data.time} />
              )}
            </Panel>
            <div className="stack">
              {tables ? (
                <Panel title="Theo danh mục">
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Danh mục</th>
                          <th>Loại</th>
                          <th>Số tiền</th>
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
                            <td>{vnd(row.amount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {!query.data.categories.length && <Empty />}
                </Panel>
              ) : (
                <>
                  <Panel title="Chi theo danh mục">
                    <Donut
                      rows={query.data.categories.filter(
                        (row) => row.type === "EXPENSE",
                      )}
                    />
                  </Panel>
                  <Panel title="Thu theo danh mục">
                    <Donut
                      label="Tổng thu"
                      rows={query.data.categories.filter(
                        (row) => row.type === "INCOME",
                      )}
                    />
                  </Panel>
                </>
              )}
            </div>
          </div>
        </>
      )}
    </>
  );
}
