import { Prisma } from "@prisma/client";
import { cookies } from "next/headers";
import { jwtVerify, SignJWT } from "jose";
import { z } from "zod";
import { db } from "./db";

export const publicUser = {
  id: true,
  email: true,
  fullName: true,
  phone: true,
  avatarUrl: true,
  role: true,
  isActive: true,
  createdAt: true,
  lastLoginAt: true,
} satisfies Prisma.UserSelect;
export type PublicUser = Prisma.UserGetPayload<{ select: typeof publicUser }>;
const cookieName = "fintrack_session";
function key() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32)
    throw new Error("JWT_SECRET phải có ít nhất 32 ký tự.");
  return new TextEncoder().encode(secret);
}
export async function getUser() {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token) return null;
  let subject: string | undefined;
  try {
    subject = (await jwtVerify(token, key(), { algorithms: ["HS256"] })).payload
      .sub;
  } catch {
    return null;
  }
  if (!subject) return null;
  return db.user.findFirst({
    where: { id: subject, isActive: true },
    select: publicUser,
  });
}
export async function startSession(id: string) {
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(id)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(key());
  (await cookies()).set(cookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 604800,
    secure: process.env.COOKIE_SECURE === "true",
  });
}
export async function endSession() {
  (await cookies()).delete(cookieName);
}
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}
export function fail(status: number, code: string, message: string): never {
  throw new ApiError(status, code, message);
}
export function missing(message = "Không tìm thấy dữ liệu."): never {
  return fail(404, "NOT_FOUND", message);
}
export async function input<T>(request: Request, schema: z.ZodType<T>) {
  const value = await request
    .json()
    .catch(() => fail(400, "INVALID_JSON", "Dữ liệu JSON không hợp lệ."));
  return schema.parse(value);
}
export async function respond(action: () => Promise<unknown>, status = 200) {
  try {
    const result = await action();
    return result instanceof Response
      ? result
      : Response.json({ data: result }, { status });
  } catch (error) {
    if (error instanceof z.ZodError)
      return Response.json(
        {
          error: {
            code: "INVALID_INPUT",
            message: error.issues[0]?.message ?? "Dữ liệu chưa hợp lệ.",
          },
        },
        { status: 400 },
      );
    if (error instanceof ApiError)
      return Response.json(
        { error: { code: error.code, message: error.message } },
        { status: error.status },
      );
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002")
        return Response.json(
          { error: { code: "CONFLICT", message: "Thông tin này đã tồn tại." } },
          { status: 409 },
        );
      if (error.code === "P2025")
        return Response.json(
          { error: { code: "NOT_FOUND", message: "Không tìm thấy dữ liệu." } },
          { status: 404 },
        );
      if (error.code === "P2034")
        return Response.json(
          {
            error: {
              code: "CONFLICT",
              message: "Dữ liệu vừa thay đổi. Vui lòng thử lại.",
            },
          },
          { status: 409 },
        );
    }
    console.error(error);
    return Response.json(
      {
        error: {
          code: "SERVER_ERROR",
          message: "Có lỗi xảy ra. Vui lòng thử lại.",
        },
      },
      { status: 500 },
    );
  }
}
