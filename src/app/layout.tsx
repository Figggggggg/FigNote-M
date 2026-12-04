import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "Multica 记事本 Demo",
  description: "基于 Next.js App Router 与 HeroUI v3 的 Web 端记事本 Demo",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN" className="h-full" data-theme="light">
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased">
        {children}
      </body>
    </html>
  );
}
