import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import Navbar from "@/components/Navbar";

export const metadata: Metadata = {
  title: "EduAssess Global — Online Examination Platform",
  description:
    "Distributed online examination and automated evaluation engine. Secure, proctored, and scalable.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-slate-50 text-slate-900 antialiased min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-slate-200 bg-white py-4">
          <div className="mx-auto max-w-7xl px-6 text-xs text-slate-500">
            © {new Date().getFullYear()} EduAssess Global — Distributed Online Examination & Automated Evaluation Engine.
          </div>
        </footer>
      </body>
    </html>
  );
}
