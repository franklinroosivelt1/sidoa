import { defineAction, z } from "@hatch/space-sdk";
import { desc, eq } from "drizzle-orm";
import * as schema from "../schema";

const deslocamentoSchema = z.object({
  id: z.string().max(100),
  condutor: z.string().max(300),
  data: z.string().max(20),
  destino: z.string().max(500),
  saidaHora: z.string().max(20),
  saidaKm: z.string().max(30),
  chegadaHora: z.string().max(20),
  chegadaKm: z.string().max(30),
  setorSolicitante: z.string().max(100),
  assinaturaResponsavel: z.string().max(300),
});

const abastecimentoSchema = z.object({
  id: z.string().max(100),
  posto: z.string().max(300),
  municipio: z.string().max(200),
  data: z.string().max(20),
  horario: z.string().max(20),
  hodometro: z.string().max(30),
  tipoCombustivel: z.string().max(60),
  quantidadeLitros: z.string().max(30),
  valor: z.string().max(30),
});

const alteracaoRotaSchema = z.object({
  id: z.string().max(100),
  data: z.string().max(20),
  novaRota: z.string().max(500),
  passageiro: z.string().max(300),
  justificativa: z.string().max(1000),
  assinaturaPassageiro: z.string().max(300),
});

const ocorrenciaSchema = z.object({
  id: z.string().max(100),
  data: z.string().max(20),
  fato: z.string().max(2000),
});

const diarioSchema = z.object({
  id: z.string().min(1).max(100),
  nomeOperacao: z.string().max(300),
  status: z.enum(["em_andamento", "finalizado"]),
  nomeOrgao: z.string().max(300),
  mes: z.string().max(30),
  ano: z.string().max(10),
  modeloVeiculo: z.string().max(200),
  placa: z.string().max(30),
  deslocamentos: z.array(deslocamentoSchema).max(500),
  abastecimentos: z.array(abastecimentoSchema).max(500),
  alteracoesRota: z.array(alteracaoRotaSchema).max(500),
  ocorrencias: z.array(ocorrenciaSchema).max(500),
  assinaturaMotoristaOcorrencia: z.string().max(300),
  createdAt: z.string().max(40),
  updatedAt: z.string().max(40),
  finalizedAt: z.string().max(40).optional(),
});

type DiarioInput = z.infer<typeof diarioSchema>;

function parseJsonArray<T>(raw: string): T[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function rowToDiario(row: typeof schema.diarios.$inferSelect): DiarioInput {
  return {
    id: row.id,
    nomeOperacao: row.nomeOperacao,
    status: row.status,
    nomeOrgao: row.nomeOrgao,
    mes: row.mes,
    ano: row.ano,
    modeloVeiculo: row.modeloVeiculo,
    placa: row.placa,
    deslocamentos: parseJsonArray(row.deslocamentos),
    abastecimentos: parseJsonArray(row.abastecimentos),
    alteracoesRota: parseJsonArray(row.alteracoesRota),
    ocorrencias: parseJsonArray(row.ocorrencias),
    assinaturaMotoristaOcorrencia: row.assinaturaMotoristaOcorrencia,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    ...(row.finalizedAt ? { finalizedAt: row.finalizedAt.toISOString() } : {}),
  };
}

function toDate(iso: string, fallback: Date): Date {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? fallback : d;
}

export const diarioActions = {
  listDiarios: defineAction({
    description: "Lists all diários de bordo (em andamento e finalizados) stored for the user.",
    request: z.object({}),
    response: z.object({ diarios: z.array(diarioSchema) }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.diarios)
        .orderBy(desc(schema.diarios.updatedAt));
      return { diarios: rows.map(rowToDiario) };
    },
  }),

  saveDiario: defineAction({
    description: "Creates or updates one diário de bordo (autosave, rename, finalize, reopen).",
    request: z.object({ diario: diarioSchema }),
    response: z.object({ diario: diarioSchema }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const d = args.diario;
      const now = new Date();
      const values = {
        id: d.id,
        nomeOperacao: d.nomeOperacao,
        status: d.status,
        nomeOrgao: d.nomeOrgao,
        mes: d.mes,
        ano: d.ano,
        modeloVeiculo: d.modeloVeiculo,
        placa: d.placa,
        deslocamentos: JSON.stringify(d.deslocamentos),
        abastecimentos: JSON.stringify(d.abastecimentos),
        alteracoesRota: JSON.stringify(d.alteracoesRota),
        ocorrencias: JSON.stringify(d.ocorrencias),
        assinaturaMotoristaOcorrencia: d.assinaturaMotoristaOcorrencia,
        createdAt: toDate(d.createdAt, now),
        updatedAt: now,
        finalizedAt: d.finalizedAt ? toDate(d.finalizedAt, now) : null,
      };
      await db
        .insert(schema.diarios)
        .values(values)
        .onConflictDoUpdate({
          target: schema.diarios.id,
          set: {
            nomeOperacao: values.nomeOperacao,
            status: values.status,
            nomeOrgao: values.nomeOrgao,
            mes: values.mes,
            ano: values.ano,
            modeloVeiculo: values.modeloVeiculo,
            placa: values.placa,
            deslocamentos: values.deslocamentos,
            abastecimentos: values.abastecimentos,
            alteracoesRota: values.alteracoesRota,
            ocorrencias: values.ocorrencias,
            assinaturaMotoristaOcorrencia: values.assinaturaMotoristaOcorrencia,
            updatedAt: values.updatedAt,
            finalizedAt: values.finalizedAt,
          },
        });
      const saved = await db
        .select()
        .from(schema.diarios)
        .where(eq(schema.diarios.id, d.id))
        .limit(1);
      const row = saved[0];
      if (!row) throw new Error("saveDiario: registro não encontrado após salvar.");
      ctx.invalidateQueries();
      return { diario: rowToDiario(row) };
    },
  }),

  deleteDiario: defineAction({
    description: "Deletes one diário de bordo by id.",
    request: z.object({ id: z.string().min(1).max(100) }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args): Promise<{ ok: true }> {
      const db = ctx.db<typeof schema>();
      await db.delete(schema.diarios).where(eq(schema.diarios.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),
};
