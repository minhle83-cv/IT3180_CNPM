import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "./globals.css";
import { Providers } from "@/components/providers";
export const metadata: Metadata = {
  title: { default: "FinTrack — Tài chính cá nhân", template: "%s | FinTrack" },
  description:
    "Theo dõi chi tiêu, kiểm soát ngân sách và tiết kiệm cùng FinTrack.",
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
