import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import {
ArrowLeft,
Check,
CheckCircle2,
Download,
FilePlus2,
History,
Loader2,
LocateFixed,
Pencil,
Plus,
Save,
Trash2,
TriangleAlert,
X,
} from "lucide-react";
import { api, type ApiResponse } from "../../api";
import { baixarArquivo } from "../../lib/download";
import { track } from "../../lib/telemetry";
import type { Actions } from "../../../../server/src/actions";

const FIELDS = actionFields<typeof Actions>();

type RascunhoResp = ApiResponse<typeof api, "getRascunho">;
type Conteudo = RascunhoResp["conteudo"];
type Participante = Conteudo["participantes"][number];
type StatusDoc = RascunhoResp["status"];
type HistoricoItem = ApiResponse<typeof api, "listHistorico">["documentos"][number];

const MAX_PARTICIPANTES = 50;

function participanteEmBranco(): Participante {
  return {
    nome: "",
    rgCpf: "",
    dataNascimento: "",
    lat: "",
    long: "",
    comRibeirinha: false,
    genero: "",
    data: "",
  };
}

function conteudoEmBranco(): Conteudo {
  return {
    capacitacao: false,
    visita: false,
    vistoria: false,
    escola: false,
    tipoServico: "",
    municipio: "",
    endereco: "",
    local: "",
    participantes: [],
  };
}

// Converte graus decimais do GPS para o formato do documento oficial
// (graus/minutos/segundos com hemisfério), ex.: -10.0686 → S10º 04'07".
function decimalParaDMS(
  valor: number,
  positivo: string,
  negativo: string,
): string {
  const hemisferio = valor >= 0 ? positivo : negativo;
  const abs = Math.abs(valor);
  let graus = Math.floor(abs);
  const minutosFloat = (abs - graus) * 60;
  let minutos = Math.floor(minutosFloat);
  let segundos = Math.round((minutosFloat - minutos) * 60);
  if (segundos === 60) {
    segundos = 0;
    minutos += 1;
  }
  if (minutos === 60) {
    minutos = 0;
    graus += 1;
  }
  const mm = String(minutos).padStart(2, "0");
  const ss = String(segundos).padStart(2, "0");
  return `${hemisferio}${graus}º ${mm}'${ss}"`;
}

// Máscara dd/mm/aaaa enquanto digita.
function mascararData(valor: string): string {
  const d = valor.replace(/\D/g, "").slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
}

