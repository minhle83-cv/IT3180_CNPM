"use client";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useId } from "react";
import { number, vnd } from "@/lib/finance";
import { Empty } from "./ui";
import type { Breakdown, Series } from "./types";
const green = "#159c8a";
const orange = "#f19478";
function tick(key: string) {
  const parts = key.split("-");
  return parts.length === 2
    ? "T" + Number(parts[1])
    : parts[2] + "/" + parts[1];
}
function short(value: number) {
  return value >= 1000000
    ? number(Math.round(value / 100000) / 10) + " tr"
    : value >= 1000
      ? number(Math.round(value / 1000)) + " ngh"
      : number(value);
}
function Tip({
  active,
  payload,
  label,
  counts,
}: {
  active?: boolean;
  payload?: readonly { name?: unknown; value?: unknown; color?: string }[];
  label?: unknown;
  counts?: boolean;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      {label != null && <strong>{String(label)}</strong>}
      {payload.map((entry, index) => (
        <p key={index}>
          <span style={{ color: entry.color }}>{String(entry.name)}</span> ·{" "}
          {counts ? number(Number(entry.value)) : vnd(Number(entry.value))}
        </p>
      ))}
    </div>
  );
}
export function CashBars({ rows }: { rows: Series[] }) {
  return (
    <div className="chart-box">
      <ResponsiveContainer
        width="100%"
        height="100%"
        initialDimension={{ width: 400, height: 238 }}
      >
        <BarChart
          data={rows}
          margin={{ left: -10, right: 7, top: 12, bottom: 0 }}
          barGap={4}
        >
          <CartesianGrid
            vertical={false}
            stroke="var(--line)"
            strokeDasharray="4 4"
          />
          <XAxis
            dataKey="key"
            tickFormatter={tick}
            tick={{ fill: "var(--muted)", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            minTickGap={13}
          />
          <YAxis
            tickFormatter={short}
            tick={{ fill: "var(--muted)", fontSize: 10 }}
            width={49}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            content={<Tip />}
            cursor={{ fill: "var(--soft)" }}
            labelFormatter={(label) => tick(String(label))}
          />
          <Bar
            dataKey="income"
            name="Thu nhập"
            fill={green}
            radius={[5, 5, 0, 0]}
            maxBarSize={27}
            animationDuration={700}
          />
          <Bar
            dataKey="expense"
            name="Chi tiêu"
            fill={orange}
            radius={[5, 5, 0, 0]}
            maxBarSize={27}
            animationDuration={850}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
export function CashLegend() {
  return (
    <div className="chart-legend">
      <span>
        <i style={{ background: green }} />
        Thu nhập
      </span>
      <span>
        <i style={{ background: orange }} />
        Chi tiêu
      </span>
    </div>
  );
}
export function Trend({
  rows,
  count = false,
}: {
  rows: { key: string; expense?: number; count?: number }[];
  count?: boolean;
}) {
  const gradient = useId();
  return (
    <div className="chart-box chart-small">
      <ResponsiveContainer
        width="100%"
        height="100%"
        initialDimension={{ width: 400, height: 185 }}
      >
        <AreaChart
          data={rows}
          margin={{ left: -10, right: 10, top: 9, bottom: 0 }}
        >
          <defs>
            <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={green} stopOpacity={0.35} />
              <stop offset="100%" stopColor={green} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid
            vertical={false}
            stroke="var(--line)"
            strokeDasharray="4 4"
          />
          <XAxis
            dataKey="key"
            tickFormatter={tick}
            tick={{ fill: "var(--muted)", fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            minTickGap={18}
          />
          <YAxis
            tickFormatter={count ? number : short}
            allowDecimals={false}
            width={49}
            tick={{ fill: "var(--muted)", fontSize: 10 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            content={<Tip counts={count} />}
            labelFormatter={(label) => tick(String(label))}
          />
          <Area
            type="monotone"
            dataKey={count ? "count" : "expense"}
            name={count ? "Người dùng mới" : "Chi tiêu"}
            stroke={green}
            strokeWidth={2.4}
            fill={"url(#" + gradient + ")"}
            animationDuration={800}
            activeDot={{ r: 5 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
export function Donut({
  rows,
  label = "Tổng chi",
}: {
  rows: Breakdown[];
  label?: string;
}) {
  if (!rows.length) return <Empty title="Chưa có dữ liệu danh mục" />;
  const all = rows.reduce((sum, row) => sum + row.amount, 0);
  const points = rows.map((row) => ({
    name: row.category.name,
    amount: row.amount,
    color: row.category.color,
  }));
  return (
    <div className="donut-layout">
      <div className="donut-center">
        <ResponsiveContainer
          width="100%"
          height="100%"
          initialDimension={{ width: 160, height: 190 }}
        >
          <PieChart>
            <Pie
              data={points}
              dataKey="amount"
              nameKey="name"
              innerRadius="63%"
              outerRadius="91%"
              paddingAngle={2}
              stroke="var(--surface)"
              animationDuration={750}
            >
              {points.map((point) => (
                <Cell key={point.name} fill={point.color} />
              ))}
            </Pie>
            <Tooltip content={<Tip />} />
          </PieChart>
        </ResponsiveContainer>
        <div>
          <small>{label}</small>
          <b>{short(all)} ₫</b>
        </div>
      </div>
      <div className="legend-list">
        {points.slice(0, 6).map((row) => (
          <div className="legend-row" key={row.name}>
            <span>
              <i style={{ background: row.color }} />
              {row.name}
            </span>
            <strong>{number(Math.round((row.amount * 100) / all))}%</strong>
          </div>
        ))}
      </div>
    </div>
  );
}
