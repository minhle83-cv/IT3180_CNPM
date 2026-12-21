import { Landing } from "@/components/public";
import { getUser } from "@/lib/server";
import { redirect } from "next/navigation";
export default async function Page() {
  const user = await getUser();
  if (user) redirect(user.role === "ADMIN" ? "/admin" : "/dashboard");
  return <Landing />;
}
