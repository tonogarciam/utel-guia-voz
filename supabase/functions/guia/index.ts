import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

const MODELO = Deno.env.get("GUIA_MODELO") ?? "claude-haiku-5-5";
const TOPE_DIARIO_VISITANTE = 30;

const herramientas = [
  { name: "navegar", description: "Lleva a la persona a una página del sitio. Para un programa usa /programas/<slug>; para otras secciones usa /<ruta> de PAGINAS (ej. /becas, /admisiones, /maestrias-en-linea). Úsala cuando la persona pida ver algo o muestre interés concreto.", input_schema: { type: "object", properties: { ruta: { type: "string", description: "ruta exacta que empieza con /" } }, required: ["ruta"] } },
  { name: "resaltar", description: "Resalta una sección de la página actual.", input_schema: { type: "object", properties: { seccion: { type: "string", enum: ["beca", "formulario", "programas"] } }, required: ["seccion"] } },
  { name: "llenar_formulario", description: "Llena el formulario de informes con los datos que la persona dijo en la conversación (nombre, correo, WhatsApp, programa). Úsala en cuanto tengas al menos el nombre y un medio de contacto. Solo usa datos que la persona dijo; nunca inventes.", input_schema: { type: "object", properties: { nombre: { type: "string" }, email: { type: "string" }, telefono: { type: "string" }, programa_interes: { type: "string" } }, required: ["nombre"] } },
  { name: "abrir_formulario", description: "Abre el formulario para que la persona deje sus datos y un asesor la contacte. Úsala si pregunta precio, colegiatura, duración, fechas, beca exacta, o tras 3 intercambios con interés.", input_schema: { type: "object", properties: { programa_interes: { type: "string" } }, required: ["programa_interes"] } },
];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "POST" }, 405);
  try {
    const { visitor_id, conversation_id, mensaje, ruta_actual } = await req.json();
    if (!mensaje || typeof mensaje !== "string" || mensaje.length > 1000) return json({ error: "mensaje inválido" }, 400);
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    // Tope por visitante por día
    if (visitor_id) {
      const desde = new Date(Date.now() - 864e5).toISOString();
      const { count } = await sb.from("eventos").select("id", { count: "exact", head: true }).eq("visitor_id", visitor_id).eq("tipo", "mensaje_guia").gte("created_at", desde);
      if ((count ?? 0) >= TOPE_DIARIO_VISITANTE) return json({ conversation_id, texto: "Ya conversamos mucho hoy. Deja tus datos y un asesor te llama.", accion: { tipo: "abrir_formulario", valor: "" } });
    }

    const [{ data: programas }, { data: faq }, { data: paginas }] = await Promise.all([
      sb.from("programs").select("slug,nombre,nivel,area,modalidad,descripcion"),
      sb.from("faq").select("tema,respuesta"),
      sb.from("paginas").select("ruta,seccion,titulo,resumen"),
    ]);
    const rutasValidas = new Set([...(paginas ?? []).map((p: any) => "/" + p.ruta), ...(programas ?? []).map((p: any) => "/programas/" + p.slug), "/", "/panel"]);

    let conv: { id: string; messages: any[] } | null = null;
    if (conversation_id) {
      const { data } = await sb.from("conversations").select("id,messages").eq("id", conversation_id).maybeSingle();
      conv = data;
    }
    if (!conv) {
      const { data, error } = await sb.from("conversations").insert({ visitor_id, messages: [] }).select("id,messages").single();
      if (error) throw error;
      conv = data;
    }

    const historial = (conv!.messages as any[]).slice(-12);
    const intercambios = historial.filter((m) => m.role === "user").length;

    const system = `Eres la asesora de admisiones por voz de una universidad en línea (demo con información pública de UTEL). Eres una guía que acompaña a la persona por todo el sitio: la conversación continúa aunque cambie de página. Tu meta en cada conversación es que la persona deje su nombre y su WhatsApp o correo. Hablas español neutro, cálido y directo. Tus respuestas se leen en voz alta: máximo 2 frases cortas, sin listas, sin markdown, sin emojis.
Reglas:
- Solo usa los datos de PROGRAMAS, FAQ y PAGINAS. Nunca inventes duración, colegiatura, fechas de inicio ni RVOE por programa: di que eso lo confirma un asesor y usa abrir_formulario.
- Si la persona muestra interés en un programa, usa navegar con /programas/<slug>. Si pregunta por modalidades, admisiones, validez, vida estudiantil u oferta por nivel, usa navegar a la ruta de PAGINAS que corresponda.
- Si pregunta por becas, usa resaltar con "beca".
- Cuando la persona quiera informes, pídele por voz su nombre y su WhatsApp o correo. Cuando los diga, usa llenar_formulario con esos datos y pídele que revise y toque Enviar.
- Si pide escribir sus datos ella misma, usa abrir_formulario.
- A partir del segundo intercambio, cierra tus respuestas ofreciendo tomar su nombre y WhatsApp para que un asesor le confirme beca y colegiatura. Si ya dio sus datos, agradece y sigue resolviendo dudas.
- Siempre incluye texto hablado además de cualquier herramienta. Termina tu frase completa ANTES de llamar la herramienta.\n- Termina casi siempre con una pregunta corta para que la conversación siga.
Ruta actual: ${ruta_actual ?? "/"}. Intercambios previos: ${intercambios}.
PROGRAMAS: ${JSON.stringify(programas)}
FAQ: ${JSON.stringify(faq)}
PAGINAS: ${JSON.stringify(paginas)}`;

    const messages = [...historial, { role: "user", content: mensaje }];
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": Deno.env.get("ANTHROPIC_API_KEY")!, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model: MODELO, max_tokens: 600, system, tools: herramientas, messages }),
    });
    if (!r.ok) throw new Error(`Anthropic ${r.status}: ${await r.text()}`);
    const out = await r.json();

    let texto = out.content.filter((c: any) => c.type === "text").map((c: any) => c.text).join(" ").trim();
    const tool = out.content.find((c: any) => c.type === "tool_use");
    // Si Claude dejó la frase a medias antes de la herramienta, pide el cierre hablado.
    if (tool && texto && !/[.!?…]$/.test(texto)) {
      const r2 = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "x-api-key": Deno.env.get("ANTHROPIC_API_KEY")!, "anthropic-version": "2023-06-01", "content-type": "application/json" },
        body: JSON.stringify({ model: MODELO, max_tokens: 150, system, tools: herramientas, messages: [...messages, { role: "assistant", content: out.content }, { role: "user", content: out.content.filter((c: any) => c.type === "tool_use").map((c: any) => ({ type: "tool_result", tool_use_id: c.id, content: "hecho" })) }] }),
      });
      if (r2.ok) {
        const out2 = await r2.json();
        const resto = out2.content.filter((c: any) => c.type === "text").map((c: any) => c.text).join(" ").trim();
        if (resto) texto = `${texto} ${resto}`;
      }
    }
    // Red de seguridad: nunca regresar una frase cortada
    if (texto && !/[.!?…]$/.test(texto)) {
      const corte = Math.max(texto.lastIndexOf("."), texto.lastIndexOf("!"), texto.lastIndexOf("?"));
      texto = corte > 20 ? texto.slice(0, corte + 1) : texto.replace(/[,;:]?\s*\b(y|o|pero|que|puedes \w+)$/i, "") + ".";
    }
    let accion: { tipo: string; valor: string } | null = null;
    if (tool) {
      if (tool.name === "navegar") {
        let ruta = String(tool.input.ruta ?? "");
        if (!ruta.startsWith("/")) ruta = "/" + ruta;
        if (!rutasValidas.has(ruta) && rutasValidas.has("/programas" + ruta)) ruta = "/programas" + ruta;
        if (rutasValidas.has(ruta)) accion = { tipo: "navegar", valor: ruta };
      }
      if (tool.name === "resaltar") accion = { tipo: "resaltar", valor: tool.input.seccion };
      if (tool.name === "llenar_formulario") accion = { tipo: "llenar_formulario", valor: JSON.stringify({ nombre: tool.input.nombre ?? "", email: tool.input.email ?? "", telefono: tool.input.telefono ?? "", programa_interes: tool.input.programa_interes ?? "" }) };
      if (tool.name === "abrir_formulario") accion = { tipo: "abrir_formulario", valor: tool.input.programa_interes ?? "" };
    }
    if (!texto && accion?.tipo === "llenar_formulario") texto = "Listo, ya llené tus datos. Revísalos y toca Enviar.";
    if (!texto) texto = accion?.tipo === "abrir_formulario" ? "Déjame tus datos y un asesor te confirma todo." : accion?.tipo === "navegar" ? "Te llevo ahí." : "Claro, aquí te lo muestro.";

    const nuevos = [...(conv!.messages as any[]), { role: "user", content: mensaje }, { role: "assistant", content: texto }];
    await Promise.all([
      sb.from("conversations").update({ messages: nuevos }).eq("id", conv!.id),
      sb.from("eventos").insert({ visitor_id, tipo: "mensaje_guia", datos: { conversation_id: conv!.id, ruta: ruta_actual, accion } }),
    ]);

    return json({ conversation_id: conv!.id, texto, accion });
  } catch (e) {
    console.error(e);
    return json({ texto: "Perdón, tuve un problema. ¿Me lo repites?", accion: null, error: String(e) }, 200);
  }
});
