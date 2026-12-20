import { vietnamDateKey } from "./time";
export const vnd = (amount: number) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(
    amount,
  );
export const number = (value: number) =>
  new Intl.NumberFormat("vi-VN").format(value);
export const day = (value: Date | string = new Date()) =>
  vietnamDateKey(new Date(value));
export const month = (value: Date | string = new Date()) =>
  day(value).slice(0, 7);
export const dateLabel = (value: Date | string) =>
  day(value).split("-").reverse().join("/");
export const dateStart = (key: string) => new Date(key + "T00:00:00+07:00");
export const dateEnd = (key: string) => new Date(key + "T23:59:59.999+07:00");
export function shiftMonth(key: string, offset: number) {
  const [year, m] = key.split("-").map(Number);
  return new Date(Date.UTC(year, m - 1 + offset, 1)).toISOString().slice(0, 7);
}
export const monthRange = (key: string) => ({
  gte: dateStart(key + "-01"),
  lt: dateStart(shiftMonth(key, 1) + "-01"),
});
export const daysInMonth = (key: string) =>
  new Date(
    Date.UTC(Number(key.slice(0, 4)), Number(key.slice(5)), 0),
  ).getUTCDate();
export function budgetProgress(spent: number, limit: number) {
  const percent = (spent * 100) / limit;
  const thresholds = percent >= 100 ? [80, 100] : percent >= 80 ? [80] : [];
  return {
    percent,
    thresholds,
    status: percent >= 100 ? "danger" : percent >= 80 ? "warning" : "good",
    remaining: limit - spent,
  };
}
export function totals(rows: { type: string; amount: number }[]) {
  const income = rows
    .filter((row) => row.type === "INCOME")
    .reduce((sum, row) => sum + row.amount, 0);
  const expense = rows
    .filter((row) => row.type === "EXPENSE")
    .reduce((sum, row) => sum + row.amount, 0);
  return { income, expense, balance: income - expense };
}
export const goalBalance = (balance: number, change: number) =>
  balance + change < 0 ? null : balance + change;
export const delta = (current: number, previous: number) =>
  previous === 0 ? null : ((current - previous) / Math.abs(previous)) * 100;
export const normalizeSearch = (value: string) =>
  value.normalize("NFC").trim().toLocaleLowerCase("vi-VN");
export const matchesQuery = (
  value: string | null | undefined,
  query: string,
) => {
  const needle = normalizeSearch(query);
  return !needle || (value ? normalizeSearch(value).includes(needle) : false);
};
export const palette = [
  "#0d9488",
  "#f97362",
  "#8b5cf6",
  "#e3a018",
  "#3684e5",
  "#e155a2",
  "#12a66b",
  "#667892",
  "#5970dc",
];
