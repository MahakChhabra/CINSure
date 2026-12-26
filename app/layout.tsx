import "./globals.css";
import type { ReactNode } from "react";

export const metadata = { title: "CIN and LLPIN checker | CINSure", description: "Check company and LLP numbers in bulk." };

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
