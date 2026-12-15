import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Hijama by Shanu | Certified Cupping Therapist",
  description: "Book professional appointment-based cupping sessions with Asfan Shanu, a certified cupping therapist.",
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased scroll-smooth" suppressHydrationWarning>
      <head>
        {/* Turns on scroll animations before first paint, unless the visitor prefers reduced motion. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `if(!matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.dataset.anim=""`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}

