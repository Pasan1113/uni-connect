import "./globals.css";
import "./dashboard.css";
import { brand } from "@uc/config";
import type { ReactNode } from "react";

export const metadata = { title: brand.name, description: brand.tagline };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
