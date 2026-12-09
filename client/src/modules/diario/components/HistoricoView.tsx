import { useState } from 'react';
import { actionFields } from '@hatch/space-sdk/fields' with { type: 'macro' };
import type { Actions } from '../../../../../server/src/actions';
import {
Download,
Eye,
FolderCheck,
Pencil,
RotateCcw,
Search,
Share2,
Trash2,
X,
} from 'lucide-react';
import type { DiarioDeBordo } from '../lib/types';
import {
formatKmRodados,
formatTimestampBR,
sanitizePdfFilename,
summarizeAbastecimentos,
} from '../lib/formatters';
import { downloadDiarioPdf } from '../lib/pdf';
import { DocumentSheetPreview } from './DocumentSheetPreview';

const FIELDS = actionFields<typeof Actions>();

interface HistoricoViewProps {
  diarios: DiarioDeBordo[];
  onRename: (id: string, newName: string) => void;
  onReopen: (id: string) => void;
  onDelete: (id: string) => void;
  onShare: (diario: DiarioDeBordo) => void;
  onNovoDiario: () => void;
}

export function HistoricoView({
  diarios,
  onRename,
  onReopen,
  onDelete,
  onShare,
  onNovoDiario,
}: HistoricoViewProps) {
  const [query, setQuery] = useState('');
  const [previewDiario, setPreviewDiario] = useState<DiarioDeBordo | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const normalizedQuery = query.trim().toLowerCase();
  const filtered = diarios.filter((d) => {
    if (!normalizedQuery) return true;
    const condutores = d.deslocamentos.map((x) => x.condutor).join(' ');
    const haystack =
      `${d.nomeOperacao} ${d.modeloVeiculo} ${d.placa} ${d.mes} ${d.ano} ${condutores}`.toLowerCase();
    return haystack.includes(normalizedQuery);
  });

  const handleStartRename = (d: DiarioDeBordo) => {
    setEditingId(d.id);
    setEditingName(d.nomeOperacao);
  };

  const handleSaveRename = (id: string) => {
    onRename(id, editingName.trim() || 'Diário de Bordo');
    setEditingId(null);
  };

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Histórico de Registros
          </h1>
          <p className="text-sm text-slate-600">
            Consulte diários finalizados, visualize a planilha completa e faça o download do PDF com o nome da operação.
          </p>
        </div>

        {diarios.length > 0 && (
          <label className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por operação, placa, mês..."
              className="w-full min-h-[44px] pl-10 pr-4 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-800"
            />
          </label>
        )}
      </div>

      {diarios.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
            <FolderCheck className="w-6 h-6" />
          </div>
          <h2 className="text-base font-semibold text-slate-900">
            Nenhum registro finalizado no histórico
          </h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Quando você concluir um Diário de Bordo e clicar em "Finalizar Diário", ele ficará armazenado aqui para download a qualquer momento.
          </p>
          <button
            type="button"
            onClick={onNovoDiario}
            className="inline-flex items-center justify-center min-h-[44px] px-5 py-2 text-sm font-semibold text-white bg-emerald-900 rounded-xl hover:bg-emerald-800 transition-colors"
          >
            Criar Novo Diário
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-2">
          <p className="text-sm font-medium text-slate-900">
            Nenhum diário encontrado para "{query}"
          </p>
          <button
            type="button"
            onClick={() => setQuery('')}
            className="text-xs font-medium text-emerald-900 hover:underline"
          >
            Limpar busca
          </button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-200">
          {filtered.map((d) => {
            const totalKm = formatKmRodados(d.deslocamentos);
            const {totalLitros, totalValor} = summarizeAbastecimentos(d.abastecimentos);
            const isEditing = editingId === d.id;

            return (
              <div
                key={d.id}
                className="p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 hover:bg-slate-50/50 transition-colors"
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  {isEditing ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        {...FIELDS.saveDiario.diario.nomeOperacao}
                        type="text"
                        autoFocus
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSaveRename(d.id);
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        className="flex-1 min-w-[220px] min-h-[40px] px-3 py-1.5 text-sm font-semibold border border-emerald-800 rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveRename(d.id)}
                        className="min-h-[40px] px-3 py-1.5 text-xs font-semibold text-white bg-emerald-900 rounded-lg"
                      >
                        Salvar
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="min-h-[40px] px-3 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 rounded-lg"
                      >
                        Cancelar
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-semibold text-slate-900 truncate">
                        {d.nomeOperacao}
                      </h2>
                      <button
                        type="button"
                        onClick={() => handleStartRename(d)}
                        className="min-h-[32px] min-w-[32px] inline-flex items-center justify-center rounded-md text-slate-400 hover:text-slate-900 hover:bg-slate-100"
                        title="Renomear diário"
                        aria-label="Renomear diário"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600 tabular-nums">
                    <span>
                      {d.modeloVeiculo || 'Viatura não informada'}
                      {d.placa ? ` (${d.placa})` : ''}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {d.mes} / {d.ano}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {d.deslocamentos.length} deslocamentos ({totalKm.toLocaleString('pt-BR')} km)
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {d.abastecimentos.length} abast. ({totalLitros.toFixed(2).replace('.', ',')} lt · R${' '}
                      {totalValor.toFixed(2).replace('.', ',')})
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Finalizado em {formatTimestampBR(d.finalizedAt || d.updatedAt)}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => downloadDiarioPdf(d)}
                    title={`Baixar ${sanitizePdfFilename(d.nomeOperacao)}`}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 text-xs font-semibold text-white bg-emerald-900 rounded-lg hover:bg-emerald-800 transition-colors whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download
                  </button>

                  <button
                    type="button"
                    onClick={() => setPreviewDiario(d)}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Visualizar
                  </button>

                  <button
                    type="button"
                    onClick={() => onShare(d)}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    Compartilhar
                  </button>

                  <button
                    type="button"
                    onClick={() => onReopen(d.id)}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
                    title="Reabrir para edição em Diários Em Andamento"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reabrir
                  </button>

                  {confirmDeleteId === d.id ? (
                    <span className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onDelete(d.id);
                          setConfirmDeleteId(null);
                        }}
                        className="min-h-[40px] px-3 py-1.5 text-xs font-semibold text-white bg-red-600 rounded-lg hover:bg-red-700"
                      >
                        Excluir
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[40px] px-2.5 py-1.5 text-xs text-slate-600 bg-slate-100 rounded-lg"
                      >
                        Cancelar
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(d.id)}
                      className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-red-700 hover:bg-red-50 transition-colors"
                      aria-label="Excluir registro"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal de Visualização Completa do Documento */}
      {previewDiario && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex flex-col p-2 sm:p-6"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-w-6xl w-full mx-auto bg-slate-100 rounded-2xl border border-slate-300 shadow-2xl flex flex-col max-h-full overflow-hidden">
            <div className="px-5 py-3.5 bg-white border-b border-slate-200 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-semibold text-slate-900 truncate">
                  {previewDiario.nomeOperacao}
                </h2>
                <p className="text-xs text-slate-500 truncate">
                  {sanitizePdfFilename(previewDiario.nomeOperacao)}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => downloadDiarioPdf(previewDiario)}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-1.5 text-xs font-semibold text-white bg-emerald-900 rounded-lg hover:bg-emerald-800 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download PDF
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDiario(null)}
                  className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                  aria-label="Fechar visualização"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="p-4 sm:p-6 overflow-y-auto flex-1">
              <DocumentSheetPreview diario={previewDiario} />
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
