import { Auth } from "@/components/auth";
import { getUser } from "@/lib/server";
import { redirect } from "next/navigation";
export const metadata = { title: "Đăng nhập" };
export default async function Page() {
  const user = await getUser();
  if (user) redirect(user.role === "ADMIN" ? "/admin" : "/dashboard");
  return (
    <Auth register={false} demo={process.env.DEMO_LOGIN_ENABLED === "true"} />
  );
}
