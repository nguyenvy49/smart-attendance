import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import { ToastProvider } from "@/components/common/Toast";
import { StoreProvider } from "@/store/StoreProvider";

const sansFont = Plus_Jakarta_Sans({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
  display: "swap",
});

const monoFont = JetBrains_Mono({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "BIM Space AI • Hệ thống Điểm danh Hiện diện Thông minh",
  description: "Hệ thống điểm danh và quản lý hiện diện thông minh bằng nhận diện khuôn mặt, tích hợp chống giả mạo sinh trắc học chuẩn NIST/ISO",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={`${sansFont.variable} ${monoFont.variable}`}>
      <body className="min-h-screen bg-slate-50/80 text-slate-800 flex flex-col font-sans antialiased selection:bg-blue-100 selection:text-blue-900">
        <StoreProvider>
          <ToastProvider>
            <Navbar />
            <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
              {children}
            </main>
            <footer className="border-t border-slate-200/80 bg-white/80 backdrop-blur-md py-6 text-xs text-slate-500">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="font-bold text-slate-800">BIM Space AI v2.0</span>
                  <span className="text-slate-300">•</span>
                  <span>Hệ thống Điểm danh Hiện diện Thông minh Edge-Cloud</span>
                </div>
                <div className="flex items-center gap-3 text-slate-500 font-mono text-[11px]">
                  <span>.NET 9 + FastAPI ArcFace + Next.js</span>
                  <span className="text-slate-300">|</span>
                  <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md font-semibold border border-emerald-200/80">
                    AES-256 GCM
                  </span>
                </div>
              </div>
            </footer>
          </ToastProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
