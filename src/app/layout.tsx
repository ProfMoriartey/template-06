import type { Metadata, Viewport } from "next";
import { Figtree, Geist_Mono, Hanken_Grotesk } from "next/font/google";
import { site } from "@/content/site";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import "./globals.css";

const display = Hanken_Grotesk({ variable: "--font-display", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
const body = Figtree({ variable: "--font-body", subsets: ["latin"] });
const mono = Geist_Mono({ variable: "--font-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: `${site.name} · ${site.tagline}`,
  description: site.hero.body,
};

export const viewport: Viewport = {
  themeColor: "#eef7f5",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <body>
        <a className="skip-link" href="#main">Skip to content</a>
        <SmoothScroll>{children}</SmoothScroll>
      </body>
    </html>
  );
}
