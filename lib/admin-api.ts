import { Prisma } from "@prisma/client";
import { hash } from "bcryptjs";
import { z } from "zod";
import { db } from "./db";
import { fail, input, missing, publicUser } from "./server";
import {
  appearance,
  kind,
  name,
  pagination,
  password,
  role,
  textMatcher,
} from "./validation";

export async function adminUsers(
  request: Request,
  actor: string,
  query: Record<string, string>,
  id?: string,
  action?: string,
) {
  if (request.method === "GET" && !id) {
    const {
      q,
      role: selectedRole,
      active,
      page,
      size,
    } = pagination
      .extend({
        q: z.string().max(200).optional(),
        role: role.optional(),
        active: z.enum(["true", "false"]).optional(),
      })
      .parse(query);
    const where: Prisma.UserWhereInput = {
      role: selectedRole,
      isActive: active === undefined ? undefined : active === "true",
    };
    const orderBy: Prisma.UserOrderByWithRelationInput[] = [
      { createdAt: "desc" },
      { id: "desc" },
    ];
    const select = {
      ...publicUser,
      _count: { select: { transactions: true } },
    } satisfies Prisma.UserSelect;
    const offset = (page - 1) * size;
    if (q) {
      const search = textMatcher(q);
      return db.$transaction(async (tx) => {
        const candidates = await tx.user.findMany({
          where,
          select: { id: true, fullName: true, email: true },
          orderBy,
        });
        const matches = candidates.filter(
          (user) => search(user.fullName) || search(user.email),
        );
        const ids = matches.slice(offset, offset + size).map(({ id }) => id);
        const items = ids.length
          ? await tx.user.findMany({
              where: { id: { in: ids } },
              select,
              orderBy,
            })
          : [];
        return { items, total: matches.length, page, size };
      });
    }
    const [items, total] = await db.$transaction([
      db.user.findMany({ where, select, orderBy, skip: offset, take: size }),
      db.user.count({ where }),
    ]);
    return { items, total, page, size };
  }
  if (id && request.method === "PATCH" && action === "password") {
    const data = await input(request, z.object({ password }));
    await db.user.update({
      where: { id },
      data: { passwordHash: await hash(data.password, 10) },
    });
    return { success: true };
  }
  if (id && !action && request.method === "PATCH") {
    const data = await input(
      request,
      z.object({ role: role.optional(), isActive: z.boolean().optional() }),
    );
    if (actor === id && (data.isActive === false || data.role === "USER"))
      fail(
        400,
        "SELF_ADMIN",
        "Bạn cần giữ quyền quản trị trên tài khoản đang dùng.",
      );
    return db.user.update({ where: { id }, data, select: publicUser });
  }
  if (id && !action && request.method === "DELETE") {
    if (actor === id)
      fail(400, "SELF_ADMIN", "Bạn không thể xóa tài khoản đang dùng.");
    await db.user.delete({ where: { id } });
    return { success: true };
  }
  return fail(405, "METHOD", "Phương thức chưa được hỗ trợ.");
}
export async function adminCategories(request: Request, id?: string) {
  if (request.method === "GET" && !id)
    return db.category.findMany({
      include: { _count: { select: { transactions: true } } },
      orderBy: [{ type: "desc" }, { name: "asc" }],
    });
  const schema = z.object({
    name,
    type: kind,
    isActive: z.boolean(),
    ...appearance,
  });
  if (request.method === "POST" && !id)
    return db.category.create({ data: await input(request, schema) });
  if (request.method === "PATCH" && id) {
    const data = await input(request, schema.partial());
    return db.$transaction(async (tx) => {
      const existing =
        (await tx.category.findUnique({
          where: { id },
          include: {
            _count: { select: { transactions: true, budgets: true } },
          },
        })) ?? missing();
      if (
        data.type &&
        data.type !== existing.type &&
        (existing._count.transactions || existing._count.budgets)
      )
        fail(409, "CATEGORY_USED", "Danh mục đang dùng không thể đổi loại.");
      return tx.category.update({ where: { id }, data });
    });
  }
  if (request.method === "DELETE" && id) {
    return db.$transaction(async (tx) => {
      const existing =
        (await tx.category.findUnique({
          where: { id },
          include: { _count: { select: { transactions: true } } },
        })) ?? missing();
      if (existing._count.transactions) {
        await tx.category.update({ where: { id }, data: { isActive: false } });
        return { disabled: true };
      }
      await tx.category.delete({ where: { id } });
      return { disabled: false };
    });
  }
  return fail(405, "METHOD", "Phương thức chưa được hỗ trợ.");
}
