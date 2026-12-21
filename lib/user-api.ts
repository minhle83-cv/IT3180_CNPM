import { Prisma } from "@prisma/client";
import { z } from "zod";
import { db } from "./db";
import { budgetRows, checkAlerts } from "./budgets";
import { dateEnd, dateStart, goalBalance, month, shiftMonth } from "./finance";
import { fail, input, missing } from "./server";
import {
  dateKey,
  goalInput,
  kind,
  money,
  monthKey,
  note,
  pagination,
  textMatcher,
  transactionInput,
} from "./validation";

export async function transactionApi(
  request: Request,
  userId: string,
  id: string | undefined,
  query: Record<string, string>,
) {
  if (request.method === "GET" && !id) {
    const filters = pagination
      .extend({
        q: z.string().max(200).optional(),
        type: kind.optional(),
        categoryId: z.string().optional(),
        from: dateKey.optional(),
        to: dateKey.optional(),
      })
      .parse({
        ...query,
        from: query.from || undefined,
        to: query.to || undefined,
      });
    const { page, size, q, type, categoryId, from, to } = filters;
    if (from && to && from > to)
      fail(400, "RANGE", "Từ ngày phải trước hoặc bằng Đến ngày.");

    const where: Prisma.TransactionWhereInput = {
      userId,
      type,
      categoryId,
      date: {
        gte: from ? dateStart(from) : undefined,
        lte: to ? dateEnd(to) : undefined,
      },
    };
    const orderBy: Prisma.TransactionOrderByWithRelationInput[] = [
      { date: "desc" },
      { createdAt: "desc" },
      { id: "desc" },
    ];
    const offset = (page - 1) * size;

    if (q) {
      const search = textMatcher(q);
      return db.$transaction(async (tx) => {
        const candidates = await tx.transaction.findMany({
          where: { ...where, note: { not: null } },
          select: { id: true, note: true },
          orderBy,
        });
        const matches = candidates.filter(
          ({ note }) => note !== null && search(note),
        );
        const ids = matches.slice(offset, offset + size).map(({ id }) => id);
        const items = ids.length
          ? await tx.transaction.findMany({
              where: { ...where, id: { in: ids } },
              include: { category: true },
              orderBy,
            })
          : [];
        return { items, total: matches.length, page, size };
      });
    }

    const [items, total] = await db.$transaction([
      db.transaction.findMany({
        where,
        include: { category: true },
        skip: offset,
        take: size,
        orderBy,
      }),
      db.transaction.count({ where }),
    ]);
    return { items, total, page, size };
  }
  if (request.method === "GET" && id)
    return (
      (await db.transaction.findFirst({
        where: { id, userId },
        include: { category: true },
      })) ?? missing()
    );
  if (request.method === "DELETE" && id) {
    await db.transaction.delete({ where: { id, userId } });
    return { success: true };
  }
  if (
    (request.method === "POST" && !id) ||
    (request.method === "PATCH" && id)
  ) {
    const data = await input(request, transactionInput);
    return db.$transaction(async (tx) => {
      const existing = id
        ? ((await tx.transaction.findFirst({ where: { id, userId } })) ??
          missing())
        : null;
      const category = await tx.category.findFirst({
        where: { id: data.categoryId, type: data.type },
      });
      if (
        !category ||
        (!category.isActive && category.id !== existing?.categoryId)
      )
        fail(400, "CATEGORY", "Danh mục không khả dụng.");
      const values = { ...data, date: dateStart(data.date) };
      const item = id
        ? await tx.transaction.update({
            where: { id, userId },
            data: values,
            include: { category: true },
          })
        : await tx.transaction.create({
            data: { ...values, userId },
            include: { category: true },
          });
      const alerts =
        item.type === "EXPENSE"
          ? await checkAlerts(tx, userId, month(item.date))
          : [];
      return { item, alerts };
    });
  }
  return fail(405, "METHOD", "Phương thức chưa được hỗ trợ.");
}

