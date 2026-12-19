import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { access, mkdir, readdir } from "node:fs/promises";
import { resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { chromium, expect, type Browser, type Page } from "@playwright/test";

const port = Number(process.env.FINTRACK_SCREENSHOT_PORT ?? 3417);
const baseURL = "http://127.0.0.1:" + port;
const output = resolve("docs/screenshots");
const viewports = {
  desktop: { width: 1440, height: 900 },
  mobile: { width: 390, height: 844 },
};
const userPages = [
  ["/dashboard", "03-tong-quan"],
  ["/transactions", "04-giao-dich"],
  ["/budgets", "06-ngan-sach"],
  ["/goals", "07-muc-tieu"],
  ["/reports", "08-bao-cao"],
  ["/notifications", "09-thong-bao"],
  ["/profile", "13-ho-so"],
];
const adminPages = [
  ["/admin", "10-quan-tri"],
  ["/admin/users", "11-nguoi-dung"],
  ["/admin/categories", "12-danh-muc"],
];
const app = spawn(
  process.execPath,
  [
    resolve("node_modules/next/dist/bin/next"),
    process.env.FINTRACK_SCREENSHOT_DEV === "true" ||
    !existsSync(".next/BUILD_ID")
      ? "dev"
      : "start",
    "--hostname",
    "127.0.0.1",
    "--port",
    String(port),
  ],
  { stdio: "inherit" },
);

async function ready() {
  for (let attempt = 0; attempt < 120; attempt++) {
    if (app.exitCode !== null)
      throw new Error("Ứng dụng đã dừng trước khi sẵn sàng.");
    try {
      if ((await fetch(baseURL)).ok) return;
    } catch {
      /* Máy chủ đang khởi động. */
    }
    await delay(750);
  }
  throw new Error("Ứng dụng chưa sẵn sàng tại " + baseURL);
}
async function launch() {
  const executablePath = process.env.PLAYWRIGHT_EXECUTABLE_PATH;
  if (executablePath) return chromium.launch({ executablePath });
  if (process.platform === "win32") {
    for (const path of [
      "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
      "C:/Program Files/Google/Chrome/Application/chrome.exe",
    ]) {
      try {
        await access(path);
      } catch {
        continue;
      }
      return chromium.launch({ executablePath: path });
    }
  }
  const cache = resolve("node_modules/.fintrack-browsers");
  const directories = await readdir(cache).catch(() => []);
  const shell = directories.find((name) =>
    name.startsWith("chromium_headless_shell-"),
  );
  if (shell && process.platform === "win32") {
    const binary = resolve(
      cache,
      shell,
      "chrome-headless-shell-win64/chrome-headless-shell.exe",
    );
    if (
      await access(binary).then(
        () => true,
        () => false,
      )
    )
      return chromium.launch({ executablePath: binary });
  }
  return chromium.launch();
}
async function capture(
  page: Page,
  name: string,
  device: string,
  route?: string,
) {
  if (route) {
    const response = await page.goto(route);
    if (!response?.ok() || new URL(page.url()).pathname !== route)
      throw new Error("Không mở được " + route);
  }
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.getByText("Không tải được dữ liệu")).toHaveCount(0);
  await expect(page.locator(".skeleton-layout")).toHaveCount(0, {
    timeout: 20000,
  });
  await expect(page.getByText("Không tải được dữ liệu")).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1250);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth + 1,
  );
  if (overflow)
    throw new Error(
      "Bố cục tràn chiều ngang tại " + page.url() + " (" + device + ")",
    );
  await page.screenshot({
    path: resolve(output, name + "-" + device + ".png"),
    fullPage: process.env.FINTRACK_SCREENSHOT_FULL_PAGE === "true",
    animations: "disabled",
  });
  console.log(device + " / " + name);
}
async function checkApi(page: Page, path: string) {
  const response = await page.request.get("/api/" + path);
  if (!response.ok())
    throw new Error(
      path + " trả về " + response.status() + ": " + (await response.text()),
    );
  return (await response.json()).data;
}
async function run() {
  await mkdir(output, { recursive: true });
  await ready();
  const browser: Browser = await launch();
  try {
    for (const [device, viewport] of Object.entries(viewports)) {
      const user = await browser.newContext({
        baseURL,
        viewport,
        locale: "vi-VN",
        colorScheme: "light",
      });
      const page = await user.newPage();
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await capture(page, "01-trang-chu", device, "/");
      await capture(page, "15-dang-ky", device, "/register");
      await capture(page, "02-dang-nhap", device, "/login");
      await page
        .getByRole("button", { name: "Dùng thử với tài khoản Người dùng" })
        .click();
      await page.waitForURL("**/dashboard");
      const dashboard = await checkApi(page, "dashboard");
      if (
        !dashboard.current.income ||
        !dashboard.categories.length ||
        !dashboard.goals.length ||
        dashboard.bars.length !== 6
      )
        throw new Error("Dashboard demo thiếu dữ liệu.");
      const forbidden = await page.request.get("/api/admin/users");
      if (forbidden.status() !== 403)
        throw new Error("Quyền quản trị chưa được chặn.");
      await page.goto("/admin");
      await page.waitForURL("**/dashboard");
      for (const [route, name] of userPages) {
        await capture(page, name, device, route);
        if (route === "/transactions") {
          await page
            .getByRole("button", { name: "Thêm giao dịch nhanh" })
            .click();
          await expect(page.getByRole("dialog")).toBeVisible();
          await capture(page, "05-modal-giao-dich", device);
          await page.keyboard.press("Escape");
        }
      }
      await page.goto("/dashboard");
      await page.getByRole("button", { name: "Đổi chế độ sáng tối" }).click();
      await expect(page.locator("html")).toHaveClass(/dark/);
      await capture(page, "14-tong-quan-toi", device);
      if (device === "mobile") {
        await page.setViewportSize({ width: 360, height: 800 });
        for (const [route] of userPages) {
          await page.goto(route);
          await expect(page.locator(".skeleton-layout")).toHaveCount(0);
          if (
            await page.evaluate(
              () =>
                document.documentElement.scrollWidth > window.innerWidth + 1,
            )
          )
            throw new Error("Bố cục tràn tại 360px: " + route);
        }
      }
      if (errors.length) throw new Error(errors.join("\n"));
      await user.close();
      const admin = await browser.newContext({
        baseURL,
        viewport,
        locale: "vi-VN",
      });
      const adminPage = await admin.newPage();
      adminPage.on("pageerror", (error) => errors.push(error.message));
      await adminPage.goto("/login");
      await adminPage
        .getByRole("button", { name: "Dùng thử với tài khoản Quản trị" })
        .click();
      await adminPage.waitForURL("**/admin");
      const overview = await checkApi(adminPage, "admin/overview");
      if (
        overview.users < 17 ||
        !overview.transactionCount ||
        !overview.registrations.some(
          (point: { count: number }) => point.count > 0,
        )
      )
        throw new Error("Trang quản trị thiếu dữ liệu demo.");
      for (const [route, name] of adminPages)
        await capture(adminPage, name, device, route);
      if (errors.length) throw new Error(errors.join("\n"));
      await admin.close();
    }
  } finally {
    await browser.close();
  }
}
run()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => app.kill());
