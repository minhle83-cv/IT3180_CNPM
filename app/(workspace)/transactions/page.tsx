import { Transactions } from "@/components/transactions";
export const metadata = { title: "Giao dịch" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  return (
    <Transactions
      key={q ?? ""}
      initialSearch={typeof q === "string" ? q.slice(0, 200) : ""}
    />
  );
}