export async function budgetApi(
  request: Request,
  userId: string,
  id: string | undefined,
  query: Record<string, string>,
) {
  if (request.method === "GET" && !id)
    return budgetRows(db, userId, monthKey.parse(query.month ?? month()));
  if (request.method === "DELETE" && id) {
    await db.budget.delete({ where: { id, userId } });
    return { success: true };
  }
  if (request.method === "POST" && id === "copy") {
    const { month: key } = await input(request, z.object({ month: monthKey }));
    return db.$transaction(async (tx) => {
      const [previous, current] = await Promise.all([
        tx.budget.findMany({
          where: {
            userId,
            month: shiftMonth(key, -1),
            OR: [{ categoryId: null }, { category: { isActive: true } }],
          },
        }),
        tx.budget.findMany({
          where: { userId, month: key },
          select: { categoryId: true },
        }),
      ]);
      const present = new Set(current.map((row) => row.categoryId));
      const items = previous
        .filter((row) => !present.has(row.categoryId))
        .map(({ categoryId, limitAmount }) => ({
          userId,
          month: key,
          categoryId,
          limitAmount,
        }));
      if (items.length) await tx.budget.createMany({ data: items });
      return {
        count: items.length,
        alerts: items.length ? await checkAlerts(tx, userId, key) : [],
      };
    });
  }
  if (
    (request.method === "POST" && !id) ||
    (request.method === "PATCH" && id)
  ) {
    const data = await input(
      request,
      z.object({
        month: monthKey,
        categoryId: z.string().nullable(),
        limitAmount: money,
      }),
    );
    return db.$transaction(async (tx) => {
      const existing = id
        ? ((await tx.budget.findFirst({ where: { id, userId } })) ?? missing())
        : null;
      if (
        data.categoryId &&
        data.categoryId !== existing?.categoryId &&
        !(await tx.category.findFirst({
          where: { id: data.categoryId, type: "EXPENSE", isActive: true },
        }))
      )
        fail(400, "CATEGORY", "Hãy chọn danh mục chi hợp lệ.");
      const item = id
        ? await tx.budget.update({ where: { id, userId }, data })
        : await tx.budget.create({ data: { ...data, userId } });
      return { item, alerts: await checkAlerts(tx, userId, data.month) };
    });
  }
  return fail(405, "METHOD", "Phương thức chưa được hỗ trợ.");
}

export async function goalApi(
  request: Request,
  userId: string,
  id?: string,
  action?: string,
) {
  if (request.method === "GET" && !id)
    return db.savingGoal.findMany({
      where: { userId },
      orderBy: { id: "asc" },
      include: {
        contributions: {
          where: { userId },
          orderBy: { date: "desc" },
          take: 20,
        },
      },
    });
  if (request.method === "GET" && id && !action)
    return (
      (await db.savingGoal.findFirst({
        where: { id, userId },
        include: {
          contributions: { where: { userId }, orderBy: { date: "desc" } },
        },
      })) ?? missing()
    );
  if (request.method === "DELETE" && id && !action) {
    await db.savingGoal.delete({ where: { id, userId } });
    return { success: true };
  }
  if (request.method === "POST" && id && action === "contributions") {
    const {
      amount,
      direction,
      note: memo,
    } = await input(
      request,
      z.object({
        amount: money,
        direction: z.enum(["deposit", "withdraw"]),
        note,
      }),
    );
    const change = direction === "withdraw" ? -amount : amount;
    return db.$transaction(async (tx) => {
      const goal =
        (await tx.savingGoal.findFirst({ where: { id, userId } })) ?? missing();
      const balance = goalBalance(goal.currentAmount, change);
      if (balance === null)
        fail(400, "INSUFFICIENT", "Số tiền rút vượt quá số dư mục tiêu.");
      if (balance > 2147483647)
        fail(400, "MAX_BALANCE", "Số dư vượt giới hạn.");
      const status = balance >= goal.targetAmount ? "COMPLETED" : "ACTIVE";
      const item = await tx.savingGoal.update({
        where: { id, userId },
        data: { currentAmount: balance, status },
      });
      await tx.goalContribution.create({
        data: { goalId: id, userId, amount: change, note: memo },
      });
      return {
        item,
        completed: status === "COMPLETED" && goal.status !== "COMPLETED",
      };
    });
  }
  if (
    (request.method === "POST" && !id) ||
    (request.method === "PATCH" && id && !action)
  ) {
    const data = await input(request, goalInput);
    const values = {
      ...data,
      deadline: data.deadline ? dateStart(data.deadline) : null,
    };
    if (!id)
      return {
        item: await db.savingGoal.create({ data: { ...values, userId } }),
        completed: false,
      };
    return db.$transaction(async (tx) => {
      const goal =
        (await tx.savingGoal.findFirst({ where: { id, userId } })) ?? missing();
      const status =
        goal.currentAmount >= data.targetAmount ? "COMPLETED" : "ACTIVE";
      const item = await tx.savingGoal.update({
        where: { id, userId },
        data: { ...values, status },
      });
      return {
        item,
        completed: status === "COMPLETED" && goal.status !== "COMPLETED",
      };
    });
  }
  return fail(405, "METHOD", "Phương thức chưa được hỗ trợ.");
}

export async function notificationApi(
  request: Request,
  userId: string,
  id?: string,
) {
  if (request.method === "GET" && !id) {
    const [items, unread] = await db.$transaction([
      db.notification.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
      }),
      db.notification.count({ where: { userId, isRead: false } }),
    ]);
    return { items, unread };
  }
  if (request.method === "PATCH" && id) {
    if (id === "read-all")
      await db.notification.updateMany({
        where: { userId, isRead: false },
        data: { isRead: true },
      });
    else
      await db.notification.update({
        where: { id, userId },
        data: { isRead: true },
      });
    return { success: true };
  }
  return fail(405, "METHOD", "Phương thức chưa được hỗ trợ.");
}
