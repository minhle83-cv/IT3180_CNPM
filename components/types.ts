export type Category = {
  id: string;
  name: string;
  type: "INCOME" | "EXPENSE";
  icon: string;
  color: string;
  isActive: boolean;
};
export type Tx = {
  id: string;
  categoryId: string;
  type: Category["type"];
  amount: number;
  note: string | null;
  date: string;
  category: Category;
};
export type Budget = {
  id: string;
  month: string;
  categoryId: string | null;
  category: Category | null;
  limitAmount: number;
  spent: number;
  remaining: number;
  forecast: number;
  percent: number;
  status: string;
};
export type Contribution = {
  id: string;
  amount: number;
  note: string | null;
  date: string;
};
export type Goal = {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline: string | null;
  icon: string;
  color: string;
  status: "ACTIVE" | "COMPLETED";
  contributions?: Contribution[];
};
export type Notice = {
  id: string;
  title: string;
  message: string;
  type: string;
  dedupeKey?: string;
  isRead: boolean;
  createdAt: string;
};
export type Totals = { income: number; expense: number; balance: number };
export type Series = Totals & { key: string };
export type Breakdown = {
  category: Category;
  type: Category["type"];
  amount: number;
  count: number;
};
export type Paged<T> = {
  items: T[];
  page: number;
  size: number;
  total: number;
};
export type UserView = {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  avatarUrl: string | null;
  role: "USER" | "ADMIN";
  isActive: boolean;
  createdAt: string | Date;
  lastLoginAt: string | Date | null;
};
