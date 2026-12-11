import Link from "next/link";
import { notFound } from "next/navigation";
import { supabase, type Program } from "@/lib/supabase";
import InformesButton from "@/components/InformesButton";

export const revalidate = 60;

export default async function ProgramaPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { data } = await supabase.from("programs").select("slug,nombre,nivel,area,modalidad,descripcion").eq("slug", slug).maybeSingle();
  if (!data) notFound();
  const p = data as Program;

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <Link href="/#programas" className="text-sm text-indigo-700">
        ← Todos los programas
      </Link>
      <p className="mt-6 text-xs font-semibold uppercase tracking-wide text-indigo-600">
        {p.nivel} · {p.area}
      </p>
      <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">{p.nombre}</h1>
      <p className="mt-4 text-lg text-slate-700">{p.descripcion}</p>

      <dl className="mt-8 grid gap-3 sm:grid-cols-2">
        {[
          ["Modalidad", p.modalidad],
          ["Validez", "Reconocimiento de Validez Oficial ante la SEP"],
          ["Beca", "Hasta 60%, sujeta a términos"],
          ["Colegiatura y fechas", "Te las confirma un asesor"],
        ].map(([k, v]) => (
          <div key={k} className="rounded-xl bg-white p-4 ring-1 ring-slate-200">
            <dt className="text-xs uppercase text-slate-500">{k}</dt>
            <dd className="font-medium">{v}</dd>
          </div>
        ))}
      </dl>

      <InformesButton programa={p.nombre} label="Quiero informes" className="mt-8 w-full rounded-full bg-emerald-600 py-3 font-semibold text-white sm:w-auto sm:px-8" />
    </div>
  );
}
