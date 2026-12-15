import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Unique Roof · 3D Engineering Visualisation",
  description: "Explore our engineering and construction solutions through interactive 3D project visualisations.",
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
