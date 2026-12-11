import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default async function Menu() {
  const { data } = await supabase.from("paginas").select("ruta,seccion,titulo").order("orden");
  const secciones = new Map<string, { ruta: string; titulo: string }[]>();
  for (const p of data ?? []) {
    if (!secciones.has(p.seccion)) secciones.set(p.seccion, []);
    secciones.get(p.seccion)!.push(p);
  }
  return (
    <div className="hidden items-center gap-1 text-sm md:flex">
      {[...secciones.entries()].map(([seccion, items]) => (
        <div key={seccion} className="group relative">
          <button className="rounded-lg px-3 py-2 hover:bg-slate-100">{seccion} ▾</button>
          <div className="invisible absolute left-0 top-full z-40 w-64 rounded-xl bg-white p-2 opacity-0 shadow-xl ring-1 ring-slate-200 transition group-hover:visible group-hover:opacity-100">
            {items.map((i) => (
              <Link key={i.ruta} href={`/${i.ruta}`} className="block rounded-lg px-3 py-2 hover:bg-indigo-50">
                {i.titulo}
              </Link>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
