import Link from "next/link";
import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabase";
import InformesButton from "@/components/InformesButton";

export const revalidate = 60;

type Pagina = { ruta: string; seccion: string; titulo: string; resumen: string; cuerpo: string };

export default async function PaginaSitio({ params }: { params: Promise<{ ruta: string }> }) {
  const { ruta } = await params;
  const { data } = await supabase.from("paginas").select("ruta,seccion,titulo,resumen,cuerpo").eq("ruta", ruta).maybeSingle();
  if (!data) notFound();
  const p = data as Pagina;
  const { data: hermanas } = await supabase.from("paginas").select("ruta,titulo").eq("seccion", p.seccion).neq("ruta", p.ruta).order("orden");

  return (
    <div>
      <section className="bg-gradient-to-br from-indigo-700 to-violet-600 text-white">
        <div className="mx-auto max-w-5xl px-4 py-14">
          <p className="text-xs font-semibold uppercase tracking-wide text-indigo-200">{p.seccion}</p>
          <h1 className="mt-2 text-3xl font-extrabold sm:text-5xl">{p.titulo}</h1>
          <p className="mt-3 max-w-2xl text-lg text-indigo-100">{p.resumen}</p>
        </div>
      </section>
      <div className="mx-auto grid max-w-5xl gap-8 px-4 py-12 lg:grid-cols-[1fr_280px]">
        <div>
          <p className="text-lg leading-relaxed text-slate-700">{p.cuerpo}</p>
          <InformesButton programa={p.titulo} label="Solicitar informes" className="mt-8 rounded-full bg-emerald-600 px-8 py-3 font-semibold text-white" />
        </div>
        {hermanas && hermanas.length > 0 && (
          <aside className="rounded-2xl bg-white p-5 ring-1 ring-slate-200">
            <p className="text-sm font-semibold text-slate-500">Más en {p.seccion}</p>
            <ul className="mt-3 space-y-2 text-sm">
              {hermanas.map((h) => (
                <li key={h.ruta}>
                  <Link href={`/${h.ruta}`} className="text-indigo-700 hover:underline">
                    {h.titulo}
                  </Link>
                </li>
              ))}
            </ul>
          </aside>
        )}
      </div>
    </div>
  );
}
