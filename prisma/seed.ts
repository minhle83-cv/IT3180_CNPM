import "dotenv/config";
import { hash } from "bcryptjs";
import { db } from "../lib/db";
import { demoAccounts } from "../lib/demo";
import {
  budgetProgress,
  dateStart,
  day,
  daysInMonth,
  month,
  palette,
  shiftMonth,
  vnd,
} from "../lib/finance";

const incomes = [
  ["Lương", "Wallet", "Lương tháng"],
  ["Thưởng", "Gift", "Thưởng dự án"],
  ["Đầu tư", "TrendingUp", "Cổ tức"],
  ["Làm thêm", "Briefcase", "Thiết kế freelance"],
  ["Khác", "CirclePlus", "Hoàn tiền"],
];
const expenses = [
  [
    "Ăn uống",
    "Utensils",
    "Cơm trưa",
    "Cà phê",
    "Siêu thị cuối tuần",
    "Ăn tối cùng bạn",
    "Mua thực phẩm",
  ],
  [
    "Mua sắm",
    "ShoppingBag",
    "Mua áo sơ mi",
    "Đồ dùng cá nhân",
    "Đặt hàng online",
  ],
  [
    "Học tập",
    "GraduationCap",
    "Học phí khóa tiếng Anh",
    "Mua sách chuyên ngành",
  ],
  ["Đi lại", "Car", "Grab đi học", "Đổ xăng", "Vé gửi xe"],
  ["Giải trí", "Gamepad2", "Vé xem phim", "Spotify", "Cuối tuần với bạn"],
  ["Nhà ở", "House", "Tiền trọ"],
  ["Sức khỏe", "HeartPulse", "Khám răng", "Mua vitamin"],
  ["Hóa đơn", "Receipt", "Tiền điện nước", "Internet tháng"],
  ["Khác", "Ellipsis", "Quà sinh nhật", "Chi phí phát sinh"],
];
const names = [
  "Trần Minh Anh",
  "Lê Quốc Bảo",
  "Phạm Thu Trang",
  "Nguyễn Đức Huy",
  "Vũ Ngọc Mai",
  "Đỗ Quang Hưng",
  "Bùi Khánh Linh",
  "Hoàng Anh Tuấn",
  "Ngô Thanh Tâm",
  "Huỳnh Minh Châu",
  "Võ Gia Hân",
  "Đặng Thiên Phúc",
  "Phan Hà My",
  "Trương Nhật Nam",
  "Đinh Bảo Ngọc",
  "Hồ Minh Khang",
  "Mai Hải Yến",
  "Lý Hoàng Long",
];
let randomState = 68219;
function random() {
  randomState = (randomState * 16807) % 2147483647;
  return randomState / 2147483647;
}
const pick = (max: number) => Math.floor(random() * max);
const round = (amount: number) => Math.round(amount / 1000) * 1000;
const current = month();
const today = Number(day().slice(-2));
const baseAmounts = [
  390000, 365000, 610000, 89000, 145000, 2900000, 180000, 340000, 125000,
];
const dateAt = (key: string, d: number) =>
  new Date(
    dateStart(key + "-" + String(d).padStart(2, "0")).getTime() + 9 * 3600000,
  );

