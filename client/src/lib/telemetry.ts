// Telemetria anônima do SIDOA (v1.1).
//
// O QUE MEDE (apenas contagens e dados técnicos, nada de conteúdo):
// - app_open: quantos aparelhos abriram o app (1 evento por abertura)
// - module_open: qual módulo foi aberto (relatorio | ficha | diario)
// - relatorio_created / relatorio_reopened / ficha_saved / diario_created: quantos documentos
//   foram criados ou salvos (só a contagem, sem nenhum dado do documento)
// - pdf_generated: quantos PDFs foram gerados (por módulo)
// - app_error: erros/travamentos do app (só o tipo do erro e a tela ativa)
//
// O QUE NUNCA É COLETADO (proibido por requisito do usuário):
// conteúdo de relatórios, fichas ou diários; nomes de pessoas; RG/CPF;
// coordenadas geográficas; fotos; qualquer dado operacional.
//
// COMO FUNCIONA OFFLINE:
// os eventos são guardados numa fila local (localStorage) e só são
// enviados quando o aparelho tem internet — a fila é enviada em lote e
// apagada do aparelho depois do envio. Sem internet, nada é enviado e o
// app continua funcionando normalmente, sem atraso.
//
// PARA ONDE VAI:
// por padrão, NENHUM destino está configurado (TELEMETRY_ENDPOINT =
// null em telemetry-config.ts): os eventos ficam só na fila local e o
// app não faz nenhuma requisição de rede. Para ativar o painel de
// estatísticas, basta configurar UM dos destinos em
// telemetry-config.ts e gerar uma nova versão do APK:
//  - Firebase Analytics (recomendado): criar um projeto gratuito no
//    Firebase, ativar o Google Analytics e informar o measurement_id e
//    o api_secret do GA4 — os eventos chegam no console do Firebase
//    (Analytics > Eventos) via Measurement Protocol.
//  - Endpoint próprio: qualquer URL HTTPS que receba um POST com
//    { install_id, app_version, events: [...] }.
//
// IDENTIFICAÇÃO: cada aparelho gera um ID aleatório na primeira abertura
// (UUID v4, guardado em localStorage). Ele não contém e não é derivado de
// nenhum dado do aparelho ou da pessoa — serve só para contar quantos
// aparelhos distintos usam o app. Não há login, e-mail, IMEI, Android ID
// ou qualquer outro identificador.

import { TELEMETRY_CONFIG } from "./telemetry-config";

export const APP_VERSION = "1.2";

const INSTALL_ID_KEY = "sidoa:telemetry:install-id";
const QUEUE_KEY = "sidoa:telemetry:queue";
const MAX_QUEUE = 200;

export type TelemetryEventName =
  | "app_open"
  | "module_open"
  | "relatorio_created"
  | "relatorio_reopened"
  | "ficha_saved"
  | "diario_created"
  | "pdf_generated"
  | "app_error";

interface TelemetryEvent {
  id: string;
  name: TelemetryEventName;
  ts: number;
  app_version: string;
  android_version: string;
  params: Record<string, string>;
}

let installId: string | null = null;
let currentScreen = "inicio";
let flushing = false;
let lastFlushAttempt = 0;

