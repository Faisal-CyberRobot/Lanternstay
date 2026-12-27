import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/instrument-sans";
import "./globals.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Providers } from "@/components/layout/Providers";
import { currentUser } from "@/server/session";

export const metadata: Metadata = { title: { default: "Lanternstay", template: "%s | Lanternstay" }, description: "Book a small, hand-picked set of city hotels. A demo project." };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const user = await currentUser();
  return (
    <html lang="en">
      <body style={{ minHeight: "100dvh", display: "flex", flexDirection: "column" }}>
        <Providers>
          <a href="#main" className="sr-only focus:not-sr-only btn">Skip to content</a>
          <Header firstName={user?.firstName ?? null} />
          <main id="main" tabIndex={-1}>{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
