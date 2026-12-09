import type { AbastecimentoRow, DeslocamentoRow, DiarioDeBordo } from './types';

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function getTodayBR(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export function getCurrentMonthPT(): string {
  const months = [
    'JANEIRO',
    'FEVEREIRO',
    'MARÇO',
    'ABRIL',
    'MAIO',
    'JUNHO',
    'JULHO',
    'AGOSTO',
    'SETEMBRO',
    'OUTUBRO',
    'NOVEMBRO',
    'DEZEMBRO',
  ];
  return months[new Date().getMonth()] || 'JANEIRO';
}

export function formatDateInputToBR(value: string): string {
  if (!value) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [yyyy, mm, dd] = value.split('-');
    return `${dd}/${mm}/${yyyy}`;
  }
  return value;
}

export function formatBRDateToInput(value: string): string {
  if (!value) return '';
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(value)) {
    const [dd, mm, yyyy] = value.split('/');
    return `${yyyy}-${mm}-${dd}`;
  }
  return '';
}

export function maskDateBR(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

export function maskTimeBR(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
}

export function formatLitrosDisplay(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (/\blt$/i.test(trimmed)) return trimmed;
  return `${trimmed} lt`;
}

export function formatCurrencyDisplay(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (/^r\$/i.test(trimmed)) return trimmed;
  return `R$ ${trimmed}`;
}

export function parseNumericBR(value: string): number {
  if (!value) return 0;
  const cleaned = value
    .replace(/r\$/gi, '')
    .replace(/lt/gi, '')
    .replace(/\s+/g, '')
    .replace(/\.(?=\d{3}(?:[,.]|$))/g, '')
    .replace(',', '.');
  const num = parseFloat(cleaned);
  return Number.isFinite(num) ? num : 0;
}

export function formatKmRodados(deslocamentos: DeslocamentoRow[]): number {
  return deslocamentos.reduce((acc, row) => {
    const s = parseInt(row.saidaKm.replace(/\D/g, ''), 10);
    const c = parseInt(row.chegadaKm.replace(/\D/g, ''), 10);
    if (Number.isFinite(s) && Number.isFinite(c) && c >= s) {
      return acc + (c - s);
    }
    return acc;
  }, 0);
}

export function summarizeAbastecimentos(abastecimentos: AbastecimentoRow[]): {
  totalLitros: number;
  totalValor: number;
} {
  return abastecimentos.reduce(
    (acc, row) => {
      acc.totalLitros += parseNumericBR(row.quantidadeLitros);
      acc.totalValor += parseNumericBR(row.valor);
      return acc;
    },
    {totalLitros: 0, totalValor: 0},
  );
}

export function formatTimestampBR(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function sanitizePdfFilename(name: string): string {
  const base = (name || 'Diario_de_Bordo')
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '_')
    .replace(/\s+/g, ' ');
  const finalBase = base.length > 0 ? base : 'Diario_de_Bordo';
  return finalBase.toLowerCase().endsWith('.pdf') ? finalBase : `${finalBase}.pdf`;
}

export function buildDiarioSummaryText(diario: DiarioDeBordo): string {
  const totalKm = formatKmRodados(diario.deslocamentos);
  const {totalLitros, totalValor} = summarizeAbastecimentos(diario.abastecimentos);
  const lines = [
    `DIÁRIO DE BORDO — ${diario.nomeOrgao || 'BATALHÃO DE POLICIAMENTO AMBIENTAL'}`,
    `Operação: ${diario.nomeOperacao || 'Sem título'}`,
    `Período: ${diario.mes || '-'} / ${diario.ano || '-'}`,
    `Viatura: ${diario.modeloVeiculo || '-'} | Placa: ${diario.placa || '-'}`,
    `Deslocamentos registrados: ${diario.deslocamentos.length} (${totalKm.toLocaleString('pt-BR')} km rodados)`,
    `Abastecimentos registrados: ${diario.abastecimentos.length} (${totalLitros.toFixed(2).replace('.', ',')} lt · R$ ${totalValor.toFixed(2).replace('.', ',')})`,
    `Alterações de rota: ${diario.alteracoesRota.length}`,
    `Ocorrências: ${diario.ocorrencias.length}`,
  ];
  return lines.join('\n');
}
