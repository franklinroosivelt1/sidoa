// SIDOA — Sistema Integrado de Documentação Operacional Ambiental,
// aplicativo unificado do Batalhão de Policiamento Ambiental.
//
// Tela inicial: brasão do Batalhão e três botões, um para cada módulo.
// Cada módulo vive na sua própria pasta em client/src/modules/ para ser
// parametrizado de forma independente:
// - relatorio → Relatório da Missão
// - ficha     → Ficha de Visita Comunitária
// - diario    → Diário de Bordo

import { useEffect, useState } from "react";
import { SafeAreaTopScrim } from "@hatch/space-sdk/client";
import { BookOpenText, ChevronRight, ClipboardList, FileText, Info } from "lucide-react";
import brasaoBpaUrl from "./assets/brasao-bpa.png";
import { APP_VERSION, getTelemetryStatus, setTelemetryScreen, track } from "./lib/telemetry";
import { RelatorioMissaoModule } from "./modules/relatorio/RelatorioMissao";
import { FichaVisitaModule } from "./modules/ficha/FichaVisita";
import { DiarioModule } from "./modules/diario/DiarioModule";

type Modulo = "inicio" | "relatorio" | "ficha" | "diario";

const moduloBtnCls =
  "group flex w-full items-center gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 py-5 text-left shadow-[0_1px_2px_rgba(22,33,27,0.05)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--surface-alt)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2";
const moduloIconCls =
  "flex size-12 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)]/10 text-[var(--accent)]";

export function App() {
  const [modulo, setModulo] = useState<Modulo>("inicio");
  const [mostrarSobre, setMostrarSobre] = useState(false);
  const [statusTelemetria, setStatusTelemetria] = useState(() => getTelemetryStatus());

  useEffect(() => {
    window.scrollTo({ top: 0 });
    setTelemetryScreen(modulo);
  }, [modulo]);

  const voltar = () => setModulo("inicio");

  const abrirModulo = (m: Modulo) => {
    // Estatística anônima: só qual módulo foi aberto (sem dados do uso).
    track("module_open", { module: m });
    setModulo(m);
  };

  if (modulo === "ficha") return <FichaVisitaModule onVoltar={voltar} />;
  if (modulo === "diario") return <DiarioModule onVoltar={voltar} />;
  if (modulo === "relatorio") return <RelatorioMissaoModule onVoltar={voltar} />;

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <SafeAreaTopScrim backgroundColor="var(--bg)" />

      <main className="mx-auto flex min-h-screen w-full max-w-md flex-col px-5 pb-10 pt-safe">
        {/* Brasão, nome do sistema e identificação do Batalhão */}
        <div className="flex flex-col items-center pt-6 text-center">
          <img
            src={brasaoBpaUrl}
            alt="Brasão do Batalhão de Policiamento Ambiental da Polícia Militar do Acre"
            className="h-28 w-auto object-contain drop-shadow-sm"
          />
          <h1 className="mt-4 text-4xl font-extrabold leading-none tracking-tight">
            SIDOA
          </h1>
          <p className="mt-2 text-base font-semibold leading-snug text-[var(--accent-strong)]">
            Sistema Integrado de Documentação Operacional Ambiental
          </p>
        </div>

        {/* Botões dos módulos */}
        <nav aria-label="Módulos do aplicativo" className="mt-8 flex flex-col gap-4">
          <button type="button" onClick={() => abrirModulo("relatorio")} className={moduloBtnCls}>
            <span className={moduloIconCls}>
              <FileText className="size-6" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-lg font-bold leading-snug">
                Relatório da Missão
              </span>
              <span className="mt-0.5 block text-sm leading-snug text-[var(--dim)]">
                Relatório da operação por dias, com fotos, anexos e PDF oficial.
              </span>
            </span>
            <ChevronRight
              className="size-5 shrink-0 text-[var(--dim)] transition-transform group-hover:translate-x-0.5"
              aria-hidden
            />
          </button>

          <button type="button" onClick={() => abrirModulo("ficha")} className={moduloBtnCls}>
            <span className={moduloIconCls}>
              <ClipboardList className="size-6" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-lg font-bold leading-snug">
                Ficha de Visita Comunitária
              </span>
              <span className="mt-0.5 block text-sm leading-snug text-[var(--dim)]">
                Lista de presença da fiscalização ambiental, com PDF oficial.
              </span>
            </span>
            <ChevronRight
              className="size-5 shrink-0 text-[var(--dim)] transition-transform group-hover:translate-x-0.5"
              aria-hidden
            />
          </button>

          <button type="button" onClick={() => abrirModulo("diario")} className={moduloBtnCls}>
            <span className={moduloIconCls}>
              <BookOpenText className="size-6" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-lg font-bold leading-snug">Diário de Bordo</span>
              <span className="mt-0.5 block text-sm leading-snug text-[var(--dim)]">
                Deslocamentos, abastecimentos e ocorrências das viaturas.
              </span>
            </span>
            <ChevronRight
              className="size-5 shrink-0 text-[var(--dim)] transition-transform group-hover:translate-x-0.5"
              aria-hidden
            />
          </button>
        </nav>

        {/* Sobre o app: versão e estatísticas anônimas */}
        <div className="mt-8">
          <button
            type="button"
            onClick={() => {
              setStatusTelemetria(getTelemetryStatus());
              setMostrarSobre((v) => !v);
            }}
            aria-expanded={mostrarSobre}
            className="mx-auto flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-[var(--dim)] hover:text-[var(--text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <Info className="size-4" aria-hidden />
            Sobre o app
          </button>
          {mostrarSobre && (
            <section
              aria-label="Sobre o aplicativo"
              className="mt-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 py-4 text-left shadow-[0_1px_2px_rgba(22,33,27,0.05)]"
            >
              <h2 className="text-base font-bold">Sobre o SIDOA</h2>
              <p className="mt-1 text-sm leading-snug text-[var(--dim)]">
                Versão {APP_VERSION} (teste) — uso offline, sem internet. Os
                documentos ficam guardados só neste aparelho.
              </p>
              <h3 className="mt-3 text-sm font-bold">Estatísticas de uso</h3>
              <p className="mt-1 text-sm leading-snug text-[var(--dim)]">
                O app coleta apenas estatísticas anônimas de uso e falhas:
                quantos aparelhos usam o app, qual módulo é mais usado,
                quantos documentos e PDFs foram gerados e se houve algum
                erro. Os dados das operações — conteúdo dos relatórios,
                fichas e diários, nomes, documentos, coordenadas e fotos —
                nunca são coletados nem enviados.
              </p>
              <p className="mt-2 text-sm leading-snug text-[var(--dim)]">
                Este aparelho: código anônimo {statusTelemetria.installIdShort} ·{" "}
                {statusTelemetria.queuedEvents} evento(s) aguardando envio ·{" "}
                Envio para: {statusTelemetria.destination}.
              </p>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
