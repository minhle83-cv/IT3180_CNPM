import { Prisma } from "@prisma/client";
import { db } from "./db";
import { day, monthRange, totals } from "./finance";

export function dateSeries(
  start: string,
  end: string,
  step: "day" | "week" | "month",
) {
  const result: string[] = [];
  const last = new Date(end + "T00:00:00Z");
  const cursor = new Date(start + "T00:00:00Z");
  if (step === "month") cursor.setUTCDate(1);
  if (step === "week")
    cursor.setUTCDate(cursor.getUTCDate() - ((cursor.getUTCDay() + 6) % 7));
  while (cursor <= last) {
    const key = cursor.toISOString().slice(0, step === "month" ? 7 : 10);
    result.push(key);
    if (step === "month") cursor.setUTCMonth(cursor.getUTCMonth() + 1);
    else cursor.setUTCDate(cursor.getUTCDate() + (step === "week" ? 7 : 1));
  }
  return result;
}
function groupExpression(column: Prisma.Sql, step: "day" | "week" | "month") {
  const date = Prisma.sql`datetime(${column} / 1000, 'unixepoch', '+7 hours')`;
  if (step === "month") return Prisma.sql`strftime('%Y-%m', ${date})`;
  if (step === "week") return Prisma.sql`date(${date}, '-6 days', 'weekday 1')`;
  return Prisma.sql`date(${date})`;
}
export async function series(
  userId: string | null,
  start: Date,
  end: Date,
  step: "day" | "week" | "month",
) {
  const period = groupExpression(Prisma.sql`"date"`, step);
  const owner = userId ? Prisma.sql` AND "userId" = ${userId}` : Prisma.empty;
  const rows = await db.$queryRaw<
    { key: string; type: string; amount: number | bigint }[]
  >(Prisma.sql`
    SELECT ${period} AS key, type, SUM(amount) AS amount FROM "Transaction"
    WHERE "date" >= ${start.getTime()} AND "date" <= ${end.getTime()}${owner} GROUP BY key, type`);
  const byPeriod = Map.groupBy(rows, (row) => row.key);
  return dateSeries(day(start), day(end), step).map((key) => ({
    key,
    ...totals(
      (byPeriod.get(key) ?? []).map((row) => ({
        ...row,
        amount: Number(row.amount),
      })),
    ),
  }));
}
export async function newUsers(
  start: Date,
  end: Date,
  step: "day" | "week" | "month",
) {
  const period = groupExpression(Prisma.sql`"createdAt"`, step);
  const rows = await db.$queryRaw<{ key: string; count: bigint }[]>(Prisma.sql`
    SELECT ${period} AS key, COUNT(*) AS count FROM "User"
    WHERE "createdAt" >= ${start.getTime()} AND "createdAt" <= ${end.getTime()} GROUP BY key`);
  const counts = new Map(rows.map((row) => [row.key, Number(row.count)]));
  return dateSeries(day(start), day(end), step).map((key) => ({
    key,
    count: counts.get(key) ?? 0,
  }));
}
export async function breakdown(where: Prisma.TransactionWhereInput) {
  const rows = await db.transaction.groupBy({
    by: ["categoryId", "type"],
    where,
    _sum: { amount: true },
    _count: { _all: true },
    orderBy: { _sum: { amount: "desc" } },
  });
  const categories = await db.category.findMany({
    where: { id: { in: rows.map((row) => row.categoryId) } },
  });
  const byId = new Map(categories.map((category) => [category.id, category]));
  return rows.map((row) => ({
    category: byId.get(row.categoryId)!,
    type: row.type,
    amount: row._sum.amount ?? 0,
    count: row._count._all,
  }));
}
export async function monthTotals(userId: string, key: string) {
  const rows = await db.transaction.groupBy({
    by: ["type"],
    where: { userId, date: monthRange(key) },
    _sum: { amount: true },
  });
  return totals(
    rows.map((row) => ({ type: row.type, amount: row._sum.amount ?? 0 })),
  );
}
