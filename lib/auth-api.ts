import { compare, hash } from "bcryptjs";
import { z } from "zod";
import { db } from "./db";
import { demoAccounts } from "./demo";
import {
  endSession,
  fail,
  input,
  missing,
  publicUser,
  startSession,
  type PublicUser,
} from "./server";
import { email, name, password } from "./validation";
export async function authApi(request: Request, action: string) {
  if (request.method !== "POST")
    fail(405, "METHOD", "Phương thức chưa được hỗ trợ.");
  if (action === "logout") {
    await endSession();
    return { success: true };
  }
  if (action === "register") {
    const data = await input(
      request,
      z.object({ email, password, fullName: name }),
    );
    if (
      Object.values(demoAccounts).some(
        (account) => account.email === data.email,
      )
    )
      fail(409, "CONFLICT", "Email này đã được dành cho tài khoản demo.");
    const user = await db.user.create({
      data: {
        email: data.email,
        fullName: data.fullName,
        passwordHash: await hash(data.password, 10),
        lastLoginAt: new Date(),
      },
      select: publicUser,
    });
    await startSession(user.id);
    return user;
  }
  if (action !== "login" && action !== "demo") missing();
  const credentials =
    action === "demo"
      ? await (async () => {
          if (process.env.DEMO_LOGIN_ENABLED !== "true")
            fail(403, "DEMO_DISABLED", "Đăng nhập nhanh đang tắt.");
          const { account } = await input(
            request,
            z.object({ account: z.enum(["user", "admin"]) }),
          );
          return demoAccounts[account];
        })()
      : await input(
          request,
          z.object({
            email,
            password: z.string().min(1, "Nhập mật khẩu.").max(150),
          }),
        );
  const candidate = await db.user.findUnique({
    where: { email: credentials.email },
  });
  if (
    !candidate ||
    !(await compare(credentials.password, candidate.passwordHash))
  )
    fail(401, "BAD_CREDENTIALS", "Email hoặc mật khẩu chưa đúng.");
  if (!candidate.isActive) fail(403, "LOCKED", "Tài khoản đã bị khóa.");
  if (
    action === "demo" &&
    candidate.role !==
      (credentials.email === demoAccounts.admin.email ? "ADMIN" : "USER")
  )
    fail(403, "DEMO_ROLE", "Vai trò tài khoản demo đã thay đổi.");
  const user = await db.user.update({
    where: { id: candidate.id },
    data: { lastLoginAt: new Date() },
    select: publicUser,
  });
  await startSession(user.id);
  return user;
}
export async function profileApi(
  request: Request,
  action: string | undefined,
  user: PublicUser,
) {
  if (!action && request.method === "GET") return user;
  if (!action && request.method === "PATCH") {
    const data = await input(
      request,
      z.object({
        fullName: name,
        phone: z.string().trim().max(25).nullable(),
        avatarUrl: z
          .string()
          .url("Đường dẫn ảnh chưa hợp lệ.")
          .refine(
            (s) => /^https?:\/\//i.test(s),
            "Dùng đường dẫn HTTP hoặc HTTPS.",
          )
          .nullable(),
      }),
    );
    return db.user.update({ where: { id: user.id }, data, select: publicUser });
  }
  if (action === "password" && request.method === "PATCH") {
    const data = await input(
      request,
      z.object({
        current: z.string().min(1, "Nhập mật khẩu hiện tại."),
        password,
      }),
    );
    const existing = await db.user.findUniqueOrThrow({
      where: { id: user.id },
      select: { passwordHash: true },
    });
    if (!(await compare(data.current, existing.passwordHash)))
      fail(400, "BAD_PASSWORD", "Mật khẩu hiện tại chưa đúng.");
    await db.user.update({
      where: { id: user.id },
      data: { passwordHash: await hash(data.password, 10) },
    });
    return { success: true };
  }
  return fail(405, "METHOD", "Phương thức chưa được hỗ trợ.");
}
