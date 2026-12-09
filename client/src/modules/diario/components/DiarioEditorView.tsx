import { useState } from 'react';
import { actionFields } from '@hatch/space-sdk/fields' with { type: 'macro' };
import type { Actions } from '../../../../../server/src/actions';
import {
AlertTriangle,
Car,
Check,
CheckCircle2,
Eye,
FileDown,
Fuel,
Pencil,
Plus,
Route,
Save,
Trash2,
} from 'lucide-react';
import { MESES_PT, TIPOS_COMBUSTIVEL } from '../lib/types';
import type {
AbastecimentoRow,
AlteracaoRotaRow,
DeslocamentoRow,
DiarioDeBordo,
OcorrenciaRow,
} from '../lib/types';
import {
formatCurrencyDisplay,
formatKmRodados,
formatLitrosDisplay,
formatTimestampBR,
maskDateBR,
maskTimeBR,
summarizeAbastecimentos,
} from '../lib/formatters';
import {
createEmptyAlteracaoRota,
createEmptyDeslocamento,
createEmptyOcorrencia,
} from '../lib/factories';
import { AbastecimentoModal } from './AbastecimentoModal';
import { DocumentSheetPreview } from './DocumentSheetPreview';

const FIELDS = actionFields<typeof Actions>();

type EditorTab = 'deslocamentos' | 'abastecimentos' | 'rotas' | 'ocorrencias' | 'preview';

interface DiarioEditorViewProps {
  diario: DiarioDeBordo;
  editorOrigin: 'novo' | 'em_andamento';
  onChange: (updated: DiarioDeBordo) => void;
  onDeleteDraft: (id: string) => void;
  onOpenExport: () => void;
  onFinalizar: () => void;
  onSalvar: () => void;
  onBackToList: () => void;
}

function isDeslocamentoEmpty(row: DeslocamentoRow): boolean {
  return (
    !row.condutor.trim() &&
    !row.destino.trim() &&
    !row.saidaHora.trim() &&
    !row.saidaKm.trim() &&
    !row.chegadaHora.trim() &&
    !row.chegadaKm.trim()
  );
}

function computeTripKm(row: DeslocamentoRow): number | null {
  const s = parseInt(row.saidaKm.replace(/\D/g, ''), 10);
  const c = parseInt(row.chegadaKm.replace(/\D/g, ''), 10);
  if (Number.isFinite(s) && Number.isFinite(c) && c >= s) {
    return c - s;
  }
  return null;
}

