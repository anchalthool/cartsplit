import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CartSplit",
  description: "Scan a grocery receipt, split items with friends, and send the result to Splitwise.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
