import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft } from "lucide-react";
import { api } from "../../api";
import { track } from "../../lib/telemetry";
import type { DiarioDeBordo } from "./lib/types";
import { createNewDiario } from "./lib/factories";
import { HomeView } from "./components/HomeView";
import { EmAndamentoListView } from "./components/EmAndamentoListView";
import { DiarioEditorView } from "./components/DiarioEditorView";
import { FinalizedView } from "./components/FinalizedView";
import { HistoricoView } from "./components/HistoricoView";
import { ShareExportModal } from "./components/ShareExportModal";

type AppScreen = "home" | "em_andamento" | "editor" | "finalized" | "historico";

export function DiarioModule({ onVoltar }: { onVoltar: () => void }) {
  const queryClient = useQueryClient();
  const [screen, setScreen] = useState<AppScreen>("home");
  const [editorOrigin, setEditorOrigin] = useState<"novo" | "em_andamento">("novo");
  const [activeDiario, setActiveDiario] = useState<DiarioDeBordo | null>(null);
  const [shareTarget, setShareTarget] = useState<DiarioDeBordo | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingSave = useRef<DiarioDeBordo | null>(null);

  const listQuery = useQuery({
    queryKey: ["diarios"],
    queryFn: () => api.listDiarios({}),
  });

  const allDiarios = useMemo(
    () => (listQuery.data?.diarios ?? []) as DiarioDeBordo[],
    [listQuery.data],
  );

  const emAndamentoList = useMemo(
    () =>
      allDiarios
        .filter((d) => d.status === "em_andamento")
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()),
    [allDiarios],
  );

  const finalizadosList = useMemo(
    () =>
      allDiarios
        .filter((d) => d.status === "finalizado")
        .sort((a, b) => {
          const timeA = new Date(a.finalizedAt || a.updatedAt).getTime();
          const timeB = new Date(b.finalizedAt || b.updatedAt).getTime();
          return timeB - timeA;
        }),
    [allDiarios],
  );

  const saveMutation = useMutation({
    mutationFn: async (diario: DiarioDeBordo) => await api.saveDiario({ diario }),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["diarios"] });
      // Atualiza só o carimbo de "salvo em" do diário aberto, sem sobrescrever
      // o que o usuário continua digitando.
      setActiveDiario((prev) =>
        prev && prev.id === result.diario.id
          ? { ...prev, updatedAt: result.diario.updatedAt }
          : prev,
      );
    },
  });
  const saveMutateRef = useRef(saveMutation.mutate);
  saveMutateRef.current = saveMutation.mutate;

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => await api.deleteDiario({ id }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["diarios"] }),
  });

  const scheduleSave = (diario: DiarioDeBordo) => {
    pendingSave.current = diario;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      if (pendingSave.current) {
        saveMutateRef.current(pendingSave.current);
        pendingSave.current = null;
      }
    }, 600);
  };

  const flushSave = (): Promise<void> => {
    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }
    const pending = pendingSave.current;
    pendingSave.current = null;
    if (pending) {
      return api.saveDiario({ diario: pending }).then(() => {
        queryClient.invalidateQueries({ queryKey: ["diarios"] });
      });
    }
    return Promise.resolve();
  };

  useEffect(() => {
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, []);

  const handleNovoDiario = async () => {
    const created = createNewDiario();
    const result = await api.saveDiario({ diario: created });
    queryClient.invalidateQueries({ queryKey: ["diarios"] });
    setEditorOrigin("novo");
    setActiveDiario(result.diario as DiarioDeBordo);
    setScreen("editor");
    // Estatística anônima: só a contagem de diários criados.
    track("diario_created");
  };

  const handleAbrirEmAndamento = () => setScreen("em_andamento");

  const handleSelectDraft = (diario: DiarioDeBordo) => {
    setEditorOrigin("em_andamento");
    setActiveDiario(diario);
    setScreen("editor");
  };

  const handleUpdateActiveDiario = (updated: DiarioDeBordo) => {
    setActiveDiario(updated);
    scheduleSave(updated);
  };

  const persistImmediate = async (diario: DiarioDeBordo): Promise<DiarioDeBordo> => {
    const result = await api.saveDiario({ diario });
    queryClient.invalidateQueries({ queryKey: ["diarios"] });
    return result.diario as DiarioDeBordo;
  };

  const handleRenameDraft = async (id: string, newName: string) => {
    const found = emAndamentoList.find((d) => d.id === id);
    if (!found) return;
    const saved = await persistImmediate({ ...found, nomeOperacao: newName });
    if (activeDiario?.id === id) setActiveDiario(saved);
  };

  const handleDeleteDraft = async (id: string) => {
    if (pendingSave.current?.id === id) pendingSave.current = null;
    await deleteMutation.mutateAsync(id);
    if (activeDiario?.id === id) {
      setActiveDiario(null);
      setScreen("em_andamento");
    }
  };

  const handleFinalizarDiario = async () => {
    if (!activeDiario) return;
    await flushSave();
    const saved = await persistImmediate({
      ...activeDiario,
      status: "finalizado",
      finalizedAt: new Date().toISOString(),
    });
    setActiveDiario(saved);
    setScreen("finalized");
  };

  const handleRenameInHistory = async (id: string, newName: string) => {
    const found = finalizadosList.find((d) => d.id === id);
    if (!found) return;
    await persistImmediate({ ...found, nomeOperacao: newName });
  };

  const handleReopenFromHistory = async (id: string) => {
    const found = finalizadosList.find((d) => d.id === id);
    if (!found) return;
    const { finalizedAt: _drop, ...rest } = found;
    const reopened = await persistImmediate({ ...rest, status: "em_andamento" });
    setEditorOrigin("em_andamento");
    setActiveDiario(reopened);
    setScreen("editor");
  };

  const handleDeleteFromHistory = async (id: string) => {
    await deleteMutation.mutateAsync(id);
  };

  const handleSalvarEditor = async () => {
    await flushSave();
    if (editorOrigin === "novo") setScreen("home");
  };

  return (
    <div className="flex flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200 pt-safe">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-col items-start gap-1.5">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onVoltar}
              aria-label="Voltar à tela inicial"
              className="flex min-h-10 items-center gap-0.5 rounded-lg pr-2 py-1.5 text-sm font-semibold text-slate-700 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
            >
              <ChevronLeft className="w-5 h-5" aria-hidden />
              Início
            </button>
          </div>

          <nav className="flex items-center gap-5 sm:gap-7 text-xs sm:text-sm font-medium text-slate-600 pl-0.5" aria-label="Navegação principal">
            <button
              type="button"
              onClick={() => setScreen("home")}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 ${
                screen === "home" ? "text-slate-900 underline underline-offset-4" : ""
              }`}
            >
              Início
            </button>
            <button
              type="button"
              onClick={handleAbrirEmAndamento}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 ${
                screen === "em_andamento" || screen === "editor"
                  ? "text-slate-900 underline underline-offset-4"
                  : ""
              }`}
            >
              Em Andamento
            </button>
            <button
              type="button"
              onClick={() => setScreen("historico")}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 ${
                screen === "historico" ? "text-slate-900 underline underline-offset-4" : ""
              }`}
            >
              Histórico
            </button>
          </nav>
        </div>
      </header>

      <div className="flex-1">
        {listQuery.isPending ? (
          <main className="max-w-4xl mx-auto px-4 py-16 text-center">
            <p className="text-sm text-slate-500">Carregando diários…</p>
          </main>
        ) : listQuery.isError ? (
          <main className="max-w-4xl mx-auto px-4 py-16 text-center space-y-3">
            <p className="text-sm text-slate-700">Não foi possível carregar os diários.</p>
            <button
              type="button"
              onClick={() => listQuery.refetch()}
              className="min-h-[44px] px-4 py-2 text-sm font-semibold text-white bg-slate-900 rounded-xl"
            >
              Tentar novamente
            </button>
          </main>
        ) : (
          <>
            {screen === "home" && (
              <HomeView
                lastEmAndamento={emAndamentoList[0] || null}
                emAndamentoCount={emAndamentoList.length}
                finalizadosCount={finalizadosList.length}
                onNovoDiario={handleNovoDiario}
                onAbrirEmAndamento={handleAbrirEmAndamento}
                onAbrirHistorico={() => setScreen("historico")}
              />
            )}

            {screen === "em_andamento" && (
              <EmAndamentoListView
                diarios={emAndamentoList}
                onSelectDiario={handleSelectDraft}
                onRename={handleRenameDraft}
                onDelete={handleDeleteDraft}
                onNovoDiario={handleNovoDiario}
              />
            )}

            {screen === "editor" && activeDiario && (
              <DiarioEditorView
                key={activeDiario.id}
                diario={activeDiario}
                editorOrigin={editorOrigin}
                onChange={handleUpdateActiveDiario}
                onDeleteDraft={handleDeleteDraft}
                onOpenExport={() => setShareTarget(activeDiario)}
                onFinalizar={handleFinalizarDiario}
                onSalvar={handleSalvarEditor}
                onBackToList={() => {
                  void flushSave();
                  setScreen("em_andamento");
                }}
              />
            )}

            {screen === "finalized" && activeDiario && (
              <FinalizedView
                diario={activeDiario}
                onOpenShare={() => setShareTarget(activeDiario)}
                onGoHistorico={() => setScreen("historico")}
                onGoHome={() => setScreen("home")}
              />
            )}

            {screen === "historico" && (
              <HistoricoView
                diarios={finalizadosList}
                onRename={handleRenameInHistory}
                onReopen={handleReopenFromHistory}
                onDelete={handleDeleteFromHistory}
                onShare={(d) => setShareTarget(d)}
                onNovoDiario={handleNovoDiario}
              />
            )}
          </>
        )}
      </div>

      <ShareExportModal diario={shareTarget} onClose={() => setShareTarget(null)} />
    </div>
  );
}
