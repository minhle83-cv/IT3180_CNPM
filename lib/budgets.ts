import { Prisma } from "@prisma/client";
import {
  budgetProgress,
  day,
  daysInMonth,
  month,
  monthRange,
  vnd,
} from "./finance";
export async function budgetRows(
  db: Prisma.TransactionClient,
  userId: string,
  key: string,
) {
  const [budgets, sums] = await Promise.all([
    db.budget.findMany({
      where: { userId, month: key },
      include: { category: true },
      orderBy: [{ categoryId: "asc" }],
    }),
    db.transaction.groupBy({
      by: ["categoryId"],
      where: { userId, type: "EXPENSE", date: monthRange(key) },
      _sum: { amount: true },
    }),
  ]);
  const byCategory = new Map(
    sums.map((row) => [row.categoryId, row._sum.amount ?? 0]),
  );
  const total = [...byCategory.values()].reduce(
    (sum, amount) => sum + amount,
    0,
  );
  const days = daysInMonth(key);
  const elapsed =
    key === month() ? Number(day().slice(-2)) : key < month() ? days : 0;
  return budgets.map((budget) => {
    const spent = budget.categoryId
      ? (byCategory.get(budget.categoryId) ?? 0)
      : total;
    return {
      ...budget,
      spent,
      ...budgetProgress(spent, budget.limitAmount),
      forecast: elapsed ? Math.round((spent * days) / elapsed) : 0,
    };
  });
}
export async function checkAlerts(
  db: Prisma.TransactionClient,
  userId: string,
  key: string,
) {
  const rows = await budgetRows(db, userId, key);
  const alerts = [];
  for (const budget of rows) {
    for (const threshold of budget.thresholds) {
      const dedupeKey =
        key + ":" + (budget.categoryId ?? "total") + ":" + threshold;
      const existing = await db.notification.findUnique({
        where: { userId_dedupeKey: { userId, dedupeKey } },
        select: { id: true },
      });
      if (existing) continue;
      alerts.push(
        await db.notification.create({
          data: {
            userId,
            dedupeKey,
            type: threshold === 100 ? "BUDGET_LIMIT" : "BUDGET_WARNING",
            title:
              threshold === 100
                ? "Đã chạm hạn mức ngân sách"
                : "Sắp chạm hạn mức ngân sách",
            message:
              (budget.category?.name ?? "Ngân sách tổng") +
              " đã chi " +
              vnd(budget.spent) +
              " trên hạn mức " +
              vnd(budget.limitAmount) +
              ".",
          },
        }),
      );
    }
  }
  return alerts;
}
