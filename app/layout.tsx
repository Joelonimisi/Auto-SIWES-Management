import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import { SiteFooter } from "@/components/site-footer";
import { AuthProvider } from "@/lib/auth";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://auto-siwes-management.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "SIWES Placements — verified placements for Nigerian students",
    template: "%s · SIWES Placements",
  },
  description:
    "Find verified SIWES placements, apply with your documents, and track your application to acceptance. Students never pay for placement.",
  openGraph: {
    type: "website",
    siteName: "SIWES Placements",
    locale: "en_NG",
    title: "SIWES Placements — verified placements for Nigerian students",
    description:
      "Find verified SIWES placements, apply with your documents, and track your application to acceptance. Students never pay for placement.",
  },
  twitter: {
    card: "summary_large_image",
    title: "SIWES Placements — verified placements for Nigerian students",
    description:
      "Find verified SIWES placements, apply with your documents, and track your application to acceptance. Students never pay for placement.",
  },
  robots: { index: true, follow: true },
};

// Detail pages must be able to return a real 404 status, which requires
// blocking rendering rather than a streamed shell (see placements/[slug]).
export const instant = false;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <AuthProvider>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-emerald-800 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
          >
            Skip to content
          </a>
          <SiteHeader />
          <main id="main-content" className="flex-1">
            {children}
          </main>
          <SiteFooter />
        </AuthProvider>
      </body>
    </html>
  );
}
