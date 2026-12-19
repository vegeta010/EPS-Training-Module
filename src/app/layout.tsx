import type { Metadata } from "next";
import { Inter, Manrope, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "EPACK EPS Academy — Industrial Learning & Employee Certification",
  description:
    "Learn the Material. Master the Process. Shape the Future. Enterprise industrial learning and employee certification ecosystem for EPACK Petrochem.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${manrope.variable} ${jetbrainsMono.variable} dark`}
    >
      <body className="font-sans bg-[#070B12] text-[#F5F7FA] antialiased selection:bg-[#246BFD]/35 selection:text-white">
        {children}
      </body>
    </html>
  );
}
