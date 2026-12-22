import { z } from "zod";
import { daysInMonth } from "./finance";
export const kind = z.enum(["INCOME", "EXPENSE"]);
export const role = z.enum(["USER", "ADMIN"]);
export const name = z
  .string()
  .trim()
  .min(2, "Vui lòng nhập tên ít nhất 2 ký tự.")
  .max(80, "Tên quá dài.");
export const email = z
  .string()
  .trim()
  .email("Email chưa hợp lệ.")
  .max(150)
  .transform((value) => value.toLowerCase());
export const password = z
  .string()
  .min(8, "Mật khẩu cần ít nhất 8 ký tự.")
  .refine(
    (value) => new TextEncoder().encode(value).length <= 72,
    "Mật khẩu quá dài.",
  );
export const money = z
  .number({ invalid_type_error: "Vui lòng nhập số tiền." })
  .int("Số tiền phải là số nguyên.")
  .positive("Số tiền phải lớn hơn 0.")
  .max(2147483647, "Số tiền quá lớn.");
export const monthKey = z
  .string()
  .regex(/^20\d{2}-(0[1-9]|1[0-2])$/, "Tháng chưa hợp lệ.");
export const dateKey = z
  .string()
  .regex(/^20\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, "Ngày chưa hợp lệ.")
  .refine(
    (value) => Number(value.slice(-2)) <= daysInMonth(value.slice(0, 7)),
    "Ngày chưa hợp lệ.",
  );
export const note = z
  .string()
  .trim()
  .max(400, "Ghi chú tối đa 400 ký tự.")
  .optional()
  .nullable();
export const appearance = {
  icon: z
    .string()
    .regex(/^[A-Za-z0-9]+$/)
    .max(30),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
};
export const transactionInput = z.object({
  categoryId: z.string().min(1, "Chọn danh mục."),
  type: kind,
  amount: money,
  note,
  date: dateKey,
});
export const goalInput = z.object({
  name,
  targetAmount: money,
  deadline: dateKey.nullable(),
  ...appearance,
});
// SQLite's LIKE ignores case only for ASCII, so Vietnamese text is matched in JS.
export function textMatcher(q: string) {
  const literal = q.normalize().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const search = new RegExp(literal, "iu");
  return (text: string) => search.test(text.normalize());
}
export const pagination = z.object({
  page: z.coerce.number().int().min(1).default(1),
  size: z.coerce.number().int().min(1).max(100).default(12),
});
