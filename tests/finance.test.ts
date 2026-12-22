import { describe, expect, it } from "vitest";
import {
  budgetProgress,
  day,
  delta,
  goalBalance,
  matchesQuery,
  totals,
} from "../lib/finance";
import { dateSeries } from "../lib/stats";
import { textMatcher } from "../lib/validation";

describe("Ngân sách", () => {
  it.each([
    [79, "good", []],
    [80, "warning", [80]],
    [99, "warning", [80]],
    [100, "danger", [80, 100]],
    [125, "danger", [80, 100]],
  ])("xử lý mức chi %i%%", (spent, status, thresholds) => {
    expect(budgetProgress(spent, 100)).toMatchObject({
      status,
      thresholds,
      remaining: 100 - spent,
    });
  });
});
describe("Thống kê", () => {
  it("tính tổng và so sánh tháng", () => {
    expect(
      totals([
        { type: "INCOME", amount: 150000 },
        { type: "EXPENSE", amount: 21000 },
        { type: "EXPENSE", amount: 4000 },
      ]),
    ).toEqual({ income: 150000, expense: 25000, balance: 125000 });
    expect(delta(25000, 20000)).toBe(25);
    expect(delta(100, 0)).toBeNull();
  });
  it("gom tuần qua ranh giới tháng và dùng ngày Việt Nam", () => {
    expect(dateSeries("2026-12-31", "2027-01-05", "week")).toEqual([
      "2026-12-28",
      "2027-01-04",
    ]);
    expect(day("2026-12-31T18:00:00Z")).toBe("2027-01-01");
  });
});
describe("Tìm kiếm", () => {
  it("không phân biệt hoa thường với chữ có dấu và coi ký tự đặc biệt là chữ", () => {
    expect(textMatcher("đỗ")("Đỗ Quang Hưng")).toBe(true);
    expect(textMatcher("ĐỖ QUANG")("Đỗ Quang Hưng")).toBe(true);
    expect(textMatcher("CÀ PHÊ")("Cà phê sáng")).toBe(true);
    expect(textMatcher("cà phê".normalize("NFD"))("Cà phê")).toBe(true);
    expect(textMatcher("a.b")("axb")).toBe(false);
    expect(textMatcher("(")("Quà (sinh nhật)")).toBe(true);
  });
});
describe("Mục tiêu", () => {
  it("chặn rút vượt số dư và cho phép rút hết", () => {
    expect(goalBalance(100000, -100001)).toBeNull();
    expect(goalBalance(100000, -100000)).toBe(0);
    expect(goalBalance(100000, 50000)).toBe(150000);
  });
});
describe("Tìm kiếm tiếng Việt", () => {
  it("không phân biệt chữ hoa chữ thường có dấu và chuẩn hóa Unicode", () => {
    expect(matchesQuery("Bữa trưa QA", "BỮA TRƯA QA")).toBe(true);
    expect(matchesQuery("Bữa trưa QA", "bữa trưa")).toBe(true);
    expect(matchesQuery("Nguyễn Minh Anh", "NGUYỄN")).toBe(true);
    expect(matchesQuery("Nguyễn Minh Anh", "nguyễn")).toBe(true);
    expect(matchesQuery("Đồ dùng cá nhân", "đồ dùng")).toBe(true);
    expect(matchesQuery("Bu\u031b\u0303a tru\u031ba", "BỮA TRƯA")).toBe(true);
    expect(matchesQuery("Bữa trưa QA", "Ăn tối")).toBe(false);
    expect(matchesQuery(null, "BỮA")).toBe(false);
    expect(matchesQuery(undefined, "BỮA")).toBe(false);
  });
});