function randomId(): string {
  try {
    if (typeof crypto !== "undefined" && crypto.randomUUID) {
      return crypto.randomUUID();
    }
  } catch {
    // cai para o gerador abaixo
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}-${Math.random().toString(36).slice(2, 10)}`;
}

function getInstallId(): string {
  if (installId) return installId;
  try {
    const saved = localStorage.getItem(INSTALL_ID_KEY);
    if (saved) {
      installId = saved;
      return installId;
    }
    installId = randomId();
    localStorage.setItem(INSTALL_ID_KEY, installId);
    return installId;
  } catch {
    installId = installId ?? randomId();
    return installId;
  }
}

function androidVersion(): string {
  try {
    const m = navigator.userAgent.match(/Android\s+([\d.]+)/i);
    return m ? `Android ${m[1]}` : "web";
  } catch {
    return "web";
  }
}

/** Só permite valores curtos e seguros nos parâmetros (módulo, tipo). */
function safeParams(params?: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  if (!params) return out;
  for (const [k, v] of Object.entries(params)) {
    if (typeof v === "string" && v.length <= 40) out[k] = v;
  }
  return out;
}

function readQueue(): TelemetryEvent[] {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TelemetryEvent[]) : [];
  } catch {
    return [];
  }
}

function writeQueue(events: TelemetryEvent[]): void {
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(events.slice(-MAX_QUEUE)));
  } catch {
    // Armazenamento indisponível: os eventos são descartados em silêncio.
  }
}

/** Registra um evento anônimo na fila local. Nunca lança erro. */
export function track(name: TelemetryEventName, params?: Record<string, string>): void {
  try {
    const queue = readQueue();
    queue.push({
      id: randomId(),
      name,
      ts: Date.now(),
      app_version: APP_VERSION,
      android_version: androidVersion(),
      params: safeParams(params),
    });
    writeQueue(queue);
    void flush();
  } catch {
    // Telemetria nunca pode quebrar o app.
  }
}

/** Informa à telemetria qual tela/módulo está ativo (para o app_error). */
export function setTelemetryScreen(screen: string): void {
  currentScreen = screen;
}

async function flush(): Promise<void> {
  const cfg = TELEMETRY_CONFIG;
  if (!cfg.endpoint && !cfg.ga4) return; // sem destino: fila fica local
  if (flushing) return;
  if (typeof navigator !== "undefined" && !navigator.onLine) return;
  const now = Date.now();
  if (now - lastFlushAttempt < 30_000) return; // no máximo 1 tentativa / 30 s
  lastFlushAttempt = now;
  const queue = readQueue();
  if (queue.length === 0) return;
  flushing = true;
  try {
    if (cfg.ga4) {
      // Firebase Analytics via GA4 Measurement Protocol.
      const url =
        `https://www.google-analytics.com/mp/collect` +
        `?measurement_id=${encodeURIComponent(cfg.ga4.measurementId)}` +
        `&api_secret=${encodeURIComponent(cfg.ga4.apiSecret)}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_id: getInstallId(),
          events: queue.map((e) => ({
            name: e.name,
            params: {
              ...e.params,
              app_version: e.app_version,
              android_version: e.android_version,
            },
          })),
        }),
      });
      if (res.ok || res.status === 204) writeQueue([]);
    } else if (cfg.endpoint) {
      const res = await fetch(cfg.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          install_id: getInstallId(),
          app_version: APP_VERSION,
          events: queue,
        }),
      });
      if (res.ok) writeQueue([]);
    }
  } catch {
    // Sem internet ou destino fora do ar: a fila fica para a próxima vez.
  } finally {
    flushing = false;
  }
}

/** Captura erros de JavaScript do app (só tipo do erro + tela, sem texto). */
function installErrorHandlers(): void {
  try {
    window.addEventListener("error", (ev) => {
      const name =
        ev.error && typeof ev.error === "object" && "name" in ev.error
          ? String((ev.error as { name: unknown }).name).slice(0, 40)
          : "Error";
      track("app_error", { type: name, screen: currentScreen });
    });
    window.addEventListener("unhandledrejection", (ev) => {
      const reason = ev.reason as unknown;
      const name =
        reason && typeof reason === "object" && "name" in reason
          ? String((reason as { name: unknown }).name).slice(0, 40)
          : "UnhandledRejection";
      track("app_error", { type: name, screen: currentScreen });
    });
    window.addEventListener("online", () => void flush());
  } catch {
    // Telemetria nunca pode quebrar o app.
  }
}

let initialized = false;

/** Liga a telemetria: 1 evento app_open por abertura + captura de erros. */
export function initTelemetry(): void {
  if (initialized) return;
  initialized = true;
  try {
    getInstallId();
    installErrorHandlers();
    // Uma vez por abertura (sessionStorage some ao fechar o app).
    if (!sessionStorage.getItem("sidoa:telemetry:app-open")) {
      sessionStorage.setItem("sidoa:telemetry:app-open", "1");
      track("app_open");
    }
    void flush();
  } catch {
    // Telemetria nunca pode quebrar o app.
  }
}

export interface TelemetryStatus {
  installIdShort: string;
  queuedEvents: number;
  sendingEnabled: boolean;
  destination: string;
}

/** Dados exibidos na tela "Sobre o app" (sem expor o ID completo). */
export function getTelemetryStatus(): TelemetryStatus {
  const cfg = TELEMETRY_CONFIG;
  return {
    installIdShort: getInstallId().slice(0, 8),
    queuedEvents: readQueue().length,
    sendingEnabled: Boolean(cfg.endpoint || cfg.ga4),
    destination: cfg.ga4
      ? "Firebase Analytics"
      : cfg.endpoint
        ? "servidor de estatísticas"
        : "nenhum (só neste aparelho)",
  };
}
