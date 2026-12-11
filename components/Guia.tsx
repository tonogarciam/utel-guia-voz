"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { SUPABASE_KEY, SUPABASE_URL, registrar, visitorId } from "@/lib/supabase";
import { useLead } from "./LeadModal";

type Estado = "inactiva" | "escuchando" | "pensando" | "hablando";
type Accion = { tipo: "navegar" | "resaltar" | "abrir_formulario" | "llenar_formulario"; valor: string } | null;
type Linea = { de: "tu" | "guia"; texto: string };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SR = any;

export default function Guia() {
  const router = useRouter();
  const ruta = usePathname();
  const { abrir, conversationId, setConversationId } = useLead();
  const [abierta, setAbierta] = useState(false);
  const [estado, setEstado] = useState<Estado>("inactiva");
  const [lineas, setLineas] = useState<Linea[]>([]);
  const [texto, setTexto] = useState("");
  const [vozDisponible, setVozDisponible] = useState(true);
  const recRef = useRef<SR>(null);
  const manosLibresRef = useRef(false);
  const escucharRef = useRef<() => void>(() => {});
  const silenciosRef = useRef(0);
  const convRef = useRef<string | null>(conversationId);
  const rutaRef = useRef(ruta);
  rutaRef.current = ruta;

  // Persistencia: la conversación sobrevive a cualquier cambio de pantalla o recarga
  useEffect(() => {
    try {
      const g = JSON.parse(sessionStorage.getItem("guia_estado") || "null");
      if (g) {
        setLineas(g.lineas || []);
        setAbierta(!!g.abierta);
        convRef.current = g.conv || null;
        if (g.conv) setConversationId(g.conv);
        manosLibresRef.current = !!g.manosLibres;
        if (g.abierta && g.manosLibres) setTimeout(() => escucharRef.current(), 600);
      }
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    try {
      sessionStorage.setItem("guia_estado", JSON.stringify({ lineas: lineas.slice(-30), abierta, conv: convRef.current, manosLibres: manosLibresRef.current }));
    } catch {}
  }, [lineas, abierta]);

  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const w = window as any;
    if (!(w.SpeechRecognition || w.webkitSpeechRecognition)) setVozDisponible(false);
  }, []);

  const hablar = useCallback((t: string) => {
    return new Promise<void>((resolve) => {
      if (typeof window === "undefined" || !window.speechSynthesis) return resolve();
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(t);
      u.lang = "es-MX";
      const voces = window.speechSynthesis.getVoices().filter((v) => v.lang.startsWith("es"));
      const fem = voces.find((v) => /paulina|mónica|monica|sabina|helena|female|mujer|google español/i.test(v.name));
      if (fem || voces[0]) u.voice = (fem || voces[0])!;
      u.rate = 1.05;
      u.onend = () => resolve();
      u.onerror = () => resolve();
      setEstado("hablando");
      window.speechSynthesis.speak(u);
    });
  }, []);

  const ejecutar = useCallback(
    (a: Accion) => {
      if (!a) return;
      registrar("accion", { tipo: a.tipo, valor: a.valor });
      if (a.tipo === "navegar" && a.valor) router.push(a.valor.startsWith("/") ? a.valor : `/programas/${a.valor}`);
      if (a.tipo === "abrir_formulario") abrir(a.valor);
      if (a.tipo === "llenar_formulario") {
        try {
          abrir(undefined, JSON.parse(a.valor));
        } catch {
          abrir();
        }
      }
      if (a.tipo === "resaltar") {
        const destino = a.valor === "formulario" ? null : document.getElementById(a.valor);
        if (a.valor === "formulario") return abrir("");
        if (!destino && rutaRef.current !== "/") {
          router.push(`/#${a.valor}`);
          setTimeout(() => resaltar(a.valor), 700);
        } else resaltar(a.valor);
      }
    },
    [abrir, router],
  );

  const enviar = useCallback(
    async (mensaje: string) => {
      if (!mensaje.trim()) return;
      setLineas((l) => [...l, { de: "tu", texto: mensaje }]);
      setEstado("pensando");
      try {
        localStorage.setItem("guia_hablo", "1");
      } catch {}
      try {
        const r = await fetch(`${SUPABASE_URL}/functions/v1/guia`, {
          method: "POST",
          headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY },
          body: JSON.stringify({ visitor_id: visitorId(), conversation_id: convRef.current, mensaje, ruta_actual: rutaRef.current }),
        });
        const data: { conversation_id?: string; texto: string; accion: Accion } = await r.json();
        if (data.conversation_id) {
          convRef.current = data.conversation_id;
          setConversationId(data.conversation_id);
        }
        setLineas((l) => [...l, { de: "guia", texto: data.texto }]);
        ejecutar(data.accion);
        await hablar(data.texto);
      } catch {
        setLineas((l) => [...l, { de: "guia", texto: "Perdón, se cortó la conexión. ¿Me lo repites?" }]);
      }
      setEstado("inactiva");
      if (manosLibresRef.current) setTimeout(() => escucharRef.current(), 350);
    },
    [ejecutar, hablar, setConversationId],
  );

  const escuchar = useCallback(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const w = window as any;
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) return setVozDisponible(false);
    window.speechSynthesis?.cancel();
    const rec = new Ctor();
    rec.lang = "es-MX";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    manosLibresRef.current = true;
    let oyo = false;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    rec.onresult = (e: any) => {
      oyo = true;
      silenciosRef.current = 0;
      enviar(e.results[0][0].transcript);
    };
    rec.onerror = () => {};
    rec.onend = () => {
      if (oyo) return;
      // Silencio: vuelve a escuchar unas veces para que la conversación fluya
      if (manosLibresRef.current && silenciosRef.current < 4) {
        silenciosRef.current += 1;
        setTimeout(() => escucharRef.current(), 250);
      } else setEstado("inactiva");
    };
    recRef.current = rec;
    setEstado("escuchando");
    try {
      rec.start();
    } catch {}
  }, [enviar]);
  escucharRef.current = escuchar;

  const abrirGuia = useCallback(async () => {
    setAbierta(true);
    registrar("guia_abierta", { ruta: rutaRef.current });
    if (lineas.length === 0) {
      const saludo = "Hola, soy tu asesora de admisiones. ¿Qué te gustaría estudiar?";
      setLineas([{ de: "guia", texto: saludo }]);
      await hablar(saludo);
      setEstado("inactiva");
    }
    silenciosRef.current = 0;
    escucharRef.current();
  }, [hablar, lineas.length]);

  const etiqueta: Record<Estado, string> = {
    inactiva: vozDisponible ? "Toca el micrófono para hablar" : "Escríbeme abajo",
    escuchando: "Te escucho…",
    pensando: "Pensando…",
    hablando: "Hablando…",
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3">
      {abierta && (
        <div className="w-[min(92vw,360px)] rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200 overflow-hidden">
          <div className="flex items-center justify-between bg-indigo-700 px-4 py-3 text-white">
            <div>
              <p className="font-semibold">Asesora de admisiones</p>
              <p className="text-xs text-indigo-200">{etiqueta[estado]}</p>
            </div>
            <button
              aria-label="Cerrar"
              onClick={() => {
                setAbierta(false);
                manosLibresRef.current = false;
                window.speechSynthesis?.cancel();
                recRef.current?.abort?.();
              }}
              className="text-xl leading-none"
            >
              ×
            </button>
          </div>
          <div className="max-h-72 overflow-y-auto space-y-2 p-4 text-sm">
            {lineas.map((l, i) => (
              <p
                key={i}
                className={
                  l.de === "guia"
                    ? "mr-8 rounded-xl rounded-tl-sm bg-slate-100 px-3 py-2 text-slate-800"
                    : "ml-8 rounded-xl rounded-tr-sm bg-indigo-600 px-3 py-2 text-white"
                }
              >
                {l.texto}
              </p>
            ))}
          </div>
          <form
            className="flex gap-2 border-t border-slate-200 p-3"
            onSubmit={(e) => {
              e.preventDefault();
              enviar(texto);
              setTexto("");
            }}
          >
            <input
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="O escribe tu pregunta…"
              className="flex-1 rounded-full border border-slate-300 px-3 py-2 text-sm"
            />
            {vozDisponible && (
              <button
                type="button"
                onClick={escuchar}
                disabled={estado === "pensando"}
                className={`grid h-10 w-10 place-items-center rounded-full text-white ${estado === "escuchando" ? "bg-red-500 animate-pulse" : "bg-indigo-600"}`}
                aria-label="Hablar"
              >
                🎙️
              </button>
            )}
          </form>
        </div>
      )}
      <button
        onClick={abierta ? escuchar : abrirGuia}
        className={`group flex items-center gap-2 rounded-full bg-indigo-700 py-3 pl-3 pr-5 text-white shadow-xl transition hover:scale-105 ${estado === "escuchando" ? "ring-4 ring-red-400" : estado === "hablando" ? "ring-4 ring-emerald-400" : ""}`}
      >
        <span className="grid h-10 w-10 place-items-center rounded-full bg-white text-2xl">🎓</span>
        <span className="text-sm font-semibold">{abierta ? etiqueta[estado] : "Habla con una asesora"}</span>
      </button>
    </div>
  );
}

function resaltar(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: "smooth", block: "center" });
  el.classList.add("resaltado");
  setTimeout(() => el.classList.remove("resaltado"), 2500);
}
