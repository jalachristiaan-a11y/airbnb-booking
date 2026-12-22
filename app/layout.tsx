import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Bohol Royal Palm Airbnb and Tours",
  description: "Discover Bohol Royal Palm Airbnb and Tours. Explore accommodation, Bohol tour destinations and reservation inquiries.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
