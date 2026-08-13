import type { Metadata } from "next";
import { DM_Sans, Fraunces } from "next/font/google";
import "./globals.css";

const sans = DM_Sans({
  variable: "--font-fitkub-sans",
  subsets: ["latin"],
});

const display = Fraunces({
  variable: "--font-fitkub-display",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "FitKub — ฟิตกับ",
  description: "วางแผนลดน้ำหนักและโภชนาการผ่าน LINE",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th">
      <body className={`${sans.variable} ${display.variable} antialiased`}>
        {children}
      </body>
    </html>
  );
}
