import type { Metadata } from "next";
import { Mali, Sarabun } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import "./globals.css";

const sans = Sarabun({
  variable: "--font-fitkub-sans",
  subsets: ["latin", "thai"],
  weight: ["400", "500", "600", "700"],
});

const display = Mali({
  variable: "--font-fitkub-display",
  subsets: ["latin", "thai"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "FitKub — ฟิตครับ",
  description: "วางแผนลดน้ำหนักและโภชนาการผ่าน LINE",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th" suppressHydrationWarning>
      <body className={`${sans.variable} ${display.variable} antialiased`}>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
