import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import Guia from "@/components/Guia";
import { LeadProvider } from "@/components/LeadModal";
import Menu from "@/components/Menu";

export const metadata: Metadata = {
  title: "Guía de Voz · Asesora de admisiones",
  description: "Una asesora de admisiones por voz que resuelve dudas, te lleva al programa correcto y convierte visitas en prospectos.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <LeadProvider>
          <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
            <nav className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
              <Link href="/" className="font-bold text-indigo-700">
                🎓 Guía de Voz
              </Link>
              <Menu />
              <div className="flex gap-4 text-sm">
                <Link href="/becas">Becas</Link>
                <Link href="/panel" className="font-semibold text-indigo-700">
                  Panel en vivo
                </Link>
              </div>
            </nav>
          </header>
          <main>{children}</main>
          <footer className="mt-16 border-t border-slate-200 py-8 text-center text-xs text-slate-500 px-4">
            Demo independiente para Supabase Builder Day con información pública de UTEL. No afiliado a UTEL.
          </footer>
          <Guia />
        </LeadProvider>
      </body>
    </html>
  );
}