function baixarPdf(pdfBase64: string, nomeArquivo: string) {
  const bin = atob(pdfBase64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const blob = new Blob([bytes], { type: "application/pdf" });
  // No aplicativo Android o download por link não funciona: o arquivo é
  // gravado no aparelho e aberto na tela de compartilhamento.
  void baixarArquivo(blob, nomeArquivo);
}

function formatarDataHora(iso: string): string {
  const d = new Date(iso);
  const data = new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(d);
  const hora = new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
  return `${data} às ${hora}`;
}

function soHora(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

function mensagemErro(e: unknown): string {
  return e instanceof Error ? e.message : "Tente novamente.";
}

const inputCls =
  "w-full rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-base text-[var(--text)] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/30";
const labelCls = "block text-sm font-semibold text-[var(--text)] mb-1";

export function FichaVisitaModule({ onVoltar }: { onVoltar: () => void }) {
  const queryClient = useQueryClient();
  const [aba, setAba] = useState<"formulario" | "historico">("formulario");
  const [conteudo, setConteudo] = useState<Conteudo | null>(null);
  const [documentoId, setDocumentoId] = useState<number | null>(null);
  const [status, setStatus] = useState<StatusDoc>("rascunho");
  const [salvando, setSalvando] = useState(false);
  const [salvoAs, setSalvoAs] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [modalNovo, setModalNovo] = useState(false);
  const [confirmandoExclusao, setConfirmandoExclusao] = useState<number | null>(null);
  // Visualização x edição: cabeçalho e participantes aparecem como lista
  // para leitura; o formulário só abre ao tocar no lápis.
  const [editandoCabecalho, setEditandoCabecalho] = useState(false);
  const [editandoParticipante, setEditandoParticipante] = useState<number | null>(null);
  const [capturandoGps, setCapturandoGps] = useState<number | null>(null);
  const [erroGps, setErroGps] = useState<{ indice: number; mensagem: string } | null>(null);

  const inicializadoRef = useRef(false);
  const persistidoRef = useRef("");
  const novoAposSalvarRef = useRef(false);

  const rascunhoQuery = useQuery({
    queryKey: ["rascunho"],
    queryFn: () => api.getRascunho({}),
  });
  const historicoQuery = useQuery({
    queryKey: ["historico"],
    queryFn: () => api.listHistorico({}),
  });

  useEffect(() => {
    const d = rascunhoQuery.data;
    if (d && !inicializadoRef.current) {
      inicializadoRef.current = true;
      setConteudo(d.conteudo);
      setDocumentoId(d.documentoId);
      setStatus(d.status);
      persistidoRef.current = JSON.stringify({
        documentoId: d.documentoId,
        status: d.status,
        conteudo: d.conteudo,
      });
      // Documento em branco abre direto no formulário do cabeçalho; um
      // documento já preenchido abre em modo de visualização.
      const c = d.conteudo;
      const cabecalhoVazio =
        !c.capacitacao &&
        !c.visita &&
        !c.vistoria &&
        !c.escola &&
        c.tipoServico.trim() === "" &&
        c.municipio.trim() === "" &&
        c.endereco.trim() === "" &&
        c.local.trim() === "";
      setEditandoCabecalho(cabecalhoVazio);
      setEditandoParticipante(null);
      if (d.atualizadoEm) setSalvoAs(soHora(d.atualizadoEm));
    }
  }, [rascunhoQuery.data]);

  const salvarRascunhoMut = useMutation({
    mutationFn: async (args: {
      documentoId: number | null;
      status: StatusDoc;
      conteudo: Conteudo;
    }) => api.salvarRascunho(args),
    onSuccess: (res, vars) => {
      persistidoRef.current = JSON.stringify(vars);
      setSalvoAs(soHora(res.atualizadoEm));
      setSalvando(false);
    },
    onError: (e) => {
      setSalvando(false);
      setAviso(`Não foi possível salvar automaticamente. ${mensagemErro(e)}`);
    },
  });
  const salvarRascunhoRef = useRef(salvarRascunhoMut.mutate);
  salvarRascunhoRef.current = salvarRascunhoMut.mutate;

  // Salvamento automático: 900 ms depois da última alteração.
  useEffect(() => {
    if (!conteudo) return;
    const atual = JSON.stringify({ documentoId, status, conteudo });
    if (atual === persistidoRef.current) return;
    setSalvando(true);
    const t = setTimeout(() => {
      salvarRascunhoRef.current({ documentoId, status, conteudo });
    }, 900);
    return () => clearTimeout(t);
  }, [conteudo, documentoId, status]);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 6000);
    return () => clearTimeout(t);
  }, [aviso]);

  function atualizar(novo: Conteudo) {
    setConteudo(novo);
    if (status === "concluido") setStatus("rascunho");
  }

  const salvarHistoricoMut = useMutation({
    mutationFn: async () => {
      if (!conteudo) throw new Error("Formulário ainda não carregou.");
      return api.salvarNoHistorico({ documentoId, status, conteudo });
    },
    onSuccess: (res) => {
      setDocumentoId(res.id);
      persistidoRef.current = JSON.stringify({
        documentoId: res.id,
        status,
        conteudo,
      });
      setSalvoAs(soHora(res.atualizadoEm));
      setAviso("Documento salvo no Histórico.");
      // Estatística anônima: só a contagem de fichas salvas.
      track("ficha_saved");
      void queryClient.invalidateQueries({ queryKey: ["historico"] });
      if (novoAposSalvarRef.current) {
        novoAposSalvarRef.current = false;
        comecarNovo();
      }
    },
    onError: (e) => setAviso(`Não foi possível salvar no Histórico. ${mensagemErro(e)}`),
  });

  const concluirMut = useMutation({
    mutationFn: async () => {
      if (!conteudo) throw new Error("Formulário ainda não carregou.");
      return api.concluirESalvarPdf({ documentoId, conteudo });
    },
    onSuccess: (res) => {
      setDocumentoId(res.id);
      setStatus("concluido");
      persistidoRef.current = JSON.stringify({
        documentoId: res.id,
        status: "concluido" as StatusDoc,
        conteudo,
      });
      baixarPdf(res.pdfBase64, res.nomeArquivo);
      setAviso("Documento concluído e salvo no Histórico. O PDF foi gerado para download.");
      // Estatística anônima: só a contagem de PDFs gerados.
      track("pdf_generated", { module: "ficha" });
      void queryClient.invalidateQueries({ queryKey: ["historico"] });
    },
    onError: (e) => setAviso(`Não foi possível concluir. ${mensagemErro(e)}`),
  });

  const abrirMut = useMutation({
    mutationFn: async (id: number) => api.abrirDocumento({ id }),
    onSuccess: (res) => {
      setConteudo(res.conteudo);
      setDocumentoId(res.documentoId);
      setStatus(res.status);
      persistidoRef.current = JSON.stringify({
        documentoId: res.documentoId,
        status: res.status,
        conteudo: res.conteudo,
      });
      if (res.atualizadoEm) setSalvoAs(soHora(res.atualizadoEm));
      setEditandoCabecalho(false);
      setEditandoParticipante(null);
      setAba("formulario");
      setAviso("Documento aberto. Toque no lápis de uma seção ou de um participante para editar.");
    },
    onError: (e) => setAviso(`Não foi possível abrir o documento. ${mensagemErro(e)}`),
  });

  const excluirMut = useMutation({
    mutationFn: async (id: number) => api.excluirDocumento({ id }),
    onSuccess: (_res, id) => {
      if (id === documentoId) setDocumentoId(null);
      setConfirmandoExclusao(null);
      setAviso("Documento excluído do Histórico.");
      void queryClient.invalidateQueries({ queryKey: ["historico"] });
    },
    onError: (e) => setAviso(`Não foi possível excluir. ${mensagemErro(e)}`),
  });

  const pdfHistoricoMut = useMutation({
    mutationFn: async (id: number) => api.gerarPdfDocumento({ id }),
    onSuccess: (res) => {
      baixarPdf(res.pdfBase64, res.nomeArquivo);
      // Estatística anônima: só a contagem de PDFs gerados.
      track("pdf_generated", { module: "ficha" });
    },
    onError: (e) => setAviso(`Não foi possível gerar o PDF. ${mensagemErro(e)}`),
  });

  function comecarNovo() {
    const branco = conteudoEmBranco();
    setConteudo(branco);
    setDocumentoId(null);
    setStatus("rascunho");
    setModalNovo(false);
    setEditandoCabecalho(true);
    setEditandoParticipante(null);
    setAviso("Novo documento em branco iniciado.");
  }

  const temConteudo =
    conteudo != null &&
    (conteudo.tipoServico.trim() !== "" ||
      conteudo.municipio.trim() !== "" ||
      conteudo.endereco.trim() !== "" ||
      conteudo.local.trim() !== "" ||
      conteudo.capacitacao ||
      conteudo.visita ||
      conteudo.vistoria ||
      conteudo.escola ||
      conteudo.participantes.some(
        (p) =>
          p.nome.trim() !== "" ||
          p.rgCpf.trim() !== "" ||
          p.dataNascimento.trim() !== "" ||
          p.lat.trim() !== "" ||
          p.long.trim() !== "" ||
          p.data.trim() !== "",
      ));

  function aoClicarNovo() {
    if (!temConteudo) {
      comecarNovo();
    } else {
      setModalNovo(true);
    }
  }

  function atualizarParticipante(indice: number, patch: Partial<Participante>) {
    if (!conteudo) return;
    const participantes = conteudo.participantes.map((p, i) =>
      i === indice ? { ...p, ...patch } : p,
    );
    atualizar({ ...conteudo, participantes });
  }

  function adicionarParticipante() {
    if (!conteudo || conteudo.participantes.length >= MAX_PARTICIPANTES) return;
    const novoIndice = conteudo.participantes.length;
    atualizar({
      ...conteudo,
      participantes: [...conteudo.participantes, participanteEmBranco()],
    });
    // O participante recém-adicionado já abre no formulário de edição.
    setEditandoParticipante(novoIndice);
  }

  function removerParticipante(indice: number) {
    if (!conteudo) return;
    atualizar({
      ...conteudo,
      participantes: conteudo.participantes.filter((_, i) => i !== indice),
    });
    setEditandoParticipante((atual) => {
      if (atual == null || atual === indice) return null;
      return atual > indice ? atual - 1 : atual;
    });
  }

  // Captura opcional das coordenadas pelo localizador do aparelho: preenche
  // Lat/Long do participante no formato do documento. Se o localizador
  // estiver desligado ou sem permissão, o usuário digita manualmente.
  function capturarCoordenadas(indice: number) {
    setErroGps(null);
    if (!("geolocation" in navigator)) {
      setErroGps({
        indice,
        mensagem:
          "Este aparelho não oferece localização. Digite as coordenadas nos campos acima.",
      });
      return;
    }
    setCapturandoGps(indice);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCapturandoGps(null);
        atualizarParticipante(indice, {
          lat: decimalParaDMS(pos.coords.latitude, "N", "S"),
          long: decimalParaDMS(pos.coords.longitude, "E", "W"),
        });
      },
      (erro) => {
        setCapturandoGps(null);
        setErroGps({
          indice,
          mensagem:
            erro.code === erro.PERMISSION_DENIED
              ? "Localização não autorizada. Ative o localizador do aparelho ou digite as coordenadas nos campos acima."
              : "Não foi possível obter a localização agora. Digite as coordenadas nos campos acima.",
        });
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  }

  const operacoesMarcadas = conteudo
    ? (
        [
          ["capacitacao", "Capacitação"],
          ["visita", "Visita"],
          ["vistoria", "Vistoria"],
          ["escola", "Escola"],
        ] as const
      )
        .filter(([chave]) => conteudo[chave])
        .map(([, rotulo]) => rotulo)
    : [];

  const ocupado =
    salvarHistoricoMut.isPending || concluirMut.isPending || abrirMut.isPending;

  return (
    <div className="bg-[var(--bg)] text-[var(--text)]">
      {/* Barra superior: voltar + abas + situação */}
      <div className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg)] pt-safe">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-2 px-4 py-3">
          <button
            type="button"
            onClick={onVoltar}
            aria-label="Voltar à tela inicial"
            className="flex min-h-10 items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm font-semibold text-[var(--text)]"
          >
            <ArrowLeft className="size-4" aria-hidden />
            Início
          </button>
          <div
            role="tablist"
            aria-label="Seções do aplicativo"
            className="flex rounded-full border border-[var(--border)] bg-[var(--surface)] p-1"
          >
            <button
              role="tab"
              aria-selected={aba === "formulario"}
              onClick={() => setAba("formulario")}
              className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold ${
                aba === "formulario"
                  ? "bg-[var(--accent)] text-white"
                  : "text-[var(--dim)]"
              }`}
            >
              <Pencil className="size-4" aria-hidden />
              Formulário
            </button>
            <button
              role="tab"
              aria-selected={aba === "historico"}
              onClick={() => setAba("historico")}
              className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold ${
                aba === "historico"
                  ? "bg-[var(--accent)] text-white"
                  : "text-[var(--dim)]"
              }`}
            >
              <History className="size-4" aria-hidden />
              Histórico
            </button>
          </div>
          <div className="ms-auto flex items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                status === "concluido"
                  ? "bg-[var(--gold)]/20 text-[var(--gold)]"
                  : "bg-[var(--surface-alt)] text-[var(--dim)]"
              }`}
            >
              {status === "concluido" ? "Concluído" : "Rascunho"}
            </span>
            <span className="flex items-center gap-1 text-xs text-[var(--dim)]" aria-live="polite">
              {salvando ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" aria-hidden />
                  Salvando…
                </>
              ) : salvoAs ? (
                <>Salvo automaticamente às {salvoAs}</>
              ) : null}
            </span>
          </div>
        </div>
      </div>

      {aviso && (
        <div className="mx-auto max-w-3xl px-4 pt-3">
          <p
            role="status"
            className="flex items-start gap-2 rounded-[var(--radius)] border border-[var(--accent)]/40 bg-[var(--surface)] px-3 py-2 text-sm"
          >
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[var(--accent)]" aria-hidden />
            {aviso}
          </p>
        </div>
      )}

      <main className="mx-auto max-w-3xl px-4 pb-6">
        {aba === "formulario" ? (
          conteudo == null ? (
            <p className="flex items-center gap-2 py-16 text-[var(--dim)]">
              <Loader2 className="size-5 animate-spin" aria-hidden />
              Carregando o formulário…
            </p>
          ) : (
            <>
              {/* Cabeçalho do documento */}
              <section aria-labelledby="titulo-cabecalho" className="pt-4">
                <h1 id="titulo-cabecalho" className="text-xl font-extrabold tracking-tight">
                  Controle de Comunitários
                </h1>
                <p className="mt-0.5 text-sm text-[var(--dim)]">
                  Polícia Militar do Estado do Acre — BPA · Lista de ouvintes/participantes
                </p>

                <div className="mt-4 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4">
                  <div className="flex items-center gap-2">
                    <h2 className="flex-1 text-sm font-bold">Dados da operação</h2>
                    {editandoCabecalho ? (
                      <button
                        type="button"
                        onClick={() => setEditandoCabecalho(false)}
                        className="flex min-h-9 items-center gap-1.5 rounded-full bg-[var(--accent)] px-3.5 py-1.5 text-sm font-bold text-white"
                      >
                        <Check className="size-4" aria-hidden />
                        Concluir edição
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setEditandoCabecalho(true)}
                        aria-label="Editar dados da operação"
                        className="flex min-h-9 items-center gap-1.5 rounded-full border border-[var(--accent)] px-3.5 py-1.5 text-sm font-bold text-[var(--accent-strong)]"
                      >
                        <Pencil className="size-4" aria-hidden />
                        Editar
                      </button>
                    )}
                  </div>

                  {editandoCabecalho ? (
                    <>
                      <fieldset className="mt-3">
                        <legend className={labelCls}>Tipo de operação</legend>
                        <div className="flex flex-wrap gap-2">
                          {(
                            [
                              ["capacitacao", "Capacitação"],
                              ["visita", "Visita"],
                              ["vistoria", "Vistoria"],
                              ["escola", "Escola"],
                            ] as const
                          ).map(([chave, rotulo]) => (
                            <label
                              key={chave}
                              className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-semibold ${
                                conteudo[chave]
                                  ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--accent-strong)]"
                                  : "border-[var(--border)] text-[var(--dim)]"
                              }`}
                            >
                              <input
                                type="checkbox"
                                className="size-5 accent-[var(--accent)]"
                                checked={conteudo[chave]}
                                onChange={(e) =>
                                  atualizar({ ...conteudo, [chave]: e.target.checked })
                                }
                              />
                              {rotulo}
                            </label>
                          ))}
                        </div>
                      </fieldset>

                      <div className="mt-4 grid gap-4 sm:grid-cols-2">
                        <div>
                          <label htmlFor="tipo-servico" className={labelCls}>
                            Tipo de serviço
                          </label>
                          <input
                            id="tipo-servico"
                            className={inputCls}
                            {...FIELDS.salvarRascunho.conteudo.tipoServico}
                            value={conteudo.tipoServico}
                            onChange={(e) =>
                              atualizar({ ...conteudo, tipoServico: e.target.value })
                            }
                            placeholder="Ex.: Visita comunitária operação"
                          />
                        </div>
                        <div>
                          <label htmlFor="municipio" className={labelCls}>
                            Município
                          </label>
                          <input
                            id="municipio"
                            className={inputCls}
                            {...FIELDS.salvarRascunho.conteudo.municipio}
                            value={conteudo.municipio}
                            onChange={(e) =>
                              atualizar({ ...conteudo, municipio: e.target.value })
                            }
                            placeholder="Ex.: Rio Branco"
                          />
                        </div>
                        <div>
                          <label htmlFor="endereco" className={labelCls}>
                            Endereço
                          </label>
                          <input
                            id="endereco"
                            className={inputCls}
                            {...FIELDS.salvarRascunho.conteudo.endereco}
                            value={conteudo.endereco}
                            onChange={(e) =>
                              atualizar({ ...conteudo, endereco: e.target.value })
                            }
                            placeholder="Ex.: Transacreana/Rio Branco/Bujari"
                          />
                        </div>
                        <div>
                          <label htmlFor="regional" className={labelCls}>
                            Regional
                          </label>
                          <input
                            id="regional"
                            className={inputCls}
                            {...FIELDS.salvarRascunho.conteudo.local}
                            value={conteudo.local}
                            onChange={(e) => atualizar({ ...conteudo, local: e.target.value })}
                            placeholder="Ex.: Regional Baixo Acre"
                          />
                        </div>
                      </div>
                    </>
                  ) : (
                    <dl className="mt-3 grid gap-3">
                      <div>
                        <dt className={labelCls}>Tipo de operação</dt>
                        <dd>
                          {operacoesMarcadas.length > 0 ? (
                            <span className="flex flex-wrap gap-1.5">
                              {operacoesMarcadas.map((op) => (
                                <span
                                  key={op}
                                  className="rounded-full bg-[var(--accent)]/10 px-3 py-1 text-sm font-semibold text-[var(--accent-strong)]"
                                >
                                  {op}
                                </span>
                              ))}
                            </span>
                          ) : (
                            <span className="text-[var(--dim)]">Não informado</span>
                          )}
                        </dd>
                      </div>
                      {(
                        [
                          ["Tipo de serviço", conteudo.tipoServico],
                          ["Município", conteudo.municipio],
                          ["Endereço", conteudo.endereco],
                          ["Regional", conteudo.local],
                        ] as const
                      ).map(([rotulo, valor]) => (
                        <div key={rotulo}>
                          <dt className={labelCls}>{rotulo}</dt>
                          <dd
                            className={
                              valor.trim() !== ""
                                ? "font-medium break-words"
                                : "text-[var(--dim)]"
                            }
                          >
                            {valor.trim() !== "" ? valor : "Não informado"}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </div>
              </section>

              {/* Participantes */}
              <section aria-labelledby="titulo-participantes" className="pt-6">
                <div className="flex flex-wrap items-baseline gap-2">
                  <h2 id="titulo-participantes" className="text-lg font-bold">
                    Lista de Ouvintes/Participantes
                  </h2>
                  <span className="text-sm text-[var(--dim)]">
                    {conteudo.participantes.length} de {MAX_PARTICIPANTES}
                  </span>
                </div>

                <div className="mt-3 flex flex-col gap-3">
                  {conteudo.participantes.length === 0 && (
                    <p className="rounded-[var(--radius)] border border-dashed border-[var(--border)] bg-[var(--surface)] px-4 py-6 text-center text-sm text-[var(--dim)]">
                      Nenhum participante adicionado ainda. Toque em “Adicionar
                      participante” para começar a lista.
                    </p>
                  )}
                  {conteudo.participantes.map((p, i) => {
                    const editando = editandoParticipante === i;
                    const detalhes: [string, string][] = [];
                    if (p.rgCpf.trim() !== "") detalhes.push(["RG/CPF", p.rgCpf]);
                    if (p.dataNascimento.trim() !== "")
                      detalhes.push(["Data de Nascimento", p.dataNascimento]);
                    if (p.lat.trim() !== "" || p.long.trim() !== "")
                      detalhes.push([
                        "Coordenadas geográficas",
                        [p.lat, p.long]
                          .filter((v) => v.trim() !== "")
                          .join("  ·  "),
                      ]);
                    if (p.genero !== "") detalhes.push(["Gênero", p.genero]);
                    if (p.data.trim() !== "") detalhes.push(["Data da visita", p.data]);
                    return (
                      <article
                        key={i}
                        className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4"
                        aria-label={`Participante ${i + 1}`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-sm font-bold text-white">
                            {i + 1}
                          </span>
                          <span className="min-w-0 flex-1 truncate font-semibold">
                            {p.nome.trim() !== "" ? p.nome : `Participante ${i + 1}`}
                          </span>
                          {editando ? (
                            <button
                              type="button"
                              aria-label={`Concluir edição do participante ${i + 1}`}
                              onClick={() => setEditandoParticipante(null)}
                              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-white"
                            >
                              <Check className="size-5" aria-hidden />
                            </button>
                          ) : (
                            <button
                              type="button"
                              aria-label={`Editar participante ${i + 1}`}
                              onClick={() => setEditandoParticipante(i)}
                              className="flex size-9 shrink-0 items-center justify-center rounded-full border border-[var(--accent)] text-[var(--accent-strong)]"
                            >
                              <Pencil className="size-4.5" aria-hidden />
                            </button>
                          )}
                          <button
                            type="button"
                            aria-label={`Remover participante ${i + 1}`}
                            onClick={() => removerParticipante(i)}
                            className="flex size-9 shrink-0 items-center justify-center rounded-full text-[var(--danger)] hover:bg-[var(--danger)]/10"
                          >
                            <Trash2 className="size-5" aria-hidden />
                          </button>
                        </div>

                        {editando ? (
                          <div className="mt-3 grid gap-3">
                            <div>
                              <label htmlFor={`p${i}-nome`} className={labelCls}>
                                Nome
                              </label>
                              <input
                                id={`p${i}-nome`}
                                className={inputCls}
                                {...FIELDS.salvarRascunho.conteudo.participantes.nome}
                                value={p.nome}
                                onChange={(e) =>
                                  atualizarParticipante(i, { nome: e.target.value })
                                }
                                placeholder="Nome completo"
                                autoComplete="off"
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <label htmlFor={`p${i}-rg`} className={labelCls}>
                                  RG/CPF
                                </label>
                                <input
                                  id={`p${i}-rg`}
                                  className={inputCls}
                                  {...FIELDS.salvarRascunho.conteudo.participantes.rgCpf}
                                  value={p.rgCpf}
                                  onChange={(e) =>
                                    atualizarParticipante(i, { rgCpf: e.target.value })
                                  }
                                  placeholder="000.000.000-00"
                                  autoComplete="off"
                                />
                              </div>
                              <div>
                                <label htmlFor={`p${i}-nasc`} className={labelCls}>
                                  Data de Nascimento
                                </label>
                                <input
                                  id={`p${i}-nasc`}
                                  className={inputCls}
                                  value={p.dataNascimento}
                                  onChange={(e) =>
                                    atualizarParticipante(i, {
                                      dataNascimento: mascararData(e.target.value),
                                    })
                                  }
                                  placeholder="dd/mm/aaaa"
                                  inputMode="numeric"
                                  autoComplete="off"
                                />
                              </div>
                              <div>
                                <label htmlFor={`p${i}-lat`} className={labelCls}>
                                  Coordenadas Lat
                                </label>
                                <input
                                  id={`p${i}-lat`}
                                  className={inputCls}
                                  {...FIELDS.salvarRascunho.conteudo.participantes.lat}
                                  value={p.lat}
                                  onChange={(e) =>
                                    atualizarParticipante(i, { lat: e.target.value })
                                  }
                                  placeholder="Ex.: S10º 04'07&quot;"
                                  autoComplete="off"
                                />
                              </div>
                              <div>
                                <label htmlFor={`p${i}-long`} className={labelCls}>
                                  Coordenadas Long
                                </label>
                                <input
                                  id={`p${i}-long`}
                                  className={inputCls}
                                  {...FIELDS.salvarRascunho.conteudo.participantes.long}
                                  value={p.long}
                                  onChange={(e) =>
                                    atualizarParticipante(i, { long: e.target.value })
                                  }
                                  placeholder="Ex.: W68º 53'59&quot;"
                                  autoComplete="off"
                                />
                              </div>
                            </div>

                            <div>
                              <button
                                type="button"
                                onClick={() => capturarCoordenadas(i)}
                                disabled={capturandoGps === i}
                                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--radius)] border border-[var(--accent)] px-3 py-2 text-sm font-bold text-[var(--accent-strong)] disabled:opacity-50"
                              >
                                {capturandoGps === i ? (
                                  <Loader2 className="size-4.5 animate-spin" aria-hidden />
                                ) : (
                                  <LocateFixed className="size-4.5" aria-hidden />
                                )}
                                {capturandoGps === i
                                  ? "Obtendo localização…"
                                  : "Capturar coordenadas pelo GPS do aparelho"}
                              </button>
                              <p className="mt-1.5 text-xs text-[var(--dim)]">
                                Opcional: preenche Lat e Long com a posição atual, se o
                                localizador do aparelho estiver ativo. Você também pode
                                digitar as coordenadas nos campos acima.
                              </p>
                              {erroGps && erroGps.indice === i && (
                                <p role="alert" className="mt-1.5 text-xs font-semibold text-[var(--danger)]">
                                  {erroGps.mensagem}
                                </p>
                              )}
                            </div>

                            <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
                              <fieldset>
                                <legend className={labelCls}>Gênero</legend>
                                <div className="flex gap-1.5" role="group" aria-label={`Gênero do participante ${i + 1}`}>
                                  {(["M", "F", "Outro"] as const).map((g) => (
                                    <button
                                      key={g}
                                      type="button"
                                      aria-pressed={p.genero === g}
                                      onClick={() =>
                                        atualizarParticipante(i, {
                                          genero: p.genero === g ? "" : g,
                                        })
                                      }
                                      className={`min-h-11 rounded-full border px-4 py-2 text-sm font-semibold ${
                                        p.genero === g
                                          ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                                          : "border-[var(--border)] text-[var(--dim)]"
                                      }`}
                                    >
                                      {g}
                                    </button>
                                  ))}
                                </div>
                              </fieldset>
                              <div>
                                <label htmlFor={`p${i}-data`} className={labelCls}>
                                  Data da visita
                                </label>
                                <input
                                  id={`p${i}-data`}
                                  className={inputCls}
                                  value={p.data}
                                  onChange={(e) =>
                                    atualizarParticipante(i, {
                                      data: mascararData(e.target.value),
                                    })
                                  }
                                  placeholder="dd/mm/aaaa"
                                  inputMode="numeric"
                                  autoComplete="off"
                                />
                              </div>
                            </div>

                            <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm font-semibold">
                              <input
                                type="checkbox"
                                className="size-5 accent-[var(--accent)]"
                                checked={p.comRibeirinha}
                                onChange={(e) =>
                                  atualizarParticipante(i, {
                                    comRibeirinha: e.target.checked,
                                  })
                                }
                              />
                              Com. Ribeirinha
                            </label>

                            <button
                              type="button"
                              onClick={() => setEditandoParticipante(null)}
                              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-3 py-2 text-sm font-bold text-white"
                            >
                              <Check className="size-4.5" aria-hidden />
                              Concluir edição
                            </button>
                          </div>
                        ) : detalhes.length === 0 && !p.comRibeirinha ? (
                          <p className="mt-3 text-sm text-[var(--dim)]">
                            Nenhum dado preenchido ainda. Toque no lápis para preencher
                            este participante.
                          </p>
                        ) : (
                          <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2.5">
                            {detalhes.map(([rotulo, valor]) => (
                              <div
                                key={rotulo}
                                className={
                                  rotulo === "Coordenadas geográficas"
                                    ? "col-span-2"
                                    : undefined
                                }
                              >
                                <dt className="text-xs font-semibold text-[var(--dim)]">
                                  {rotulo}
                                </dt>
                                <dd className="font-medium break-words">{valor}</dd>
                              </div>
                            ))}
                            {p.comRibeirinha && (
                              <div>
                                <dt className="text-xs font-semibold text-[var(--dim)]">
                                  Com. Ribeirinha
                                </dt>
                                <dd className="font-medium">Sim</dd>
                              </div>
                            )}
                          </dl>
                        )}
                      </article>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={adicionarParticipante}
                  disabled={conteudo.participantes.length >= MAX_PARTICIPANTES}
                  className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-[var(--radius)] border-2 border-dashed border-[var(--accent)]/50 px-4 py-3 font-bold text-[var(--accent-strong)] disabled:opacity-40"
                >
                  <Plus className="size-5" aria-hidden />
                  Adicionar participante
                </button>
                {conteudo.participantes.length >= MAX_PARTICIPANTES && (
                  <p className="mt-2 text-center text-sm text-[var(--dim)]">
                    Limite de {MAX_PARTICIPANTES} participantes atingido — é o total de
                    linhas do documento oficial.
                  </p>
                )}
              </section>

              {/* Barra de ações */}
              <div className="sticky bottom-0 z-20 -mx-4 mt-6 border-t border-[var(--border)] bg-[var(--bg)] px-4 py-3 pb-safe">
                <div className="mx-auto flex max-w-3xl flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => concluirMut.mutate()}
                    disabled={ocupado}
                    className="flex min-h-12 w-full items-center justify-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-4 py-3 font-bold text-white disabled:opacity-50"
                  >
                    {concluirMut.isPending ? (
                      <Loader2 className="size-5 animate-spin" aria-hidden />
                    ) : (
                      <Download className="size-5" aria-hidden />
                    )}
                    Concluir e Salvar em PDF
                  </button>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => salvarHistoricoMut.mutate()}
                      disabled={ocupado}
                      className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--surface)] px-4 py-3 font-bold text-[var(--accent-strong)] disabled:opacity-50"
                    >
                      {salvarHistoricoMut.isPending ? (
                        <Loader2 className="size-5 animate-spin" aria-hidden />
                      ) : (
                        <Save className="size-5" aria-hidden />
                      )}
                      Salvar no Histórico
                    </button>
                    <button
                      type="button"
                      onClick={aoClicarNovo}
                      disabled={ocupado}
                      className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] px-4 py-3 font-bold text-[var(--text)] disabled:opacity-50"
                    >
                      <FilePlus2 className="size-5" aria-hidden />
                      Novo documento
                    </button>
                  </div>
                </div>
              </div>
            </>
          )
        ) : (
          /* ---------------- Histórico ---------------- */
          <section aria-labelledby="titulo-historico" className="pt-4">
            <h1 id="titulo-historico" className="text-xl font-extrabold tracking-tight">
              Histórico de arquivos gerados
            </h1>
            {historicoQuery.isPending ? (
              <p className="flex items-center gap-2 py-12 text-[var(--dim)]">
                <Loader2 className="size-5 animate-spin" aria-hidden />
                Carregando o histórico…
              </p>
            ) : historicoQuery.isError ? (
              <p className="py-12 text-[var(--danger)]">
                Não foi possível carregar o histórico.{" "}
                <button
                  type="button"
                  className="font-bold underline"
                  onClick={() => void historicoQuery.refetch()}
                >
                  Tentar novamente
                </button>
              </p>
            ) : (historicoQuery.data?.documentos.length ?? 0) === 0 ? (
              <p className="mt-4 rounded-[var(--radius)] border border-dashed border-[var(--border)] bg-[var(--surface)] px-4 py-8 text-center text-sm text-[var(--dim)]">
                Nenhum documento no histórico ainda. Preencha o formulário e toque em
                “Salvar no Histórico” ou “Concluir e Salvar em PDF”.
              </p>
            ) : (
              <ul className="mt-4 flex flex-col gap-3">
                {historicoQuery.data?.documentos.map((doc: HistoricoItem) => (
                  <li
                    key={doc.id}
                    className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4"
                  >
                    <div className="flex flex-wrap items-start gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-bold">{doc.titulo}</p>
                        <p className="mt-0.5 text-sm text-[var(--dim)]">
                          Atualizado em {formatarDataHora(doc.atualizadoEm)} ·{" "}
                          {doc.totalParticipantes}{" "}
                          {doc.totalParticipantes === 1
                            ? "participante preenchido"
                            : "participantes preenchidos"}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                          doc.status === "concluido"
                            ? "bg-[var(--gold)]/20 text-[var(--gold)]"
                            : "bg-[var(--surface-alt)] text-[var(--dim)]"
                        }`}
                      >
                        {doc.status === "concluido" ? "Concluído" : "Rascunho"}
                      </span>
                    </div>
                    {confirmandoExclusao === doc.id ? (
                      <div className="mt-3 rounded-[var(--radius)] border border-[var(--danger)]/40 bg-[var(--danger)]/5 p-3">
                        <p className="flex items-start gap-2 text-sm font-semibold">
                          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-[var(--danger)]" aria-hidden />
                          Excluir “{doc.titulo}” do histórico? Essa ação não pode ser
                          desfeita.
                        </p>
                        <div className="mt-3 flex gap-2">
                          <button
                            type="button"
                            onClick={() => excluirMut.mutate(doc.id)}
                            disabled={excluirMut.isPending}
                            className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-[var(--radius)] bg-[var(--danger)] px-3 py-2 text-sm font-bold text-white disabled:opacity-50"
                          >
                            {excluirMut.isPending ? (
                              <Loader2 className="size-4 animate-spin" aria-hidden />
                            ) : (
                              <Trash2 className="size-4" aria-hidden />
                            )}
                            Confirmar exclusão
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmandoExclusao(null)}
                            className="flex min-h-11 flex-1 items-center justify-center rounded-[var(--radius)] border border-[var(--border)] px-3 py-2 text-sm font-bold"
                          >
                            Cancelar
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => abrirMut.mutate(doc.id)}
                          disabled={abrirMut.isPending}
                          className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-3 py-2 text-sm font-bold text-white disabled:opacity-50"
                        >
                          <Pencil className="size-4" aria-hidden />
                          Abrir e editar
                        </button>
                        <button
                          type="button"
                          onClick={() => pdfHistoricoMut.mutate(doc.id)}
                          disabled={pdfHistoricoMut.isPending}
                          className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-[var(--radius)] border border-[var(--accent)] px-3 py-2 text-sm font-bold text-[var(--accent-strong)] disabled:opacity-50"
                        >
                          <Download className="size-4" aria-hidden />
                          Gerar PDF
                        </button>
                        <button
                          type="button"
                          aria-label={`Excluir ${doc.titulo} do histórico`}
                          onClick={() => setConfirmandoExclusao(doc.id)}
                          className="flex min-h-11 items-center justify-center gap-2 rounded-[var(--radius)] border border-[var(--border)] px-3 py-2 text-sm font-bold text-[var(--danger)]"
                        >
                          <Trash2 className="size-4" aria-hidden />
                          Excluir
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </main>

      {/* Modal: novo documento */}
      {modalNovo && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-novo-titulo"
        >
          <div className="w-full max-w-md rounded-[var(--radius)] bg-[var(--surface)] p-5 shadow-xl">
            <div className="flex items-start gap-2">
              <h2 id="modal-novo-titulo" className="flex-1 text-lg font-bold">
                Começar um novo documento?
              </h2>
              <button
                type="button"
                aria-label="Fechar"
                onClick={() => setModalNovo(false)}
                className="flex size-9 items-center justify-center rounded-full text-[var(--dim)]"
              >
                <X className="size-5" aria-hidden />
              </button>
            </div>
            <p className="mt-2 text-sm text-[var(--dim)]">
              {documentoId == null
                ? "O documento atual ainda não está no Histórico. Se começar um novo agora, o conteúdo atual será substituído pelo formulário em branco."
                : "O documento atual já está salvo no Histórico e pode ser reaberto de lá. O formulário será limpo para um novo documento."}
            </p>
            <div className="mt-4 flex flex-col gap-2">
              {documentoId == null && (
                <button
                  type="button"
                  disabled={salvarHistoricoMut.isPending}
                  onClick={() => {
                    novoAposSalvarRef.current = true;
                    salvarHistoricoMut.mutate();
                  }}
                  className="flex min-h-12 items-center justify-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-4 py-3 font-bold text-white disabled:opacity-50"
                >
                  <Save className="size-5" aria-hidden />
                  Salvar no Histórico e começar novo
                </button>
              )}
              <button
                type="button"
                onClick={comecarNovo}
                className="flex min-h-12 items-center justify-center gap-2 rounded-[var(--radius)] border border-[var(--border)] px-4 py-3 font-bold"
              >
                <FilePlus2 className="size-5" aria-hidden />
                {documentoId == null
                  ? "Descartar e começar novo"
                  : "Começar novo documento"}
              </button>
              <button
                type="button"
                onClick={() => setModalNovo(false)}
                className="min-h-12 px-4 py-3 font-bold text-[var(--dim)]"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
