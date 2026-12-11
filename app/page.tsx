import Link from "next/link";
import { supabase, type Program } from "@/lib/supabase";
import InformesButton from "@/components/InformesButton";

export const revalidate = 60;

export default async function Home() {
  const { data } = await supabase.from("programs").select("slug,nombre,nivel,area,modalidad,descripcion").order("nivel").order("nombre");
  const programas = (data ?? []) as Program[];

  return (
    <div>
      <section className="bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-600 text-white">
        <div className="mx-auto max-w-5xl px-4 py-16 sm:py-24">
          <p className="mb-3 inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">Universidad 100% en línea · Validez oficial SEP</p>
          <h1 className="text-4xl font-extrabold leading-tight sm:text-6xl">Tu asesora de admisiones, por voz</h1>
          <p className="mt-4 max-w-2xl text-lg text-indigo-100">
            Pregunta lo que quieras sobre carreras y becas. Ella te lleva al programa correcto y aparta tu lugar con un asesor.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="#programas" className="rounded-full bg-white px-6 py-3 font-semibold text-indigo-700">
              Ver programas
            </Link>
            <InformesButton className="rounded-full border border-white/60 px-6 py-3 font-semibold" />
          </div>
          <p className="mt-6 text-sm text-indigo-200">👉 Toca “Habla con una asesora” abajo a la derecha.</p>
        </div>
      </section>

      <section id="programas" className="mx-auto max-w-5xl scroll-mt-20 px-4 py-14">
        <h2 className="text-2xl font-bold">Programas</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {programas.map((p) => (
            <Link
              key={p.slug}
              href={`/programas/${p.slug}`}
              className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-lg"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
                {p.nivel} · {p.area}
              </p>
              <h3 className="mt-2 font-bold">{p.nombre}</h3>
              <p className="mt-2 text-sm text-slate-600">{p.descripcion}</p>
            </Link>
          ))}
        </div>
      </section>

      <section id="beca" className="mx-auto max-w-5xl scroll-mt-20 rounded-3xl bg-emerald-50 px-6 py-10 ring-1 ring-emerald-200">
        <h2 className="text-2xl font-bold text-emerald-900">Beca de hasta 60%</h2>
        <p className="mt-2 max-w-2xl text-emerald-800">
          Sujeta a términos y condiciones. Un asesor confirma el porcentaje que te corresponde, la colegiatura y la fecha de inicio.
        </p>
        <InformesButton label="Quiero mi beca" className="mt-6 rounded-full bg-emerald-600 px-6 py-3 font-semibold text-white" />
      </section>

      <section className="mx-auto mt-14 grid max-w-5xl gap-4 px-4 sm:grid-cols-3">
        {[
          ["🕐", "Horarios flexibles", "Campus digital disponible 24/7."],
          ["🧑‍🏫", "Coach personal", "Acompañamiento durante toda tu carrera."],
          ["🇺🇸", "Equivalencia USA", "Validez oficial SEP y equivalencia internacional."],
        ].map(([i, t, d]) => (
          <div key={t} className="rounded-2xl bg-white p-5 ring-1 ring-slate-200">
            <p className="text-2xl">{i}</p>
            <p className="mt-2 font-semibold">{t}</p>
            <p className="text-sm text-slate-600">{d}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