async function main() {
  const byType = await Promise.all(
    (
      [
        ["INCOME", incomes],
        ["EXPENSE", expenses],
      ] as const
    ).map(async ([type, entries]) =>
      Promise.all(
        entries.map(([name, icon], i) => {
          const color =
            palette[(i + (type === "INCOME" ? 3 : 0)) % palette.length];
          return db.category.upsert({
            where: { name_type: { name, type } },
            create: { name, type, icon, color },
            update: { icon, color, isActive: true },
          });
        }),
      ),
    ),
  );
  const [incomeCategories, expenseCategories] = byType;
  const demoHash = await hash(demoAccounts.user.password, 10);
  const adminHash = await hash(demoAccounts.admin.password, 10);
  await db.user.upsert({
    where: { email: demoAccounts.admin.email },
    create: {
      email: demoAccounts.admin.email,
      passwordHash: adminHash,
      fullName: "Nguyễn Thanh Hà",
      role: "ADMIN",
    },
    update: { passwordHash: adminHash, isActive: true, role: "ADMIN" },
  });
  await db.user.deleteMany({
    where: {
      email: {
        in: [
          demoAccounts.user.email,
          ...names.map((_, i) => "mau-" + (i + 1) + "@fintrack.local"),
        ],
      },
    },
  });
  const demo = await db.user.create({
    data: {
      email: demoAccounts.user.email,
      passwordHash: demoHash,
      fullName: "Nguyễn Minh Anh",
      phone: "0901234567",
      createdAt: dateAt(shiftMonth(current, -5), 1),
    },
  });
  for (let offset = -5; offset <= 0; offset++) {
    const key = shiftMonth(current, offset);
    const last = offset === 0 ? today : daysInMonth(key);
    const factor = [0.77, 1.08, 0.88, 1.18, 0.96, 1.02][offset + 5];
    const add = (
      type: "INCOME" | "EXPENSE",
      categoryId: string,
      amount: number,
      note: string,
      d: number,
    ) => ({
      userId: demo.id,
      type,
      categoryId,
      amount,
      note,
      date: dateAt(key, d),
    });
    const data = [
      add(
        "INCOME",
        incomeCategories[0].id,
        18400000,
        "Lương tháng " + Number(key.slice(5)),
        1,
      ),
    ];
    for (let i = 1; i < 5; i++)
      data.push(
        add(
          "INCOME",
          incomeCategories[i].id,
          round(240000 + random() * 1950000),
          incomes[i][2],
          1 + pick(last),
        ),
      );
    const distribution = [0, 0, 0, 0, 0, 1, 3, 3, 4, 6, 7, 8, 2];
    for (let i = 0; i < 46; i++) {
      const index = i < 9 ? i : distribution[pick(distribution.length)];
      if (index === 5 && i >= 9) continue;
      const [, , ...notes] = expenses[index];
      const amount = round(
        baseAmounts[index] *
          factor *
          (index === 5 ? 1 : 0.35 + random() * 1.25),
      );
      data.push(
        add(
          "EXPENSE",
          expenseCategories[index].id,
          amount,
          notes[pick(notes.length)],
          index === 5 ? 1 : 1 + pick(last),
        ),
      );
    }
    await db.transaction.createMany({ data });
    if (offset >= -1) {
      const spend = (categoryId?: string) =>
        data
          .filter(
            (x) =>
              x.type === "EXPENSE" &&
              (!categoryId || x.categoryId === categoryId),
          )
          .reduce((sum, x) => sum + x.amount, 0);
      const options = [
        { categoryId: null, ratio: 0.59 },
        ...[0, 1, 2, 3, 4, 7].map((i, j) => ({
          categoryId: expenseCategories[i].id,
          ratio: [0.63, 0.85, 1.1, 0.42, 0.56, 0.62][j],
        })),
      ];
      for (const [index, option] of options.entries()) {
        const spent = spend(option.categoryId ?? undefined);
        const limitAmount = Math.max(1000, round(spent / option.ratio));
        const budget = await db.budget.create({
          data: {
            userId: demo.id,
            month: key,
            categoryId: option.categoryId,
            limitAmount,
          },
        });
        if (offset === 0)
          for (const threshold of budgetProgress(spent, limitAmount)
            .thresholds) {
            const label =
              expenseCategories.find((c) => c.id === option.categoryId)?.name ??
              "Ngân sách tổng";
            await db.notification.create({
              data: {
                userId: demo.id,
                type: "BUDGET",
                title:
                  threshold === 100
                    ? "Đã chạm hạn mức ngân sách"
                    : "Sắp chạm hạn mức ngân sách",
                message:
                  label +
                  " đã chi " +
                  vnd(spent) +
                  " trên hạn mức " +
                  vnd(limitAmount) +
                  ".",
                dedupeKey:
                  key + ":" + (budget.categoryId ?? "total") + ":" + threshold,
                isRead: index > 2 && threshold === 80,
              },
            });
          }
      }
    }
  }
  const goals = [
    {
      name: "Mua laptop mới",
      targetAmount: 25000000,
      currentAmount: 15000000,
      icon: "Laptop",
      color: "#0d9488",
      offset: 4,
    },
    {
      name: "Du lịch Đà Lạt",
      targetAmount: 8000000,
      currentAmount: 2000000,
      icon: "Plane",
      color: "#8b5cf6",
      offset: 2,
    },
    {
      name: "Quỹ khẩn cấp",
      targetAmount: 30000000,
      currentAmount: 27000000,
      icon: "Shield",
      color: "#e3a018",
      offset: 5,
    },
  ];
  for (const { offset, ...goal } of goals) {
    const first = round(goal.currentAmount * 0.45);
    await db.savingGoal.create({
      data: {
        ...goal,
        userId: demo.id,
        deadline: dateAt(shiftMonth(current, offset), 20),
        contributions: {
          create: [
            {
              userId: demo.id,
              amount: first,
              note: "Khoản tiết kiệm ban đầu",
              date: dateAt(shiftMonth(current, -1), 14),
            },
            {
              userId: demo.id,
              amount: goal.currentAmount - first,
              note: "Trích từ lương tháng",
              date: dateAt(current, Math.min(today, 5)),
            },
          ],
        },
      },
    });
  }
  for (const [index, fullName] of names.entries()) {
    const offset = -5 + Math.floor(index / 3);
    const key = shiftMonth(current, offset);
    const initialDay = 1 + pick(offset === 0 ? today : 19);
    const user = await db.user.create({
      data: {
        fullName,
        email: "mau-" + (index + 1) + "@fintrack.local",
        passwordHash: demoHash,
        isActive: index % 7 !== 1,
        createdAt: dateAt(key, initialDay),
      },
    });
    for (let m = offset; m <= 0; m++) {
      const key = shiftMonth(current, m);
      const maxDay = m === 0 ? today : daysInMonth(key);
      const firstDay = m === offset ? initialDay : 1;
      await db.transaction.createMany({
        data: Array.from({ length: 5 + pick(8) }, (_, i) => {
          const category =
            i === 0
              ? incomeCategories[0]
              : expenseCategories[pick(expenseCategories.length)];
          return {
            userId: user.id,
            categoryId: category.id,
            type: category.type,
            amount:
              i === 0
                ? round(8000000 + random() * 14000000)
                : round(50000 + random() * 760000),
            note: i === 0 ? "Lương tháng" : "Chi phí sinh hoạt",
            date: dateAt(key, firstDay + pick(maxDay - firstDay + 1)),
          };
        }),
      });
    }
  }
  console.log("Đã tạo dữ liệu demo FinTrack.");
}
main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
