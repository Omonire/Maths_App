import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";

export const metadata: Metadata = {
  title: "Maths_App — AI Maths Tutor",
  description:
    "Photograph a maths question and learn it step by step. Beginner-friendly explanations, not just answers.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0b1020",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <Script
          src="https://js.puter.com/v2/"
          strategy="beforeInteractive"
        />
        {children}
      </body>
    </html>
  );
}
