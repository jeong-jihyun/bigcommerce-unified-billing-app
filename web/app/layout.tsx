import type { Metadata, Viewport } from "next";
import { cookies, headers } from "next/headers";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";
import { AppProvider } from "@/components/app-provider";
import { Shell } from "@/components/shell";
import { LANG_COOKIE, pickLang } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Catalog Check",
  description: "Find missing and mismatched product data in your BigCommerce catalog, and fix only what you approve.",
  robots: { index: false },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#ffffff" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = pickLang((await cookies()).get(LANG_COOKIE)?.value, (await headers()).get("accept-language"));
  return (
    <html lang={lang}>
      <body>
        <AppProvider initialLang={lang}>
          <Shell>{children}</Shell>
        </AppProvider>
      </body>
    </html>
  );
}
