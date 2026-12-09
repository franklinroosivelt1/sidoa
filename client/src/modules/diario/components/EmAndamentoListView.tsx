import { useState } from 'react';
import { actionFields } from '@hatch/space-sdk/fields' with { type: 'macro' };
import type { Actions } from '../../../../../server/src/actions';
import { ArrowRight, Clock, FilePlus2, Pencil, Trash2 } from 'lucide-react';
import type { DiarioDeBordo } from '../lib/types';
import {
formatKmRodados,
formatTimestampBR,
summarizeAbastecimentos,
} from '../lib/formatters';

const FIELDS = actionFields<typeof Actions>();

interface EmAndamentoListViewProps {
  diarios: DiarioDeBordo[];
  onSelectDiario: (diario: DiarioDeBordo) => void;
  onRename: (id: string, newName: string) => void;
  onDelete: (id: string) => void;
  onNovoDiario: () => void;
}

export function EmAndamentoListView({
  diarios,
  onSelectDiario,
  onRename,
  onDelete,
  onNovoDiario,
}: EmAndamentoListViewProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleStartRename = (d: DiarioDeBordo) => {
    setEditingId(d.id);
    setEditingName(d.nomeOperacao);
  };

  const handleSaveRename = (id: string) => {
    onRename(id, editingName.trim() || 'Diário de Bordo');
    setEditingId(null);
  };

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Diários Em Andamento
          </h1>
          <p className="text-sm text-slate-600">
            Selecione um diário abaixo para visualizar os deslocamentos já registrados e dar continuidade ao preenchimento.
          </p>
        </div>

        <button
          type="button"
          onClick={onNovoDiario}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 text-sm font-semibold text-white bg-slate-900 rounded-xl hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
        >
          <FilePlus2 className="w-4 h-4" />
          Novo Diário
        </button>
      </div>

      {diarios.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
            <Clock className="w-6 h-6" />
          </div>
          <h2 className="text-base font-semibold text-slate-900">
            Nenhum diário em andamento
          </h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Todos os diários salvos automaticamente enquanto você preenche ficam listados aqui até serem finalizados.
          </p>
          <button
            type="button"
            onClick={onNovoDiario}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2 text-sm font-semibold text-white bg-slate-900 rounded-xl hover:bg-slate-800 transition-colors"
          >
            <FilePlus2 className="w-4 h-4" />
            Criar Novo Diário
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {diarios.map((d) => {
            const totalKm = formatKmRodados(d.deslocamentos);
            const {totalLitros, totalValor} = summarizeAbastecimentos(d.abastecimentos);
            const isEditing = editingId === d.id;
            const filledTrips = d.deslocamentos.filter(
              (r) => r.condutor.trim() || r.destino.trim() || r.saidaKm.trim() || r.chegadaKm.trim(),
            ).length;

            return (
              <div
                key={d.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 hover:border-slate-300 transition-colors flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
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
                        className="flex-1 min-w-[220px] min-h-[40px] px-3 py-1.5 text-sm font-semibold border border-slate-900 rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveRename(d.id)}
                        className="min-h-[40px] px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg"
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
                      <h2 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                        {d.nomeOperacao}
                      </h2>
                      <button
                        type="button"
                        onClick={() => handleStartRename(d)}
                        className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                        title="Renomear diário"
                        aria-label="Renomear diário"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-slate-600 tabular-nums">
                    <span className="font-medium text-slate-800">
                      {d.modeloVeiculo || 'Viatura não informada'}
                      {d.placa ? ` · ${d.placa}` : ''}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {d.mes} / {d.ano}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {filledTrips} {filledTrips === 1 ? 'deslocamento' : 'deslocamentos'} (
                      {totalKm.toLocaleString('pt-BR')} km)
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {d.abastecimentos.length} abast. ({totalLitros.toFixed(2).replace('.', ',')} lt
                      {' · '}R$ {totalValor.toFixed(2).replace('.', ',')})
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-500">
                      Atualizado em {formatTimestampBR(d.updatedAt)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSelectDiario(d)}
                    className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 text-sm font-semibold text-white bg-slate-900 rounded-xl hover:bg-slate-800 transition-colors whitespace-nowrap"
                  >
                    Continuar Diário
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  {confirmDeleteId === d.id ? (
                    <span className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onDelete(d.id);
                          setConfirmDeleteId(null);
                        }}
                        className="min-h-[44px] px-3 py-2 text-xs font-semibold text-white bg-red-600 rounded-xl hover:bg-red-700"
                      >
                        Excluir
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[44px] px-3 py-2 text-xs font-medium text-slate-600 bg-slate-100 rounded-xl"
                      >
                        Cancelar
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(d.id)}
                      className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-slate-400 hover:text-red-700 hover:bg-red-50 transition-colors"
                      aria-label="Excluir diário em andamento"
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
    </main>
  );
}
