import type { Metadata } from "next";
import { SessionSync } from "@/components/SessionSync";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ajaia Docs",
  description:
    "A lightweight collaborative document editor for the Ajaia product exercise. Built for https://ajaia.ai.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <SessionSync />
        {children}
      </body>
    </html>
  );
}
