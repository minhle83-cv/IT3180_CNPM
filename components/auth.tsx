"use client";
import { ArrowRight, Eye, EyeOff, Shield, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { email, name, password } from "@/lib/validation";
import { Preview } from "./public";
import { api, Brand, errorToast, ThemeToggle } from "./ui";
import type { UserView } from "./types";

export function Auth({ register, demo }: { register: boolean; demo: boolean }) {
  const router = useRouter();
  const client = useQueryClient();
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState("");
  const schema = z.object({
    email,
    password: register ? password : z.string().min(1, "Nhập mật khẩu."),
    fullName: register ? name : z.string(),
  });
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "", fullName: "" },
  });
  async function submit(action: string, values: object, indicator: string) {
    setBusy(indicator);
    try {
      const user = await api<UserView>("auth/" + action, "POST", values);
      client.clear();
      toast.success(
        register
          ? "Tạo tài khoản thành công."
          : "Chào mừng, " + user.fullName + "!",
      );
      router.replace(user.role === "ADMIN" ? "/admin" : "/dashboard");
      router.refresh();
    } catch (error) {
      errorToast(error);
    } finally {
      setBusy("");
    }
  }
  return (
    <main className="auth-layout">
      <div className="auth-main">
        <header>
          <Brand />
          <ThemeToggle />
        </header>
        <div className="auth-form-wrap">
          <h1>{register ? "Tạo tài khoản" : "Chào mừng trở lại"}</h1>
          <p className="muted">
            {register
              ? "Bắt đầu lên kế hoạch cho các khoản thu chi."
              : "Đăng nhập để theo dõi tài chính của bạn."}
          </p>
          <form
            className="form-stack"
            onSubmit={form.handleSubmit((values) =>
              submit(register ? "register" : "login", values, "form"),
            )}
          >
            {register && (
              <label>
                Họ và tên
                <input
                  autoComplete="name"
                  placeholder="Nguyễn Minh Anh"
                  {...form.register("fullName")}
                />
                <small className="field-error">
                  {form.formState.errors.fullName?.message}
                </small>
              </label>
            )}
            <label>
              Email
              <input
                type="email"
                autoComplete="email"
                placeholder="ban@vidu.vn"
                {...form.register("email")}
              />
              <small className="field-error">
                {form.formState.errors.email?.message}
              </small>
            </label>
            <label>
              Mật khẩu
              <span className="password-wrap">
                <input
                  autoComplete={register ? "new-password" : "current-password"}
                  type={show ? "text" : "password"}
                  placeholder={register ? "Ít nhất 8 ký tự" : "Nhập mật khẩu"}
                  {...form.register("password")}
                />
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={show ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  onClick={() => setShow(!show)}
                >
                  {show ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </span>
              <small className="field-error">
                {form.formState.errors.password?.message}
              </small>
            </label>
            <button className="btn primary" disabled={!!busy}>
              {busy === "form"
                ? "Đang xử lý…"
                : register
                  ? "Đăng ký"
                  : "Đăng nhập"}{" "}
              <ArrowRight size={17} />
            </button>
          </form>
          {!register && demo && (
            <div className="demo-area">
              <p>
                <span /> Đăng nhập nhanh <span />
              </p>
              <button
                className="btn secondary"
                disabled={!!busy}
                onClick={() => submit("demo", { account: "user" }, "user")}
              >
                <UserRound size={17} />
                {busy === "user"
                  ? "Đang đăng nhập…"
                  : "Dùng thử với tài khoản Người dùng"}
              </button>
              <button
                className="btn secondary"
                disabled={!!busy}
                onClick={() => submit("demo", { account: "admin" }, "admin")}
              >
                <Shield size={17} />
                {busy === "admin"
                  ? "Đang đăng nhập…"
                  : "Dùng thử với tài khoản Quản trị"}
              </button>
            </div>
          )}
          <p className="auth-switch">
            {register ? "Đã có tài khoản?" : "Chưa có tài khoản?"}{" "}
            <Link href={register ? "/login" : "/register"}>
              {register ? "Đăng nhập" : "Đăng ký"}
            </Link>
          </p>
        </div>
      </div>
      <aside className="auth-visual">
        <div>
          <h2>
            Biết tiền đi đâu.
            <br />
            An tâm với kế hoạch.
          </h2>
          <p>
            Theo dõi thu chi và tiến độ tiết kiệm trong cùng một bảng điều
            khiển.
          </p>
          <Preview compact />
        </div>
      </aside>
    </main>
  );
}
