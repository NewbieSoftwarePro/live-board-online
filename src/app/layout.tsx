import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Live Board",
  description: "A shared real-time sticky-note board",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
