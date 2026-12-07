import type { Metadata } from "next";
import { Geist, Newsreader } from "next/font/google";
import type { ReactNode } from "react";
import "./styles.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });
const newsreader = Newsreader({ subsets: ["latin"], variable: "--font-newsreader" });

export const metadata: Metadata = { title: "FitOS" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" className={`light ${geist.variable} ${newsreader.variable}`}>
      <body>{children}</body>
    </html>
  );
}
