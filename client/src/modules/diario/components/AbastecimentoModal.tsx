import { actionFields } from '@hatch/space-sdk/fields' with { type: 'macro' };
import type { Actions } from '../../../../../server/src/actions';
import React, { useState } from 'react';
import { Fuel, X } from 'lucide-react';
import { TIPOS_COMBUSTIVEL } from '../lib/types';
import type { AbastecimentoRow } from '../lib/types';
import { generateId, getTodayBR, maskDateBR, maskTimeBR } from '../lib/formatters';

const FIELDS = actionFields<typeof Actions>();

interface AbastecimentoModalProps {
  isOpen: boolean;
  defaultHodometro?: string;
  onClose: () => void;
  onSave: (row: AbastecimentoRow) => void;
}

export function AbastecimentoModal({
  isOpen,
  defaultHodometro = '',
  onClose,
  onSave,
}: AbastecimentoModalProps) {
  const now = new Date();
  const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  const [posto, setPosto] = useState('');
  const [municipio, setMunicipio] = useState('');
  const [data, setData] = useState(getTodayBR());
  const [horario, setHorario] = useState(currentTime);
  const [hodometro, setHodometro] = useState(defaultHodometro);
  const [tipoCombustivel, setTipoCombustivel] = useState<string>('DIESEL S-10');
  const [quantidadeLitros, setQuantidadeLitros] = useState('');
  const [valor, setValor] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      id: generateId(),
      posto: posto.trim(),
      municipio: municipio.trim(),
      data: data.trim() || getTodayBR(),
      horario: horario.trim(),
      hodometro: hodometro.trim(),
      tipoCombustivel: tipoCombustivel.trim() || 'DIESEL S-10',
      quantidadeLitros: quantidadeLitros.trim(),
      valor: valor.trim(),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="abastecimento-modal-title"
    >
      <div className="w-full max-w-xl bg-white rounded-t-2xl sm:rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-emerald-900/10 text-emerald-900 flex items-center justify-center">
              <Fuel className="w-5 h-5" />
            </div>
            <div>
              <h2 id="abastecimento-modal-title" className="text-base font-semibold text-slate-900">
                Inserir Abastecimento
              </h2>
              <p className="text-xs text-slate-500">
                Registro vinculado automaticamente ao diário atual
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            aria-label="Fechar janela de abastecimento"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[82vh] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1.5">
                Posto de Combustível *
              </span>
              <input
                {...FIELDS.saveDiario.diario.abastecimentos.posto}
                type="text"
                required
                value={posto}
                onChange={(e) => setPosto(e.target.value)}
                placeholder="Ex: AUTO POSTO M. BOSQUE"
                className="w-full min-h-[44px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-800 focus:border-emerald-800 uppercase"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1.5">Município *</span>
              <input
                {...FIELDS.saveDiario.diario.abastecimentos.municipio}
                type="text"
                required
                value={municipio}
                onChange={(e) => setMunicipio(e.target.value)}
                placeholder="Ex: RIO BRANCO"
                className="w-full min-h-[44px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-800 focus:border-emerald-800 uppercase"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1.5">Data *</span>
              <input
                {...FIELDS.saveDiario.diario.abastecimentos.data}
                type="text"
                required
                inputMode="numeric"
                value={data}
                onChange={(e) => setData(maskDateBR(e.target.value))}
                placeholder="DD/MM/AAAA"
                className="w-full min-h-[44px] px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-800 focus:border-emerald-800"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1.5">Horário *</span>
              <input
                {...FIELDS.saveDiario.diario.abastecimentos.horario}
                type="text"
                required
                inputMode="numeric"
                value={horario}
                onChange={(e) => setHorario(maskTimeBR(e.target.value))}
                placeholder="HH:MM"
                className="w-full min-h-[44px] px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-800 focus:border-emerald-800"
              />
            </label>

            <label className="block col-span-2 sm:col-span-1">
              <span className="block text-xs font-medium text-slate-700 mb-1.5">Hodômetro (KM) *</span>
              <input
                {...FIELDS.saveDiario.diario.abastecimentos.hodometro}
                type="text"
                required
                inputMode="numeric"
                value={hodometro}
                onChange={(e) => setHodometro(e.target.value.replace(/\D/g, ''))}
                placeholder="Ex: 150215"
                className="w-full min-h-[44px] px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-800 focus:border-emerald-800"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1.5">
                Tipo de Combustível *
              </span>
              <select
                {...FIELDS.saveDiario.diario.abastecimentos.tipoCombustivel}
                value={tipoCombustivel}
                onChange={(e) => setTipoCombustivel(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-800 focus:border-emerald-800"
              >
                {TIPOS_COMBUSTIVEL.map((tipo) => (
                  <option key={tipo} value={tipo}>
                    {tipo}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1.5">
                Quantidade de Litros *
              </span>
              <input
                {...FIELDS.saveDiario.diario.abastecimentos.quantidadeLitros}
                type="text"
                required
                inputMode="decimal"
                value={quantidadeLitros}
                onChange={(e) => setQuantidadeLitros(e.target.value)}
                placeholder="Ex: 52,94"
                className="w-full min-h-[44px] px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-800 focus:border-emerald-800"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1.5">Valor (R$) *</span>
              <input
                {...FIELDS.saveDiario.diario.abastecimentos.valor}
                type="text"
                required
                inputMode="decimal"
                value={valor}
                onChange={(e) => setValor(e.target.value)}
                placeholder="Ex: 423,03"
                className="w-full min-h-[44px] px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-800 focus:border-emerald-800"
              />
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 text-sm font-semibold text-white bg-emerald-900 rounded-lg hover:bg-emerald-800 transition-colors whitespace-nowrap"
            >
              Salvar Abastecimento
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
