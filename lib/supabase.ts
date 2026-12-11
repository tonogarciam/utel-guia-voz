import { createClient } from "@supabase/supabase-js";

// La URL y la publishable key son públicas por diseño (la seguridad va en RLS).
export const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://xsofdofjvolrqbbanlzb.supabase.co";
export const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "sb_publishable_XMqxX3cdee4ipnIMRPDkBw_xiw6ydW1";

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

export type Program = {
  slug: string;
  nombre: string;
  nivel: string;
  area: string;
  modalidad: string;
  descripcion: string;
};

export function visitorId(): string {
  if (typeof window === "undefined") return "";
  try {
    let id = localStorage.getItem("visitor_id");
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem("visitor_id", id);
    }
    return id;
  } catch {
    return "anon";
  }
}

export async function registrar(tipo: string, datos: Record<string, unknown> = {}) {
  try {
    await supabase.from("eventos").insert({ visitor_id: visitorId(), tipo, datos });
  } catch {
    /* la medición nunca rompe la experiencia */
  }
}
