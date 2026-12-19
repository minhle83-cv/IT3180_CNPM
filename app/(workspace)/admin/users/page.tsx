import { AdminUsers } from "@/components/admin";
import { getUser } from "@/lib/server";
import { redirect } from "next/navigation";
export const metadata = { title: "Quản lý người dùng" };
export default async function Page() {
  const user = await getUser();
  if (!user) redirect("/login");
  return <AdminUsers actor={user.id} />;
}