export function DiarioEditorView({
  diario,
  editorOrigin,
  onChange,
  onDeleteDraft,
  onOpenExport,
  onFinalizar,
  onSalvar,
  onBackToList,
}: DiarioEditorViewProps) {
  const [activeTab, setActiveTab] = useState<EditorTab>('deslocamentos');
  const [saveNotice, setSaveNotice] = useState(false);
  const [isAbastModalOpen, setIsAbastModalOpen] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const [isEditingVehicle, setIsEditingVehicle] = useState(
    () => !diario.modeloVeiculo.trim() && !diario.placa.trim(),
  );
  const [editingDeslocId, setEditingDeslocId] = useState<string | null>(() => {
    const firstEmpty = diario.deslocamentos.find(isDeslocamentoEmpty);
    return firstEmpty ? firstEmpty.id : null;
  });
  const [editingAbastId, setEditingAbastId] = useState<string | null>(null);
  const [editingRotaId, setEditingRotaId] = useState<string | null>(null);
  const [editingOcorrId, setEditingOcorrId] = useState<string | null>(null);

  const [confirmDeleteDraft, setConfirmDeleteDraft] = useState(false);
  const [confirmFinalize, setConfirmFinalize] = useState(false);

  const totalKmRodados = formatKmRodados(diario.deslocamentos);
  const {totalLitros, totalValor} = summarizeAbastecimentos(diario.abastecimentos);

  const lastKnownKm = (() => {
    for (let i = diario.deslocamentos.length - 1; i >= 0; i--) {
      const row = diario.deslocamentos[i];
      if (!row) continue;
      if (row.chegadaKm.trim()) return row.chegadaKm.trim();
      if (row.saidaKm.trim()) return row.saidaKm.trim();
    }
    return '';
  })();

  const updateField = <K extends keyof DiarioDeBordo>(field: K, value: DiarioDeBordo[K]) => {
    onChange({...diario, [field]: value});
  };

  // Deslocamentos handlers
  const updateDeslocamento = (id: string, patch: Partial<DeslocamentoRow>) => {
    const next = diario.deslocamentos.map((row) => (row.id === id ? {...row, ...patch} : row));
    updateField('deslocamentos', next);
  };

  const addDeslocamento = () => {
    const prev = diario.deslocamentos[diario.deslocamentos.length - 1];
    const newRow = createEmptyDeslocamento(prev);
    updateField('deslocamentos', [...diario.deslocamentos, newRow]);
    setEditingDeslocId(newRow.id);
  };

  const removeDeslocamento = (id: string) => {
    const remaining = diario.deslocamentos.filter((row) => row.id !== id);
    if (remaining.length === 0) {
      const fresh = createEmptyDeslocamento();
      updateField('deslocamentos', [fresh]);
      setEditingDeslocId(fresh.id);
      return;
    }
    updateField('deslocamentos', remaining);
    if (editingDeslocId === id) {
      setEditingDeslocId(null);
    }
  };

  // Abastecimentos handlers
  const addAbastecimentoFromModal = (row: AbastecimentoRow) => {
    updateField('abastecimentos', [...diario.abastecimentos, row]);
  };

  const updateAbastecimento = (id: string, patch: Partial<AbastecimentoRow>) => {
    updateField(
      'abastecimentos',
      diario.abastecimentos.map((row) => (row.id === id ? {...row, ...patch} : row)),
    );
  };

  const removeAbastecimento = (id: string) => {
    updateField(
      'abastecimentos',
      diario.abastecimentos.filter((row) => row.id !== id),
    );
    if (editingAbastId === id) setEditingAbastId(null);
  };

  // Alteração de Rota handlers
  const addAlteracaoRota = () => {
    const created = createEmptyAlteracaoRota();
    updateField('alteracoesRota', [...diario.alteracoesRota, created]);
    setEditingRotaId(created.id);
  };

  const updateAlteracaoRota = (id: string, patch: Partial<AlteracaoRotaRow>) => {
    updateField(
      'alteracoesRota',
      diario.alteracoesRota.map((row) => (row.id === id ? {...row, ...patch} : row)),
    );
  };

  const removeAlteracaoRota = (id: string) => {
    updateField(
      'alteracoesRota',
      diario.alteracoesRota.filter((row) => row.id !== id),
    );
    if (editingRotaId === id) setEditingRotaId(null);
  };

  // Ocorrências handlers
  const addOcorrencia = () => {
    const created = createEmptyOcorrencia();
    updateField('ocorrencias', [...diario.ocorrencias, created]);
    setEditingOcorrId(created.id);
  };

  const updateOcorrencia = (id: string, patch: Partial<OcorrenciaRow>) => {
    updateField(
      'ocorrencias',
      diario.ocorrencias.map((row) => (row.id === id ? {...row, ...patch} : row)),
    );
  };

  const removeOcorrencia = (id: string) => {
    updateField(
      'ocorrencias',
      diario.ocorrencias.filter((row) => row.id !== id),
    );
    if (editingOcorrId === id) setEditingOcorrId(null);
  };

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5">
      {/* Cabeçalho do Diário: Nome da Operação + Ações Principais */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
              <span>Diário em andamento</span>
              <span aria-hidden="true">·</span>
              <span>Salvo automaticamente ({formatTimestampBR(diario.updatedAt)})</span>
            </div>

            {isRenaming ? (
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  autoFocus
                  value={diario.nomeOperacao}
                  {...FIELDS.saveDiario.diario.nomeOperacao}
                  onChange={(e) => updateField('nomeOperacao', e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') setIsRenaming(false);
                  }}
                  placeholder="Nome da operação (ex: DIARIO DE BORDO OP BIOMAS XLVI)"
                  className="flex-1 min-w-[240px] min-h-[44px] px-3 py-2 text-base font-semibold text-slate-900 bg-slate-50 border border-slate-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
                <button
                  type="button"
                  onClick={() => setIsRenaming(false)}
                  className="min-h-[44px] px-4 py-2 text-sm font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  Confirmar
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight truncate max-w-2xl">
                  {diario.nomeOperacao || 'Diário de Bordo sem nome'}
                </h1>
                <button
                  type="button"
                  onClick={() => setIsRenaming(true)}
                  className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors shrink-0"
                  title="Renomear diário"
                  aria-label="Renomear diário"
                >
                  <Pencil className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsAbastModalOpen(true)}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 text-sm font-semibold text-slate-900 bg-slate-100 border border-slate-300 rounded-xl hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
            >
              <Fuel className="w-4 h-4 text-slate-700" />
              Inserir Abastecimento
            </button>

            <button
              type="button"
              onClick={onOpenExport}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 text-sm font-medium text-slate-800 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <FileDown className="w-4 h-4 text-slate-600" />
              Exportar PDF
            </button>

            <button
              type="button"
              onClick={() => setConfirmFinalize(true)}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2 text-sm font-semibold text-white bg-slate-900 rounded-xl hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <CheckCircle2 className="w-4 h-4" />
              Finalizar Diário
            </button>
          </div>
        </div>

        {/* Resumo quantitativo e opção de descarte */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 tabular-nums">
            <span>
              <strong className="font-semibold text-slate-900">
                {diario.deslocamentos.filter((r) => !isDeslocamentoEmpty(r)).length}
              </strong>{' '}
              deslocamentos ({totalKmRodados.toLocaleString('pt-BR')} km)
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="font-semibold text-slate-900">
                {diario.abastecimentos.length}
              </strong>{' '}
              abastecimentos ({totalLitros.toFixed(2).replace('.', ',')} lt · R${' '}
              {totalValor.toFixed(2).replace('.', ',')})
            </span>
          </div>

          <div className="flex items-center gap-3">
            {confirmDeleteDraft ? (
              <span className="inline-flex items-center gap-2">
                <span className="text-red-700 font-medium">Descartar rascunho?</span>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDeleteDraft(false);
                    onDeleteDraft(diario.id);
                  }}
                  className="px-2.5 py-1 bg-red-600 text-white rounded-md font-medium hover:bg-red-700"
                >
                  Confirmar
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteDraft(false)}
                  className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded-md hover:bg-slate-200"
                >
                  Cancelar
                </button>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDeleteDraft(true)}
                className="text-xs text-slate-500 hover:text-red-700 transition-colors whitespace-nowrap"
              >
                Excluir rascunho
              </button>
            )}
          </div>
        </div>

        {confirmFinalize && (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-300 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-slate-900">
                Concluir e finalizar "{diario.nomeOperacao || 'Diário de Bordo'}"?
              </p>
              <p className="text-xs text-slate-600">
                O diário será movido para o Histórico de Registros e ficará pronto para download do PDF oficial.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmFinalize(false)}
                className="min-h-[40px] px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
              >
                Continuar Editando
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmFinalize(false);
                  onFinalizar();
                }}
                className="min-h-[40px] px-4 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap"
              >
                Confirmar Finalização
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Identificação do Órgão e Viatura: organizado em leitura com lápis para editar */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2">
            <Car className="w-4 h-4 text-slate-600" />
            <h2 className="text-sm font-semibold text-slate-900">
              Identificação do Órgão e Viatura
            </h2>
          </div>

          {isEditingVehicle ? (
            <button
              type="button"
              onClick={() => setIsEditingVehicle(false)}
              className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors"
            >
              <Check className="w-3.5 h-3.5" />
              Confirmar
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsEditingVehicle(true)}
              className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              aria-label="Editar dados da viatura"
            >
              <Pencil className="w-3.5 h-3.5" />
              Editar
            </button>
          )}
        </div>

        {isEditingVehicle ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <label className="block lg:col-span-2">
              <span className="block text-xs font-medium text-slate-700 mb-1.5">Nome do Órgão</span>
              <input
                type="text"
                value={diario.nomeOrgao}
                {...FIELDS.saveDiario.diario.nomeOrgao}
                onChange={(e) => updateField('nomeOrgao', e.target.value)}
                placeholder="BATALHÃO DE POLICIAMENTO AMBIENTAL"
                className="w-full min-h-[44px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 uppercase"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1.5">Mês</span>
                <select
                  {...FIELDS.saveDiario.diario.mes}
                  value={diario.mes}
                  onChange={(e) => updateField('mes', e.target.value)}
                  className="w-full min-h-[44px] px-2.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                >
                  {MESES_PT.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1.5">Ano</span>
                <input
                  type="text"
                  inputMode="numeric"
                  {...FIELDS.saveDiario.diario.ano}
                  value={diario.ano}
                  onChange={(e) => updateField('ano', e.target.value.replace(/\D/g, ''))}
                  placeholder="2026"
                  className="w-full min-h-[44px] px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </label>
            </div>

            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1.5">
                Modelo do Veículo
              </span>
              <input
                type="text"
                value={diario.modeloVeiculo}
                {...FIELDS.saveDiario.diario.modeloVeiculo}
                onChange={(e) => updateField('modeloVeiculo', e.target.value)}
                placeholder="Ex: L-200 - Triton"
                className="w-full min-h-[44px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1.5">Placa</span>
              <input
                type="text"
                value={diario.placa}
                {...FIELDS.saveDiario.diario.placa}
                onChange={(e) => updateField('placa', e.target.value.toUpperCase())}
                placeholder="Ex: QWN 5J87"
                className="w-full min-h-[44px] px-3 py-2 text-sm font-mono uppercase bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </label>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
            <div>
              <span className="block text-xs text-slate-500">Órgão</span>
              <span className="text-sm font-semibold text-slate-900 uppercase">
                {diario.nomeOrgao || 'BATALHÃO DE POLICIAMENTO AMBIENTAL'}
              </span>
            </div>
            <div>
              <span className="block text-xs text-slate-500">Mês / Ano</span>
              <span className="text-sm font-semibold text-slate-900 tabular-nums">
                {diario.mes || '-'} / {diario.ano || '-'}
              </span>
            </div>
            <div>
              <span className="block text-xs text-slate-500">Modelo do Veículo</span>
              <span className="text-sm font-semibold text-slate-900">
                {diario.modeloVeiculo || 'Não informado'}
              </span>
            </div>
            <div>
              <span className="block text-xs text-slate-500">Placa</span>
              <span className="text-sm font-semibold font-mono text-slate-900 uppercase">
                {diario.placa || 'Não informada'}
              </span>
            </div>
          </div>
        )}
      </section>

      {/* Navegação por Seções do Diário */}
      <div className="flex items-center gap-1.5 p-1.5 bg-slate-200/70 rounded-xl overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('deslocamentos')}
          className={`min-h-[40px] px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'deslocamentos'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Deslocamentos ({diario.deslocamentos.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('abastecimentos')}
          className={`min-h-[40px] px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'abastecimentos'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Abastecimentos ({diario.abastecimentos.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('rotas')}
          className={`min-h-[40px] px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'rotas'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Alteração de Rota ({diario.alteracoesRota.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('ocorrencias')}
          className={`min-h-[40px] px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'ocorrencias'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Ocorrências ({diario.ocorrencias.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('preview')}
          className={`inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'preview'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Eye className="w-4 h-4" />
          Visualizar Documento
        </button>
      </div>

      {/* TAB 1: DESLOCAMENTOS (LISTADOS E ORGANIZADOS COM DESTAQUE + LÁPIS PARA EDITAR) */}
      {activeTab === 'deslocamentos' && (
        <section className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl px-5 py-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Deslocamentos Registrados
              </h2>
              <p className="text-xs text-slate-500">
                Clique no ícone de lápis ao lado de qualquer deslocamento para editar suas informações.
              </p>
            </div>
            <button
              type="button"
              onClick={addDeslocamento}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 text-sm font-semibold text-white bg-slate-900 rounded-xl hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Adicionar Deslocamento
            </button>
          </div>

          <div className="space-y-3">
            {diario.deslocamentos.map((row, idx) => {
              const isEditing = editingDeslocId === row.id;
              const tripKm = computeTripKm(row);
              const numberLabel = String(idx + 1).padStart(2, '0');

              if (isEditing) {
                return (
                  <div
                    key={row.id}
                    className="bg-white border-2 border-slate-900 rounded-2xl p-5 space-y-4 shadow-xs"
                  >
                    <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-200">
                      <div className="flex items-center gap-3">
                        <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-slate-900 text-white font-mono text-xs font-bold tabular-nums">
                          {numberLabel}
                        </span>
                        <h3 className="text-sm font-semibold text-slate-900">
                          Editando Deslocamento #{idx + 1}
                        </h3>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => removeDeslocamento(row.id)}
                          className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-red-700 hover:bg-red-50 transition-colors"
                          aria-label="Excluir deslocamento"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingDeslocId(null)}
                          className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap"
                        >
                          <Check className="w-4 h-4" />
                          Concluir Edição
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <label className="block">
                        <span className="block text-xs font-medium text-slate-700 mb-1.5">
                          Condutor
                        </span>
                        <input
                          {...FIELDS.saveDiario.diario.deslocamentos.condutor}
                          type="text"
                          value={row.condutor}
                          onChange={(e) => updateDeslocamento(row.id, {condutor: e.target.value})}
                          placeholder="Ex: SD PM ROOSIVELT"
                          className="w-full min-h-[44px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 uppercase"
                        />
                      </label>

                      <label className="block">
                        <span className="block text-xs font-medium text-slate-700 mb-1.5">
                          Data
                        </span>
                        <input
                          {...FIELDS.saveDiario.diario.deslocamentos.data}
                          type="text"
                          inputMode="numeric"
                          value={row.data}
                          onChange={(e) =>
                            updateDeslocamento(row.id, {data: maskDateBR(e.target.value)})
                          }
                          placeholder="DD/MM/AAAA"
                          className="w-full min-h-[44px] px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                        />
                      </label>

                      <label className="block">
                        <span className="block text-xs font-medium text-slate-700 mb-1.5">
                          Destino
                        </span>
                        <input
                          {...FIELDS.saveDiario.diario.deslocamentos.destino}
                          type="text"
                          value={row.destino}
                          onChange={(e) => updateDeslocamento(row.id, {destino: e.target.value})}
                          placeholder="Ex: RIO BRANCO - ZONA RURAL"
                          className="w-full min-h-[44px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 uppercase"
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                      <label className="block">
                        <span className="block text-xs font-medium text-slate-700 mb-1.5">
                          Saída · Hora
                        </span>
                        <input
                          {...FIELDS.saveDiario.diario.deslocamentos.saidaHora}
                          type="text"
                          inputMode="numeric"
                          value={row.saidaHora}
                          onChange={(e) =>
                            updateDeslocamento(row.id, {saidaHora: maskTimeBR(e.target.value)})
                          }
                          placeholder="07:30"
                          className="w-full min-h-[44px] px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                        />
                      </label>

                      <label className="block">
                        <span className="block text-xs font-medium text-slate-700 mb-1.5">
                          Saída · KM
                        </span>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={row.saidaKm}
                          onChange={(e) =>
                            updateDeslocamento(row.id, {
                              saidaKm: e.target.value.replace(/\D/g, ''),
                            })
                          }
                          placeholder="149900"
                          className="w-full min-h-[44px] px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                        />
                      </label>

                      <label className="block">
                        <span className="block text-xs font-medium text-slate-700 mb-1.5">
                          Chegada · Hora
                        </span>
                        <input
                          {...FIELDS.saveDiario.diario.deslocamentos.chegadaHora}
                          type="text"
                          inputMode="numeric"
                          value={row.chegadaHora}
                          onChange={(e) =>
                            updateDeslocamento(row.id, {chegadaHora: maskTimeBR(e.target.value)})
                          }
                          placeholder="17:10"
                          className="w-full min-h-[44px] px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                        />
                      </label>

                      <label className="block">
                        <span className="block text-xs font-medium text-slate-700 mb-1.5">
                          Chegada · KM
                        </span>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={row.chegadaKm}
                          onChange={(e) =>
                            updateDeslocamento(row.id, {
                              chegadaKm: e.target.value.replace(/\D/g, ''),
                            })
                          }
                          placeholder="149998"
                          className="w-full min-h-[44px] px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                        />
                      </label>
                    </div>
                  </div>
                );
              }

              // Visualização destacada, organizada e diferenciada do deslocamento salvo
              return (
                <div
                  key={row.id}
                  className="bg-white border border-slate-300 rounded-2xl p-4 sm:p-5 hover:border-slate-400 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-2xs"
                >
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <div className="w-10 h-10 rounded-xl bg-slate-900 text-white font-mono text-sm font-bold flex items-center justify-center shrink-0 tabular-nums">
                      {numberLabel}
                    </div>

                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                        <h3 className="text-base sm:text-lg font-bold text-slate-900 uppercase tracking-tight">
                          {row.destino.trim() || 'DESTINO NÃO INFORMADO'}
                        </h3>
                        <span className="text-sm font-mono font-semibold text-slate-600 tabular-nums">
                          {row.data || '--/--/----'}
                        </span>
                        {tripKm !== null && (
                          <span className="text-xs font-mono font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md tabular-nums">
                            +{tripKm.toLocaleString('pt-BR')} km
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-4 text-xs sm:text-sm pt-1 border-t border-slate-100">
                        <div>
                          <span className="text-slate-500 block text-[11px] uppercase tracking-wide">
                            Condutor
                          </span>
                          <span className="font-semibold text-slate-900 uppercase">
                            {row.condutor.trim() || 'Não informado'}
                          </span>
                        </div>

                        <div>
                          <span className="text-slate-500 block text-[11px] uppercase tracking-wide">
                            Saída
                          </span>
                          <span className="font-mono font-medium text-slate-900 tabular-nums">
                            {row.saidaHora || '--:--'} · KM {row.saidaKm || '------'}
                          </span>
                        </div>

                        <div>
                          <span className="text-slate-500 block text-[11px] uppercase tracking-wide">
                            Chegada
                          </span>
                          <span className="font-mono font-medium text-slate-900 tabular-nums">
                            {row.chegadaHora || '--:--'} · KM {row.chegadaKm || '------'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 shrink-0 border-t md:border-t-0 pt-3 md:pt-0 border-slate-100">
                    <button
                      type="button"
                      onClick={() => setEditingDeslocId(row.id)}
                      className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
                      aria-label={`Editar deslocamento ${idx + 1}`}
                    >
                      <Pencil className="w-4 h-4" />
                      Editar
                    </button>

                    <button
                      type="button"
                      onClick={() => removeDeslocamento(row.id)}
                      className="min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-xl text-slate-400 hover:text-red-700 hover:bg-red-50 transition-colors"
                      aria-label={`Remover deslocamento ${idx + 1}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Rodapé final dos deslocamentos com botão Salvar */}
          {saveNotice && (
            <div className="bg-slate-900 text-white rounded-xl px-4 py-2.5 text-xs sm:text-sm font-medium flex items-center justify-between gap-3">
              <span>Alterações salvas na listagem de deslocamentos.</span>
              <button
                type="button"
                onClick={onBackToList}
                className="text-xs underline underline-offset-2 text-slate-200 hover:text-white whitespace-nowrap"
              >
                Ver todos os diários em andamento
              </button>
            </div>
          )}

          <div className="bg-white border border-slate-200 rounded-2xl px-5 py-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              {editorOrigin === 'em_andamento' && (
                <button
                  type="button"
                  onClick={onBackToList}
                  className="text-xs font-medium text-slate-600 hover:text-slate-900 underline underline-offset-4 whitespace-nowrap"
                >
                  Voltar à listagem de diários
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={addDeslocamento}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 text-sm font-medium text-slate-800 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Novo Deslocamento
              </button>
              <button
                type="button"
                onClick={() => {
                  if (editorOrigin === 'em_andamento') {
                    setEditingDeslocId(null);
                    setIsEditingVehicle(false);
                    setActiveTab('deslocamentos');
                    onSalvar();
                    setSaveNotice(true);
                    setTimeout(() => setSaveNotice(false), 3500);
                    window.scrollTo({top: 0, behavior: 'smooth'});
                  } else {
                    onSalvar();
                  }
                }}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2 text-sm font-semibold text-white bg-slate-900 rounded-xl hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                <Save className="w-4 h-4" />
                Salvar
              </button>
            </div>
          </div>
        </section>
      )}

      {/* TAB 2: ABASTECIMENTOS (LISTADOS E ORGANIZADOS COM LÁPIS PARA EDITAR) */}
      {activeTab === 'abastecimentos' && (
        <section className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl px-5 py-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Abastecimentos (Página 2)</h2>
              <p className="text-xs text-slate-500">
                Clique no ícone de lápis para editar qualquer abastecimento registrado.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsAbastModalOpen(true)}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 text-sm font-semibold text-white bg-slate-900 rounded-xl hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Fuel className="w-4 h-4" />
              Inserir Abastecimento
            </button>
          </div>

          {diario.abastecimentos.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
                <Fuel className="w-6 h-6" />
              </div>
              <p className="text-sm font-medium text-slate-900">
                Nenhum abastecimento registrado neste diário
              </p>
              <button
                type="button"
                onClick={() => setIsAbastModalOpen(true)}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 text-sm font-semibold text-white bg-slate-900 rounded-xl hover:bg-slate-800 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Registrar Primeiro Abastecimento
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {diario.abastecimentos.map((row, idx) => {
                const isEditing = editingAbastId === row.id;
                const numberLabel = String(idx + 1).padStart(2, '0');

                if (isEditing) {
                  return (
                    <div
                      key={row.id}
                      className="bg-white border-2 border-slate-900 rounded-2xl p-5 space-y-4"
                    >
                      <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-200">
                        <span className="text-sm font-semibold text-slate-900">
                          Editando Abastecimento #{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => setEditingAbastId(null)}
                          className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
                        >
                          <Check className="w-4 h-4" />
                          Concluir
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        <label className="block">
                          <span className="block text-xs font-medium text-slate-600 mb-1">
                            Posto
                          </span>
                          <input
                            {...FIELDS.saveDiario.diario.abastecimentos.posto}
                            type="text"
                            value={row.posto}
                            onChange={(e) => updateAbastecimento(row.id, {posto: e.target.value})}
                            className="w-full min-h-[42px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg uppercase"
                          />
                        </label>
                        <label className="block">
                          <span className="block text-xs font-medium text-slate-600 mb-1">
                            Município
                          </span>
                          <input
                            {...FIELDS.saveDiario.diario.abastecimentos.municipio}
                            type="text"
                            value={row.municipio}
                            onChange={(e) =>
                              updateAbastecimento(row.id, {municipio: e.target.value})
                            }
                            className="w-full min-h-[42px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg uppercase"
                          />
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <label className="block">
                            <span className="block text-xs font-medium text-slate-600 mb-1">
                              Data
                            </span>
                            <input
                              {...FIELDS.saveDiario.diario.abastecimentos.data}
                              type="text"
                              inputMode="numeric"
                              value={row.data}
                              onChange={(e) =>
                                updateAbastecimento(row.id, {data: maskDateBR(e.target.value)})
                              }
                              className="w-full min-h-[42px] px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                            />
                          </label>
                          <label className="block">
                            <span className="block text-xs font-medium text-slate-600 mb-1">
                              Horário
                            </span>
                            <input
                              {...FIELDS.saveDiario.diario.abastecimentos.horario}
                              type="text"
                              inputMode="numeric"
                              value={row.horario}
                              onChange={(e) =>
                                updateAbastecimento(row.id, {horario: maskTimeBR(e.target.value)})
                              }
                              className="w-full min-h-[42px] px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                            />
                          </label>
                        </div>
                        <label className="block">
                          <span className="block text-xs font-medium text-slate-600 mb-1">
                            Hodômetro
                          </span>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={row.hodometro}
                            onChange={(e) =>
                              updateAbastecimento(row.id, {
                                hodometro: e.target.value.replace(/\D/g, ''),
                              })
                            }
                            className="w-full min-h-[42px] px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                          />
                        </label>
                        <label className="block">
                          <span className="block text-xs font-medium text-slate-600 mb-1">
                            Combustível
                          </span>
                          <select
                            {...FIELDS.saveDiario.diario.abastecimentos.tipoCombustivel}
                            value={row.tipoCombustivel}
                            onChange={(e) =>
                              updateAbastecimento(row.id, {tipoCombustivel: e.target.value})
                            }
                            className="w-full min-h-[42px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
                          >
                            {TIPOS_COMBUSTIVEL.map((t) => (
                              <option key={t} value={t}>
                                {t}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="block">
                          <span className="block text-xs font-medium text-slate-600 mb-1">
                            Litros
                          </span>
                          <input
                            {...FIELDS.saveDiario.diario.abastecimentos.quantidadeLitros}
                            type="text"
                            value={row.quantidadeLitros}
                            onChange={(e) =>
                              updateAbastecimento(row.id, {quantidadeLitros: e.target.value})
                            }
                            className="w-full min-h-[42px] px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                          />
                        </label>
                        <label className="block">
                          <span className="block text-xs font-medium text-slate-600 mb-1">
                            Valor
                          </span>
                          <input
                            {...FIELDS.saveDiario.diario.abastecimentos.valor}
                            type="text"
                            value={row.valor}
                            onChange={(e) => updateAbastecimento(row.id, {valor: e.target.value})}
                            className="w-full min-h-[42px] px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                          />
                        </label>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={row.id}
                    className="bg-white border border-slate-300 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <div className="w-10 h-10 rounded-xl bg-slate-900 text-white font-mono text-sm font-bold flex items-center justify-center shrink-0 tabular-nums">
                        {numberLabel}
                      </div>
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                          <h3 className="text-base font-bold text-slate-900 uppercase">
                            {row.posto || 'POSTO NÃO INFORMADO'}
                          </h3>
                          <span className="text-xs font-medium text-slate-600 uppercase">
                            {row.municipio}
                          </span>
                          <span className="text-xs font-mono text-slate-600 tabular-nums">
                            {row.data} {row.horario ? `· ${row.horario}` : ''}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-slate-700 font-mono tabular-nums">
                          <span>Hodômetro: {row.hodometro || '-'}</span>
                          <span>·</span>
                          <span className="font-sans uppercase">{row.tipoCombustivel}</span>
                          <span>·</span>
                          <span className="font-semibold text-slate-900">
                            {formatLitrosDisplay(row.quantidadeLitros) || '-'}
                          </span>
                          <span>·</span>
                          <span className="font-semibold text-slate-900">
                            {formatCurrencyDisplay(row.valor) || '-'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditingAbastId(row.id)}
                        className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
                        aria-label={`Editar abastecimento ${idx + 1}`}
                      >
                        <Pencil className="w-4 h-4" />
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => removeAbastecimento(row.id)}
                        className="min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-xl text-slate-400 hover:text-red-700 hover:bg-red-50 transition-colors"
                        aria-label={`Remover abastecimento ${idx + 1}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: ALTERAÇÃO DE ROTA (LISTADO E ORGANIZADO COM LÁPIS) */}
      {activeTab === 'rotas' && (
        <section className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl px-5 py-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Alteração de Rota (Página 2)
              </h2>
              <p className="text-xs text-slate-500">
                Preencha apenas se houver alteração no trajeto planejado durante a operação.
              </p>
            </div>
            <button
              type="button"
              onClick={addAlteracaoRota}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 text-sm font-semibold text-white bg-slate-900 rounded-xl hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Adicionar Alteração de Rota
            </button>
          </div>

          {diario.alteracoesRota.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
                <Route className="w-6 h-6" />
              </div>
              <p className="text-sm font-medium text-slate-900">
                Nenhuma alteração de rota registrada
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {diario.alteracoesRota.map((row, idx) => {
                const isEditing = editingRotaId === row.id;
                const numberLabel = String(idx + 1).padStart(2, '0');

                if (isEditing) {
                  return (
                    <div
                      key={row.id}
                      className="bg-white border-2 border-slate-900 rounded-2xl p-5 space-y-4"
                    >
                      <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                        <span className="text-sm font-semibold text-slate-900">
                          Editando Alteração de Rota #{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => setEditingRotaId(null)}
                          className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
                        >
                          <Check className="w-4 h-4" />
                          Concluir
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                        <label className="block">
                          <span className="block text-xs font-medium text-slate-600 mb-1">
                            Data
                          </span>
                          <input
                            {...FIELDS.saveDiario.diario.alteracoesRota.data}
                            type="text"
                            inputMode="numeric"
                            value={row.data}
                            onChange={(e) =>
                              updateAlteracaoRota(row.id, {data: maskDateBR(e.target.value)})
                            }
                            placeholder="DD/MM/AAAA"
                            className="w-full min-h-[42px] px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                          />
                        </label>
                        <label className="block">
                          <span className="block text-xs font-medium text-slate-600 mb-1">
                            Nova Rota
                          </span>
                          <input
                            {...FIELDS.saveDiario.diario.alteracoesRota.novaRota}
                            type="text"
                            value={row.novaRota}
                            onChange={(e) =>
                              updateAlteracaoRota(row.id, {novaRota: e.target.value})
                            }
                            className="w-full min-h-[42px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg uppercase"
                          />
                        </label>
                        <label className="block">
                          <span className="block text-xs font-medium text-slate-600 mb-1">
                            Passageiro
                          </span>
                          <input
                            {...FIELDS.saveDiario.diario.alteracoesRota.passageiro}
                            type="text"
                            value={row.passageiro}
                            onChange={(e) =>
                              updateAlteracaoRota(row.id, {passageiro: e.target.value})
                            }
                            className="w-full min-h-[42px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg uppercase"
                          />
                        </label>
                        <label className="block">
                          <span className="block text-xs font-medium text-slate-600 mb-1">
                            Justificativa
                          </span>
                          <input
                            {...FIELDS.saveDiario.diario.alteracoesRota.justificativa}
                            type="text"
                            value={row.justificativa}
                            onChange={(e) =>
                              updateAlteracaoRota(row.id, {justificativa: e.target.value})
                            }
                            className="w-full min-h-[42px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                          />
                        </label>
                        <label className="block">
                          <span className="block text-xs font-medium text-slate-600 mb-1">
                            Assinatura do Passageiro
                          </span>
                          <input
                            {...FIELDS.saveDiario.diario.alteracoesRota.assinaturaPassageiro}
                            type="text"
                            value={row.assinaturaPassageiro}
                            onChange={(e) =>
                              updateAlteracaoRota(row.id, {assinaturaPassageiro: e.target.value})
                            }
                            className="w-full min-h-[42px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                          />
                        </label>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={row.id}
                    className="bg-white border border-slate-300 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <div className="w-10 h-10 rounded-xl bg-slate-900 text-white font-mono text-sm font-bold flex items-center justify-center shrink-0 tabular-nums">
                        {numberLabel}
                      </div>
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-baseline gap-2">
                          <h3 className="text-base font-bold text-slate-900 uppercase">
                            {row.novaRota || 'ROTA NÃO INFORMADA'}
                          </h3>
                          <span className="text-xs font-mono text-slate-600 tabular-nums">
                            {row.data}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-600">
                          Passageiro: <strong className="text-slate-900 uppercase">{row.passageiro || '-'}</strong>
                          {' · '}
                          Justificativa: {row.justificativa || '-'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditingRotaId(row.id)}
                        className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl"
                      >
                        <Pencil className="w-4 h-4" />
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => removeAlteracaoRota(row.id)}
                        className="min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-xl text-slate-400 hover:text-red-700 hover:bg-red-50"
                        aria-label="Remover alteração de rota"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 4: OCORRÊNCIAS (LISTADO E ORGANIZADO COM LÁPIS) */}
      {activeTab === 'ocorrencias' && (
        <section className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl px-5 py-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Ocorrências (Página 2)</h2>
              <p className="text-xs text-slate-500">
                Registre eventuais ocorrências com a viatura e a assinatura do motorista.
              </p>
            </div>
            <button
              type="button"
              onClick={addOcorrencia}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 text-sm font-semibold text-white bg-slate-900 rounded-xl hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Adicionar Ocorrência
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <label className="block max-w-md">
              <span className="block text-xs font-medium text-slate-700 mb-1.5">
                Assinatura do Motorista (Ocorrências)
              </span>
              <input
                {...FIELDS.saveDiario.diario.assinaturaMotoristaOcorrencia}
                type="text"
                value={diario.assinaturaMotoristaOcorrencia}
                onChange={(e) => updateField('assinaturaMotoristaOcorrencia', e.target.value)}
                placeholder="Nome ou assinatura por extenso (opcional)"
                className="w-full min-h-[42px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
              />
            </label>
          </div>

          {diario.ocorrencias.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <p className="text-sm font-medium text-slate-900">Nenhuma ocorrência registrada</p>
            </div>
          ) : (
            <div className="space-y-3">
              {diario.ocorrencias.map((row, idx) => {
                const isEditing = editingOcorrId === row.id;
                const numberLabel = String(idx + 1).padStart(2, '0');

                if (isEditing) {
                  return (
                    <div
                      key={row.id}
                      className="bg-white border-2 border-slate-900 rounded-2xl p-5 space-y-4"
                    >
                      <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                        <span className="text-sm font-semibold text-slate-900">
                          Editando Ocorrência #{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => setEditingOcorrId(null)}
                          className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
                        >
                          <Check className="w-4 h-4" />
                          Concluir
                        </button>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-3">
                        <label className="w-full sm:w-40 shrink-0">
                          <span className="block text-xs font-medium text-slate-600 mb-1">
                            Data
                          </span>
                          <input
                            {...FIELDS.saveDiario.diario.ocorrencias.data}
                            type="text"
                            inputMode="numeric"
                            value={row.data}
                            onChange={(e) =>
                              updateOcorrencia(row.id, {data: maskDateBR(e.target.value)})
                            }
                            placeholder="DD/MM/AAAA"
                            className="w-full min-h-[42px] px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                          />
                        </label>
                        <label className="w-full flex-1">
                          <span className="block text-xs font-medium text-slate-600 mb-1">
                            Fato
                          </span>
                          <input
                            {...FIELDS.saveDiario.diario.ocorrencias.fato}
                            type="text"
                            value={row.fato}
                            onChange={(e) => updateOcorrencia(row.id, {fato: e.target.value})}
                            placeholder="Descreva o fato ocorrido"
                            className="w-full min-h-[42px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                          />
                        </label>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={row.id}
                    className="bg-white border border-slate-300 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <div className="w-10 h-10 rounded-xl bg-slate-900 text-white font-mono text-sm font-bold flex items-center justify-center shrink-0 tabular-nums">
                        {numberLabel}
                      </div>
                      <div className="space-y-1 min-w-0">
                        <span className="text-xs font-mono font-semibold text-slate-600 tabular-nums">
                          {row.data || '--/--/----'}
                        </span>
                        <p className="text-sm font-medium text-slate-900">
                          {row.fato || 'Sem descrição'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditingOcorrId(row.id)}
                        className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl"
                      >
                        <Pencil className="w-4 h-4" />
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => removeOcorrencia(row.id)}
                        className="min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-xl text-slate-400 hover:text-red-700 hover:bg-red-50"
                        aria-label="Remover ocorrência"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 5: PRÉ-VISUALIZAÇÃO DO DOCUMENTO OFICIAL */}
      {activeTab === 'preview' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl px-5 py-3.5">
            <p className="text-sm text-slate-700">
              Pré-visualização fiel da planilha oficial (Frente e Verso · A4 Paisagem)
            </p>
            <button
              type="button"
              onClick={onOpenExport}
              className="inline-flex items-center gap-2 min-h-[40px] px-4 py-1.5 text-sm font-semibold text-white bg-slate-900 rounded-xl hover:bg-slate-800 transition-colors"
            >
              <FileDown className="w-4 h-4" />
              Exportar PDF
            </button>
          </div>
          <DocumentSheetPreview diario={diario} />
        </section>
      )}

      <AbastecimentoModal
        key={isAbastModalOpen ? 'open' : 'closed'}
        isOpen={isAbastModalOpen}
        defaultHodometro={lastKnownKm}
        onClose={() => setIsAbastModalOpen(false)}
        onSave={addAbastecimentoFromModal}
      />
    </main>
  );
}
