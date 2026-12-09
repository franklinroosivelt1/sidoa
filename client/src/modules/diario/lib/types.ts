export type DiarioStatus = "em_andamento" | "finalizado";

export interface DeslocamentoRow {
  id: string;
  condutor: string;
  data: string;
  destino: string;
  saidaHora: string;
  saidaKm: string;
  chegadaHora: string;
  chegadaKm: string;
  setorSolicitante: string;
  assinaturaResponsavel: string;
}

export interface AbastecimentoRow {
  id: string;
  posto: string;
  municipio: string;
  data: string;
  horario: string;
  hodometro: string;
  tipoCombustivel: string;
  quantidadeLitros: string;
  valor: string;
}

export interface AlteracaoRotaRow {
  id: string;
  data: string;
  novaRota: string;
  passageiro: string;
  justificativa: string;
  assinaturaPassageiro: string;
}

export interface OcorrenciaRow {
  id: string;
  data: string;
  fato: string;
}

export interface DiarioDeBordo {
  id: string;
  nomeOperacao: string;
  status: DiarioStatus;
  nomeOrgao: string;
  mes: string;
  ano: string;
  modeloVeiculo: string;
  placa: string;
  deslocamentos: DeslocamentoRow[];
  abastecimentos: AbastecimentoRow[];
  alteracoesRota: AlteracaoRotaRow[];
  ocorrencias: OcorrenciaRow[];
  assinaturaMotoristaOcorrencia: string;
  createdAt: string;
  updatedAt: string;
  finalizedAt?: string;
}

export const MESES_PT = [
  "JANEIRO",
  "FEVEREIRO",
  "MARÇO",
  "ABRIL",
  "MAIO",
  "JUNHO",
  "JULHO",
  "AGOSTO",
  "SETEMBRO",
  "OUTUBRO",
  "NOVEMBRO",
  "DEZEMBRO",
] as const;

export const TIPOS_COMBUSTIVEL = [
  "DIESEL S-10",
  "DIESEL S-500",
  "GASOLINA COMUM",
  "GASOLINA ADITIVADA",
  "ETANOL",
] as const;
