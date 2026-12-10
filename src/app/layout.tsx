import type { Metadata, Viewport } from "next";
import { Inter, Manrope } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

// Screen-friendly pairing: Manrope (solid, modern) for titles and amounts, Inter (very legible) for text.
const display = Manrope({ variable: "--font-bank", subsets: ["latin"], weight: ["500", "600", "700", "800"] });
const text = Inter({ variable: "--font-text", subsets: ["latin"], weight: ["400", "500", "600", "700"] });

export const metadata: Metadata = {
  title: { default: "MyWallet Back-office", template: "%s · MyWallet Back-office" },
  description: "MyWallet administration.",
};

export const viewport: Viewport = {
  themeColor: "#062F1E",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
