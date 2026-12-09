import {
  deleteAttachmentBinary,
  deleteDayLocal,
  deleteFinalPdfBlob,
  deletePhotoBinary,
  deleteReportLocal,
  getAllReportsLocal,
  getAttachmentBinary,
  getDaysLocal,
  getPhotoBinary,
  getReportLocal,
  saveAttachmentBinary,
  saveDayLocal,
  savePhotoBinary,
  saveReportLocal,
} from './mediaDb';
import type { AnexoMeta, MissionDay, MissionReport, PhotoMeta } from '../types/report';
import { createDefaultReportTemplate } from '../types/report';

export function makeSafeId(prefix: string): string {
  const raw =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${raw.replace(/[^a-zA-Z0-9_-]/g, '')}`.slice(0, 80);
}

// O modelo antigo do aplicativo trazia alguns campos pré-preenchidos com
// nomes e identificações de pessoas (comandante, equipe BPA e as equipes
// SEMA, IMAC e RESERVADO). Para limpar esses textos-modelo dos relatórios
// já salvos SEM embutir dados pessoais no código entregue ao navegador, a
// comparação é feita por hash (FNV-1a 64 bits) do texto exato do modelo:
// só o resumo numérico fica no código, nunca o nome ou o RG.
function hashLegacyText(value: string): string {
  let hash = 0xcbf29ce484222325n;
  const prime = 0x100000001b3n;
  const mask = 0xffffffffffffffffn;
  const text = value.trim();
  for (let i = 0; i < text.length; i++) {
    hash ^= BigInt(text.charCodeAt(i));
    hash = (hash * prime) & mask;
  }
  return hash.toString(16).padStart(16, '0');
}

const LEGACY_DEFAULT_COMMANDER_HASH = 'f2b50c4fba7599d7';
const LEGACY_DEFAULT_BPA_TEAM_HASH = '1cf5e76cd5fb7d2f';

// Equipes que vinham preenchidas no modelo antigo (removidas do modelo a
// pedido do usuário em 08/12/2026: novo relatório começa só com a equipe
// BPA). Relatórios já salvos perdem essas equipes apenas quando o texto
// ainda é exatamente o do modelo — se o usuário editou os integrantes, a
// equipe é dele e fica.
const LEGACY_MODEL_TEAM_HASHES: Record<string, string> = {
  'eq-sema': '83bc2b0824cc67ed',
  'eq-imac': 'd9add38cb53bb3c0',
  'eq-reservado': '9b5dcf0b73d79098',
};

function sanitizeReportDefaults(report: MissionReport): MissionReport {
  let next = report;

  if (
    next.equipamentos?.comandanteNome &&
    hashLegacyText(next.equipamentos.comandanteNome) === LEGACY_DEFAULT_COMMANDER_HASH
  ) {
    next = {
      ...next,
      equipamentos: {
        ...next.equipamentos,
        comandanteNome: '',
      },
    };
  }

  if (
    next.equipes?.some(
      (eq) =>
        eq.id === 'eq-bpa' &&
        eq.integrantes &&
        hashLegacyText(eq.integrantes) === LEGACY_DEFAULT_BPA_TEAM_HASH
    )
  ) {
    next = {
      ...next,
      equipes: next.equipes.map((eq) =>
        eq.id === 'eq-bpa' &&
        eq.integrantes &&
        hashLegacyText(eq.integrantes) === LEGACY_DEFAULT_BPA_TEAM_HASH
          ? { ...eq, integrantes: '' }
          : eq
      ),
    };
  }

  if (
    next.equipes?.some((eq) => {
      const modelHash = LEGACY_MODEL_TEAM_HASHES[eq.id];
      return modelHash !== undefined && eq.integrantes && hashLegacyText(eq.integrantes) === modelHash;
    })
  ) {
    next = {
      ...next,
      equipes: next.equipes.filter((eq) => {
        const modelHash = LEGACY_MODEL_TEAM_HASHES[eq.id];
        return !(
          modelHash !== undefined &&
          eq.integrantes &&
          hashLegacyText(eq.integrantes) === modelHash
        );
      }),
    };
  }

  return next;
}

export async function listAllReports(): Promise<MissionReport[]> {
  const rawList = await getAllReportsLocal();
  const list = rawList.map(sanitizeReportDefaults);
  list.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  return list;
}

export async function createNewReport(): Promise<MissionReport> {
  const now = new Date().toISOString();
  const template = createDefaultReportTemplate();
  const report: MissionReport = {
    id: makeSafeId('rep'),
    ...template,
    createdAt: now,
    updatedAt: now,
  };
  await saveReportLocal(report);
  return report;
}

export async function getReportWithDays(
  reportId: string
): Promise<{ report: MissionReport; days: MissionDay[] }> {
  const rawReport = await getReportLocal(reportId);
  if (!rawReport) {
    throw new Error('Relatório não encontrado no armazenamento local.');
  }
  const report = sanitizeReportDefaults(rawReport);
  if (report !== rawReport) {
    await saveReportLocal(report);
  }
  const days = await getDaysLocal(reportId);
  return { report, days };
}

export async function saveReportChanges(report: MissionReport): Promise<MissionReport> {
  const updated: MissionReport = {
    ...report,
    updatedAt: new Date().toISOString(),
  };
  await saveReportLocal(updated);
  return updated;
}

export async function finalizeReport(report: MissionReport): Promise<MissionReport> {
  const now = new Date().toISOString();
  const finalized: MissionReport = {
    ...report,
    status: 'finalizado',
    finalizedAt: now,
    updatedAt: now,
  };
  await saveReportLocal(finalized);
  return finalized;
}

export async function reopenReport(report: MissionReport): Promise<MissionReport> {
  const reopened: MissionReport = {
    ...report,
    status: 'em_andamento',
    finalizedAt: undefined,
    updatedAt: new Date().toISOString(),
  };
  await saveReportLocal(reopened);
  return reopened;
}

export async function saveMissionDay(day: MissionDay): Promise<MissionDay> {
  const now = new Date().toISOString();
  const saved: MissionDay = {
    ...day,
    createdAt: day.createdAt || now,
    updatedAt: now,
  };
  await saveDayLocal(saved);
  return saved;
}

export async function deleteMissionDay(day: MissionDay): Promise<void> {
  await deleteDayLocal(day.id);
  for (const p of day.photosMeta) {
    await deletePhotoBinary(p.id);
  }
}

export async function deleteReportAndAssets(report: MissionReport): Promise<void> {
  const days = await getDaysLocal(report.id);
  for (const day of days) {
    for (const p of day.photosMeta || []) {
      await deletePhotoBinary(p.id);
    }
    await deleteDayLocal(day.id);
  }
  for (const a of report.anexosMeta || []) {
    await deleteAttachmentBinary(a.id);
  }
  await deleteFinalPdfBlob(report.id);
  await deleteReportLocal(report.id);
}

export async function duplicateReportAsDraft(sourceReportId: string): Promise<MissionReport> {
  const { report, days } = await getReportWithDays(sourceReportId);
  const now = new Date().toISOString();
  const newReportId = makeSafeId('rep');

  const clonedAnexos: AnexoMeta[] = [];
  for (const a of report.anexosMeta) {
    const newAnexoId = makeSafeId('anx');
    const bin = await getAttachmentBinary(a.id);
    if (bin) {
      await saveAttachmentBinary({ ...bin, id: newAnexoId });
    }
    clonedAnexos.push({ ...a, id: newAnexoId });
  }

  const newReport: MissionReport = {
    ...report,
    id: newReportId,
    status: 'em_andamento',
    title: `${report.title} (Cópia)`,
    anexosMeta: clonedAnexos,
    createdAt: now,
    updatedAt: now,
    finalizedAt: undefined,
  };
  await saveReportLocal(newReport);

  for (const day of days) {
    const newDayId = makeSafeId('day');
    const clonedPhotos: PhotoMeta[] = [];
    for (const p of day.photosMeta) {
      const newPhotoId = makeSafeId('pho');
      const bin = await getPhotoBinary(p.id);
      if (bin) {
        await savePhotoBinary({ ...bin, id: newPhotoId });
      }
      clonedPhotos.push({ ...p, id: newPhotoId });
    }
    await saveDayLocal({
      ...day,
      id: newDayId,
      reportId: newReportId,
      photosMeta: clonedPhotos,
      createdAt: now,
      updatedAt: now,
    });
  }

  return newReport;
}
