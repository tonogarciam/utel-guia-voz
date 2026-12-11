import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import Guia from "@/components/Guia";
import { LeadProvider } from "@/components/LeadModal";
import Menu from "@/components/Menu";

export const metadata: Metadata = {
  title: "UPEL · Asesora de admisiones por voz (Prueba de concepto)",
  description: "Una asesora de admisiones por voz que resuelve dudas, te lleva al programa correcto y convierte visitas en prospectos.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <LeadProvider>
          <div className="sticky top-0 z-40 bg-amber-400 px-4 py-1.5 text-center text-xs font-bold uppercase tracking-wide text-amber-950">
            Proyecto de prueba de concepto · No es un sitio oficial · Supabase Builder Day CDMX
          </div>
          <header className="sticky top-7 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
            <nav className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
              <Link href="/" className="flex items-center gap-2">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-700 text-sm font-black text-white">U</span>
                <span className="text-xl font-black tracking-tight text-indigo-700">UPEL</span>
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
            UPEL es una marca ficticia. Proyecto de prueba de concepto para Supabase Builder Day CDMX con información pública de UTEL, sponsor del evento. No es un sitio oficial.
          </footer>
          <Guia />
        </LeadProvider>
      </body>
    </html>
  );
}
