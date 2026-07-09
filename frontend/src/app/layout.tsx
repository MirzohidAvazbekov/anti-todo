import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "@/styles/globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const viewport: Viewport = {
  themeColor: "#0f1115",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "Intelligent TODO",
  description: "A high-performance, secure Next.js To-Do application.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} antialiased`} suppressHydrationWarning>
      <head>
        {/* Telegram Web App script for Mini App integration */}
        <script src="https://telegram.org/js/telegram-web-app.js" async></script>
      </head>
      <body className="min-h-screen bg-background text-foreground selection:bg-primary/30">
        <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 md:px-8 md:py-10">
          <header className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold tracking-wider text-primary">
                TELEGRAM MINI APP
              </p>
              <h1 className="text-3xl font-bold tracking-tight text-slate-100">
                Intelligent TODO
              </h1>
            </div>
          </header>
          {children}
        </main>
      </body>
    </html>
  );
}
