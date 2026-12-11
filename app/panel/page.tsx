"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Lead = { id: number; created_at: string; nombre: string; programa_interes: string | null; hablo_con_guia: boolean };
type Evento = { id: number; created_at: string; tipo: string; datos: Record<string, unknown> };

export default function Panel() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [eventos, setEventos] = useState<Evento[]>([]);
  const [conversaciones, setConversaciones] = useState(0);

  useEffect(() => {
    (async () => {
      const [l, e, c] = await Promise.all([
        supabase.from("leads").select("id,created_at,nombre,programa_interes,hablo_con_guia").order("created_at", { ascending: false }).limit(50),
        supabase.from("eventos").select("id,created_at,tipo,datos").order("created_at", { ascending: false }).limit(30),
        supabase.from("conversations").select("id", { count: "exact", head: true }),
      ]);
      setLeads((l.data ?? []) as Lead[]);
      setEventos((e.data ?? []) as Evento[]);
      setConversaciones(c.count ?? 0);
    })();

    const canal = supabase
      .channel("panel")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "leads" }, (p) => setLeads((x) => [p.new as Lead, ...x]))
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "eventos" }, (p) => setEventos((x) => [p.new as Evento, ...x].slice(0, 30)))
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "conversations" }, () => setConversaciones((n) => n + 1))
      .subscribe();
    return () => {
      supabase.removeChannel(canal);
    };
  }, []);

  const conGuia = leads.filter((l) => l.hablo_con_guia).length;
  const tasa = conversaciones ? Math.round((conGuia / conversaciones) * 100) : 0;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex items-center gap-2">
        <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-500" />
        <h1 className="text-2xl font-bold">Panel en vivo</h1>
      </div>
      <p className="text-sm text-slate-600">Supabase Realtime · cada conversación y cada lead aparecen al instante.</p>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Conversaciones con la guía", conversaciones],
          ["Leads totales", leads.length],
          ["Leads que hablaron con la guía", conGuia],
          ["Conversión guía → lead", `${tasa}%`],
        ].map(([k, v]) => (
          <div key={String(k)} className="rounded-2xl bg-white p-4 ring-1 ring-slate-200">
            <p className="text-3xl font-extrabold text-indigo-700">{v}</p>
            <p className="text-xs text-slate-500">{k}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div>
          <h2 className="font-semibold">Leads</h2>
          <ul className="mt-3 space-y-2">
            {leads.map((l) => (
              <li key={l.id} className="flex items-center justify-between rounded-xl bg-white px-4 py-3 ring-1 ring-slate-200">
                <div>
                  <p className="font-medium">{l.nombre}</p>
                  <p className="text-xs text-slate-500">{l.programa_interes || "Sin programa"}</p>
                </div>
                {l.hablo_con_guia && <span className="rounded-full bg-indigo-100 px-2 py-1 text-xs font-semibold text-indigo-700">🎙️ vía guía</span>}
              </li>
            ))}
            {leads.length === 0 && <li className="text-sm text-slate-500">Aún no hay leads.</li>}
          </ul>
        </div>
        <div>
          <h2 className="font-semibold">Actividad</h2>
          <ul className="mt-3 space-y-1 font-mono text-xs">
            {eventos.map((e) => (
              <li key={e.id} className="rounded-lg bg-slate-900 px-3 py-2 text-emerald-300">
                {new Date(e.created_at).toLocaleTimeString("es-MX")} · {e.tipo}
                {e.datos && "tipo" in e.datos ? ` → ${String(e.datos.tipo)}:${String(e.datos.valor ?? "")}` : ""}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
