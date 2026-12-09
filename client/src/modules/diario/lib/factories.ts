import type {
AbastecimentoRow,
AlteracaoRotaRow,
DeslocamentoRow,
DiarioDeBordo,
OcorrenciaRow,
} from "./types";
import { generateId, getCurrentMonthPT, getTodayBR } from "./formatters";

export function createEmptyDeslocamento(previous?: DeslocamentoRow): DeslocamentoRow {
  return {
    id: generateId(),
    condutor: previous?.condutor || "",
    data: getTodayBR(),
    destino: "",
    saidaHora: "",
    saidaKm: previous?.chegadaKm || "",
    chegadaHora: "",
    chegadaKm: "",
    setorSolicitante: previous?.setorSolicitante || "BPA",
    assinaturaResponsavel: "",
  };
}

export function createEmptyAbastecimento(lastKm?: string): AbastecimentoRow {
  return {
    id: generateId(),
    posto: "",
    municipio: "",
    data: getTodayBR(),
    horario: "",
    hodometro: lastKm || "",
    tipoCombustivel: "DIESEL S-10",
    quantidadeLitros: "",
    valor: "",
  };
}

export function createEmptyAlteracaoRota(): AlteracaoRotaRow {
  return {
    id: generateId(),
    data: getTodayBR(),
    novaRota: "",
    passageiro: "",
    justificativa: "",
    assinaturaPassageiro: "",
  };
}

export function createEmptyOcorrencia(): OcorrenciaRow {
  return {
    id: generateId(),
    data: getTodayBR(),
    fato: "",
  };
}

export function createNewDiario(): DiarioDeBordo {
  const now = new Date();
  const iso = now.toISOString();
  const monthPT = getCurrentMonthPT();
  const year = String(now.getFullYear());

  return {
    id: generateId(),
    nomeOperacao: `DIÁRIO DE BORDO - ${monthPT} ${year}`,
    status: "em_andamento",
    nomeOrgao: "BATALHÃO DE POLICIAMENTO AMBIENTAL",
    mes: monthPT,
    ano: year,
    modeloVeiculo: "",
    placa: "",
    deslocamentos: [createEmptyDeslocamento()],
    abastecimentos: [],
    alteracoesRota: [],
    ocorrencias: [],
    assinaturaMotoristaOcorrencia: "",
    createdAt: iso,
    updatedAt: iso,
  };
}
