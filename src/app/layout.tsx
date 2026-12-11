import type { Metadata, Viewport } from "next";
import { Manrope } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

// v2 mockup: Manrope only, soft weights (max 600).
const display = Manrope({ variable: "--font-bank", subsets: ["latin"], weight: ["400", "500", "600"] });

export const metadata: Metadata = {
  title: { default: "MyWallet Back-office", template: "%s · MyWallet Back-office" },
  description: "MyWallet administration.",
};

export const viewport: Viewport = {
  themeColor: "#0D100E",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
