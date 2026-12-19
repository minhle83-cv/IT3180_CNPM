import { redirect } from "next/navigation";
import { Shell } from "@/components/shell";
import { getUser } from "@/lib/server";
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getUser();
  if (!user) redirect("/login");
  return <Shell user={user}>{children}</Shell>;
}
