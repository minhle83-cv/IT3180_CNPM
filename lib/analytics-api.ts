import { z } from "zod";
import { db } from "./db";
import { budgetRows } from "./budgets";
import {
  dateEnd,
  dateStart,
  daysInMonth,
  day,
  month,
  monthRange,
  shiftMonth,
  totals,
} from "./finance";
import { breakdown, monthTotals, newUsers, series } from "./stats";
import { sixMonths } from "./range";
import { fail } from "./server";
import { dateKey } from "./validation";

export async function dashboard(userId: string) {
  const key = month();
  const end = key + "-" + daysInMonth(key);
  const [current, previous, bars, categories, line, recent, budgets, goals] =
    await Promise.all([
      monthTotals(userId, key),
      monthTotals(userId, shiftMonth(key, -1)),
      series(userId, dateStart(sixMonths()), dateEnd(end), "month"),
      breakdown({ userId, type: "EXPENSE", date: monthRange(key) }),
      series(userId, dateStart(key + "-01"), dateEnd(day()), "day"),
      db.transaction.findMany({
        where: { userId },
        include: { category: true },
        orderBy: [{ date: "desc" }, { createdAt: "desc" }],
        take: 5,
      }),
      budgetRows(db, userId, key),
      db.savingGoal.findMany({
        where: { userId, status: "ACTIVE" },
        orderBy: { id: "asc" },
        take: 4,
      }),
    ]);
  return {
    current,
    previous,
    bars,
    categories,
    line,
    recent,
    budgets: budgets
      .filter((row) => row.percent >= 80)
      .sort((a, b) => b.percent - a.percent),
    goals,
  };
}
const rangeInput = z.object({
  from: dateKey,
  to: dateKey,
  step: z.enum(["day", "week", "month"]).optional(),
});
function range(query: Record<string, string>) {
  const filters = rangeInput.parse({
    from: month() + "-01",
    to: day(),
    ...query,
  });
  const start = dateStart(filters.from);
  const end = dateEnd(filters.to);
  const span = (end.getTime() - start.getTime()) / 86400000;
  if (span < 0 || span > 3660)
    fail(400, "RANGE", "Chọn khoảng ngày hợp lệ, tối đa 10 năm.");
  return {
    start,
    end,
    step:
      filters.step ??
      ((span > 95 ? "month" : span > 45 ? "week" : "day") as
        "month" | "week" | "day"),
  };
}
function csvCell(value: string | number) {
  const raw = String(value);
  const safe =
    typeof value === "string" && /^[=+@\-\t\r\n]/.test(raw) ? "'" + raw : raw;
  return '"' + safe.replaceAll('"', '""') + '"';
}
export async function reports(
  userId: string,
  query: Record<string, string>,
  csv: boolean,
) {
  const { start, end, step } = range(query);
  const where = { userId, date: { gte: start, lte: end } };
  if (csv) {
    const rows = await db.transaction.findMany({
      where,
      include: { category: true },
      orderBy: { date: "desc" },
    });
    const lines = [
      ["Ngày", "Loại", "Danh mục", "Số tiền (VND)", "Ghi chú"],
      ...rows.map((row) => [
        day(row.date),
        row.type === "INCOME" ? "Thu" : "Chi",
        row.category.name,
        row.amount,
        row.note ?? "",
      ]),
    ];
    return new Response(
      "\uFEFF" + lines.map((row) => row.map(csvCell).join(",")).join("\r\n"),
      {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="fintrack-bao-cao.csv"',
        },
      },
    );
  }
  const [categories, time] = await Promise.all([
    breakdown(where),
    series(userId, start, end, step),
  ]);
  return { categories, time, totals: totals(categories) };
}
export async function adminOverview(query: Record<string, string>) {
  const { start, end, step } = range({
    from: sixMonths(),
    step: "month",
    ...query,
  });
  const date = { gte: start, lte: end };
  const [
    users,
    activeUsers,
    newCount,
    transactionCount,
    categories,
    time,
    registrations,
  ] = await Promise.all([
    db.user.count(),
    db.user.count({ where: { isActive: true } }),
    db.user.count({ where: { createdAt: date } }),
    db.transaction.count({ where: { date } }),
    breakdown({ date }),
    series(null, start, end, step),
    newUsers(start, end, step),
  ]);
  return {
    users,
    activeUsers,
    newCount,
    transactionCount,
    ...totals(categories),
    categories: categories.sort((a, b) => b.count - a.count).slice(0, 8),
    time,
    registrations,
  };
}
