"use client";

import { createContext, useCallback, useContext, useState } from "react";
import { registrar, supabase } from "@/lib/supabase";

type Datos = { nombre?: string; email?: string; telefono?: string; programa_interes?: string };
type Ctx = { abrir: (programa?: string, datos?: Datos) => void; conversationId: string | null; setConversationId: (id: string | null) => void };
const LeadCtx = createContext<Ctx>({ abrir: () => {}, conversationId: null, setConversationId: () => {} });
export const useLead = () => useContext(LeadCtx);

export function LeadProvider({ children }: { children: React.ReactNode }) {
  const [abierto, setAbierto] = useState(false);
  const [programa, setPrograma] = useState("");
  const [datos, setDatos] = useState<Datos>({});
  const [version, setVersion] = useState(0);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [estado, setEstado] = useState<"idle" | "enviando" | "ok" | "error">("idle");

  const abrir = useCallback((p?: string, d?: Datos) => {
    setPrograma(d?.programa_interes || p || "");
    setDatos(d ?? {});
    setVersion((v) => v + 1);
    setEstado("idle");
    setAbierto(true);
  }, []);

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setEstado("enviando");
    let hablo = false;
    try {
      hablo = localStorage.getItem("guia_hablo") === "1";
    } catch {}
    const { error } = await supabase.from("leads").insert({
      nombre: String(f.get("nombre") ?? "").trim(),
      email: String(f.get("email") ?? "").trim() || null,
      telefono: String(f.get("telefono") ?? "").trim() || null,
      programa_interes: String(f.get("programa") ?? "").trim() || null,
      hablo_con_guia: hablo,
      conversation_id: hablo ? conversationId : null,
    });
    if (error) {
      setEstado("error");
      return;
    }
    registrar("lead_enviado", { programa: f.get("programa"), hablo_con_guia: hablo });
    setEstado("ok");
  }

  return (
    <LeadCtx.Provider value={{ abrir, conversationId, setConversationId }}>
      {children}
      {abierto && (
        <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/50 p-4" onClick={() => setAbierto(false)}>
          <div
            id="formulario"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {estado === "ok" ? (
              <div className="text-center py-6">
                <p className="text-2xl font-bold text-slate-900">¡Listo! 🎓</p>
                <p className="mt-2 text-slate-600">Un asesor te contactará para confirmar colegiatura, beca y fechas.</p>
                <button className="mt-6 rounded-full bg-slate-900 px-6 py-2 text-white" onClick={() => setAbierto(false)}>
                  Cerrar
                </button>
              </div>
            ) : (
              <form key={version} onSubmit={enviar} className="space-y-3">
                <h3 className="text-xl font-bold text-slate-900">Recibe informes sin costo</h3>
                {datos.nombre && <p className="rounded-lg bg-indigo-50 px-3 py-2 text-sm font-medium text-indigo-700">🎙️ La asesora llenó tus datos. Revisa y toca Enviar.</p>}
                <p className="text-sm text-slate-600">Un asesor te confirma colegiatura, beca y fecha de inicio.</p>
                <input name="nombre" defaultValue={datos.nombre} required maxLength={120} placeholder="Nombre" className="w-full rounded-lg border border-slate-300 px-3 py-2" />
                <input name="email" defaultValue={datos.email} type="email" placeholder="Correo" className="w-full rounded-lg border border-slate-300 px-3 py-2" />
                <input name="telefono" defaultValue={datos.telefono} type="tel" placeholder="WhatsApp" className="w-full rounded-lg border border-slate-300 px-3 py-2" />
                <input name="programa" defaultValue={programa} placeholder="Programa de interés" className="w-full rounded-lg border border-slate-300 px-3 py-2" />
                <button disabled={estado === "enviando"} className="w-full rounded-full bg-emerald-600 py-3 font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">
                  {estado === "enviando" ? "Enviando…" : "Quiero informes"}
                </button>
                {estado === "error" && <p className="text-sm text-red-600">No se pudo enviar. Intenta de nuevo.</p>}
              </form>
            )}
          </div>
        </div>
      )}
    </LeadCtx.Provider>
  );
}
