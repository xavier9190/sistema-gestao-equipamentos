"use client";

import type { EquipamentoStatus, OcorrenciaTipo } from "@prisma/client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { EmprestimoStatusBadge } from "@/components/status-badges";
import { formatarCodigoEquipamento } from "@/lib/codigo-interno";
import { STATUS_EQUIPAMENTO_UI } from "@/lib/equipamento-labels";
import { OCORRENCIA_TIPO_LABEL } from "@/lib/ocorrencia";
import type { PainelResumo } from "@/lib/painel";

type AbaPainel =
  | "TODOS_EQUIPAMENTOS"
  | "DISPONIVEL"
  | "EMPRESTADO"
  | "EM_MANUTENCAO"
  | "EXTRAVIADO"
  | "OCORRENCIAS"
  | "ATRASADOS";

type FiltroPendencia = "TODOS" | "ATRASADOS" | "EM_ABERTO";

interface EquipamentoPainelDTO {
  id: string;
  nome: string;
  codigoPatrimonio: string | null;
  codigoInterno: string | null;
  localizacao: string;
  status: EquipamentoStatus;
  emprestavel: boolean;
  categoria: {
    id: string;
    nome: string;
  };
  equipamentoPrincipal: {
    id: string;
    nome: string;
    codigoPatrimonio: string | null;
    codigoInterno: string | null;
  } | null;
}

interface OcorrenciaPainelDTO {
  id: string;
  equipamentoId: string;
  tipo: OcorrenciaTipo;
  descricao: string;
  deveRepor: boolean;
  criadoEm: string;
  equipamento: {
    id: string;
    nome: string;
    codigoPatrimonio: string | null;
    codigoInterno: string | null;
    status: string;
  };
  responsavel: {
    id: string;
    nome: string;
    matricula: string;
    contato: string;
  } | null;
}

const AUTO_REFRESH_MS = 30_000;
const LIMITE_ITENS_PAINEL = 10;

const EQUIPAMENTO_ABA_CONFIG: Record<
  "TODOS_EQUIPAMENTOS" | "DISPONIVEL" | "EM_MANUTENCAO" | "EXTRAVIADO",
  {
    titulo: string;
    subtitulo: string;
    apiStatus?: EquipamentoStatus;
    paginaHref: string;
    vazioMsg: string;
  }
> = {
  TODOS_EQUIPAMENTOS: {
    titulo: "Equipamentos",
    subtitulo:
      "Visão geral de todos os itens cadastrados. Para filtros avançados, abra a página completa.",
    paginaHref: "/equipamentos",
    vazioMsg: "Nenhum equipamento cadastrado ainda.",
  },
  DISPONIVEL: {
    titulo: "Equipamentos disponíveis",
    subtitulo:
      "Itens livres no acervo prontos para retirada imediata ou consulta.",
    apiStatus: "DISPONIVEL",
    paginaHref: "/equipamentos?status=DISPONIVEL",
    vazioMsg: "Nenhum equipamento disponível no momento.",
  },
  EM_MANUTENCAO: {
    titulo: "Equipamentos em manutenção",
    subtitulo:
      "Itens temporariamente indisponíveis aguardando reparo ou avaliação.",
    apiStatus: "EM_MANUTENCAO",
    paginaHref: "/equipamentos?status=EM_MANUTENCAO",
    vazioMsg: "Nenhum equipamento em manutenção no momento.",
  },
  EXTRAVIADO: {
    titulo: "Equipamentos extraviados",
    subtitulo:
      "Itens com registro de perda aguardando localização ou reposição.",
    apiStatus: "EXTRAVIADO",
    paginaHref: "/equipamentos?status=EXTRAVIADO",
    vazioMsg: "Nenhum equipamento extraviado no momento.",
  },
};

function isAbaEquipamento(
  aba: AbaPainel
): aba is "TODOS_EQUIPAMENTOS" | "DISPONIVEL" | "EM_MANUTENCAO" | "EXTRAVIADO" {
  return (
    aba === "TODOS_EQUIPAMENTOS" ||
    aba === "DISPONIVEL" ||
    aba === "EM_MANUTENCAO" ||
    aba === "EXTRAVIADO"
  );
}

function formatDateTime(iso: string | null): string {
  if (!iso) return "Sem previsão";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

export function PainelSituacao() {
  const [resumo, setResumo] = useState<PainelResumo | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [abaAtiva, setAbaAtiva] = useState<AbaPainel>("EMPRESTADO");
  const [filtroPendencia, setFiltroPendencia] =
    useState<FiltroPendencia>("TODOS");
  const [mostrarTodasPendencias, setMostrarTodasPendencias] = useState(false);

  const [equipamentos, setEquipamentos] = useState<EquipamentoPainelDTO[]>([]);
  const [loadingEquipamentos, setLoadingEquipamentos] = useState(false);
  const [erroEquipamentos, setErroEquipamentos] = useState<string | null>(null);
  const [buscaEquipamento, setBuscaEquipamento] = useState("");

  const [ocorrencias, setOcorrencias] = useState<OcorrenciaPainelDTO[]>([]);
  const [loadingOcorrencias, setLoadingOcorrencias] = useState(false);
  const [erroOcorrencias, setErroOcorrencias] = useState<string | null>(null);
  const [somenteReposicao, setSomenteReposicao] = useState(false);
  const [concluindoOcorrenciaId, setConcluindoOcorrenciaId] = useState<
    string | null
  >(null);

  const carregarPainel = useCallback(async (signal?: AbortSignal) => {
    setRefreshing(true);
    setErrorMsg(null);
    let aborted = false;
    try {
      const res = await fetch("/api/painel", {
        cache: "no-store",
        signal,
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
      } & Partial<PainelResumo>;

      if (!res.ok || !data.ok || !data.contadores || !data.pendencias) {
        setErrorMsg(data.message ?? "Erro ao carregar painel de situação.");
        return;
      }

      setResumo({
        atualizadoEm: data.atualizadoEm ?? new Date().toISOString(),
        contadores: data.contadores,
        pendencias: data.pendencias,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        aborted = true;
        return;
      }
      setErrorMsg("Falha de comunicação ao atualizar o painel.");
    } finally {
      if (!aborted) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  const carregarEquipamentos = useCallback(
    async (status?: EquipamentoStatus, signal?: AbortSignal) => {
      setLoadingEquipamentos(true);
      setErroEquipamentos(null);
      let aborted = false;
      try {
        const url = status
          ? `/api/equipamentos?status=${encodeURIComponent(status)}`
          : "/api/equipamentos";
        const res = await fetch(url, { cache: "no-store", signal });
        const data = (await res.json()) as {
          equipamentos?: EquipamentoPainelDTO[];
          message?: string;
        };
        if (!res.ok || !data.equipamentos) {
          setErroEquipamentos(
            data.message ?? "Erro ao carregar equipamentos."
          );
          return;
        }
        setEquipamentos(data.equipamentos);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          aborted = true;
          return;
        }
        setErroEquipamentos("Falha de comunicação ao carregar equipamentos.");
      } finally {
        if (!aborted) {
          setLoadingEquipamentos(false);
        }
      }
    },
    []
  );

  const carregarOcorrencias = useCallback(async (signal?: AbortSignal) => {
    setLoadingOcorrencias(true);
    setErroOcorrencias(null);
    let aborted = false;
    try {
      const res = await fetch("/api/ocorrencias?pendentes=true", {
        cache: "no-store",
        signal,
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        ocorrencias?: OcorrenciaPainelDTO[];
      };
      if (!res.ok || !data.ok) {
        setErroOcorrencias(data.message ?? "Erro ao carregar ocorrências.");
        return;
      }
      setOcorrencias(data.ocorrencias ?? []);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        aborted = true;
        return;
      }
      setErroOcorrencias("Falha de comunicação ao carregar ocorrências.");
    } finally {
      if (!aborted) {
        setLoadingOcorrencias(false);
      }
    }
  }, []);

  useEffect(() => {
    let activeController = new AbortController();
    void carregarPainel(activeController.signal);

    const timer = setInterval(() => {
      activeController.abort();
      activeController = new AbortController();
      void carregarPainel(activeController.signal);
    }, AUTO_REFRESH_MS);

    return () => {
      activeController.abort();
      clearInterval(timer);
    };
  }, [carregarPainel]);

  useEffect(() => {
    const controller = new AbortController();

    if (isAbaEquipamento(abaAtiva)) {
      const cfg = EQUIPAMENTO_ABA_CONFIG[abaAtiva];
      void carregarEquipamentos(cfg.apiStatus, controller.signal);
    } else if (abaAtiva === "OCORRENCIAS") {
      void carregarOcorrencias(controller.signal);
    }

    return () => controller.abort();
  }, [abaAtiva, carregarEquipamentos, carregarOcorrencias]);

  async function handleAtualizarTudo() {
    await carregarPainel();
    if (isAbaEquipamento(abaAtiva)) {
      await carregarEquipamentos(EQUIPAMENTO_ABA_CONFIG[abaAtiva].apiStatus);
    } else if (abaAtiva === "OCORRENCIAS") {
      await carregarOcorrencias();
    }
  }

  function handleSelecionarAba(novaAba: AbaPainel) {
    setAbaAtiva(novaAba);
    setMostrarTodasPendencias(false);
    if (novaAba === "EMPRESTADO") {
      setFiltroPendencia("TODOS");
    } else if (novaAba === "ATRASADOS") {
      setFiltroPendencia("ATRASADOS");
    }
    if (isAbaEquipamento(novaAba)) {
      setBuscaEquipamento("");
    }
  }

  async function handleConcluirOcorrencia(id: string) {
    setErroOcorrencias(null);
    setConcluindoOcorrenciaId(id);
    try {
      const res = await fetch(`/api/ocorrencias/${id}/concluir`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string };
      if (!res.ok || !data.ok) {
        setErroOcorrencias(data.message ?? "Erro ao concluir ocorrência.");
        return;
      }
      await Promise.all([carregarOcorrencias(), carregarPainel()]);
    } catch {
      setErroOcorrencias("Falha de comunicação ao concluir ocorrência.");
    } finally {
      setConcluindoOcorrenciaId(null);
    }
  }

  const pendenciasFiltradas = useMemo(() => {
    if (!resumo) return [];
    if (abaAtiva === "ATRASADOS") {
      return resumo.pendencias.filter((p) => p.status === "ATRASADO");
    }
    switch (filtroPendencia) {
      case "ATRASADOS":
        return resumo.pendencias.filter((p) => p.status === "ATRASADO");
      case "EM_ABERTO":
        return resumo.pendencias.filter((p) => p.status === "EM_ABERTO");
      default:
        return resumo.pendencias;
    }
  }, [resumo, abaAtiva, filtroPendencia]);

  const equipamentosFiltrados = useMemo(() => {
    const termo = buscaEquipamento.trim().toLowerCase();
    if (!termo) return equipamentos;
    return equipamentos.filter((eq) => {
      const codigo = formatarCodigoEquipamento(eq).toLowerCase();
      return (
        eq.nome.toLowerCase().includes(termo) ||
        codigo.includes(termo) ||
        (eq.codigoPatrimonio?.toLowerCase().includes(termo) ?? false) ||
        (eq.codigoInterno?.toLowerCase().includes(termo) ?? false) ||
        eq.categoria.nome.toLowerCase().includes(termo) ||
        eq.localizacao.toLowerCase().includes(termo)
      );
    });
  }, [equipamentos, buscaEquipamento]);

  const ocorrenciasFiltradas = useMemo(
    () =>
      somenteReposicao
        ? ocorrencias.filter((o) => o.deveRepor)
        : ocorrencias,
    [ocorrencias, somenteReposicao]
  );

  const pendenciasVisiveis = useMemo(
    () =>
      mostrarTodasPendencias
        ? pendenciasFiltradas
        : pendenciasFiltradas.slice(0, LIMITE_ITENS_PAINEL),
    [pendenciasFiltradas, mostrarTodasPendencias]
  );

  const equipamentosVisiveis = useMemo(
    () => equipamentosFiltrados.slice(0, LIMITE_ITENS_PAINEL),
    [equipamentosFiltrados]
  );

  const ocorrenciasVisiveis = useMemo(
    () => ocorrenciasFiltradas.slice(0, LIMITE_ITENS_PAINEL),
    [ocorrenciasFiltradas]
  );

  const totalOcorrencias = !somenteReposicao
    ? Math.max(
        ocorrenciasFiltradas.length,
        resumo?.contadores.ocorrenciasPendentes ?? 0
      )
    : ocorrenciasFiltradas.length;

  if (loading && !resumo) {
    return (
      <div className="rounded-xl border border-neutral-200 bg-white p-6 text-sm text-neutral-600 shadow-xs">
        Carregando painel de situação...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white px-4 py-3 shadow-xs">
        <p className="text-xs text-neutral-600">
          Última atualização:{" "}
          <span className="font-medium text-neutral-900">
            {resumo ? formatDateTime(resumo.atualizadoEm) : "—"}
          </span>{" "}
          (atualização automática a cada 30s)
        </p>
        <button
          type="button"
          disabled={refreshing}
          onClick={() => void handleAtualizarTudo()}
          className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-800 transition hover:bg-neutral-50 disabled:opacity-60"
        >
          {refreshing ? "Atualizando..." : "Atualizar agora"}
        </button>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {errorMsg}
        </div>
      )}

      {resumo && (
        <>
          <section
            aria-label="Filtros rápidos do painel"
            className="grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-3 lg:grid-cols-7"
          >
            <button
              type="button"
              aria-pressed={abaAtiva === "TODOS_EQUIPAMENTOS"}
              onClick={() => handleSelecionarAba("TODOS_EQUIPAMENTOS")}
              className={`cursor-pointer rounded-xl border bg-white p-3 text-left shadow-xs transition sm:p-4 ${
                abaAtiva === "TODOS_EQUIPAMENTOS"
                  ? "border-neutral-900 ring-2 ring-neutral-900/20"
                  : "border-neutral-200 hover:border-neutral-300"
              }`}
            >
              <p className="text-[11px] font-medium text-neutral-500 sm:text-xs">
                Total de equipamentos
              </p>
              <p className="mt-1 text-xl font-bold text-neutral-900 sm:text-2xl">
                {resumo.contadores.totalEquipamentos}
              </p>
            </button>

            <button
              type="button"
              aria-pressed={abaAtiva === "DISPONIVEL"}
              onClick={() => handleSelecionarAba("DISPONIVEL")}
              className={`cursor-pointer rounded-xl border bg-emerald-50/60 p-3 text-left shadow-xs transition sm:p-4 ${
                abaAtiva === "DISPONIVEL"
                  ? "border-emerald-600 ring-2 ring-emerald-600/25"
                  : "border-emerald-200 hover:border-emerald-300"
              }`}
            >
              <p className="text-[11px] font-medium text-emerald-800 sm:text-xs">
                Disponíveis
              </p>
              <p className="mt-1 text-xl font-bold text-emerald-900 sm:text-2xl">
                {resumo.contadores.disponiveis}
              </p>
            </button>

            <button
              type="button"
              aria-pressed={abaAtiva === "EMPRESTADO"}
              onClick={() => handleSelecionarAba("EMPRESTADO")}
              className={`cursor-pointer rounded-xl border bg-blue-50/60 p-3 text-left shadow-xs transition sm:p-4 ${
                abaAtiva === "EMPRESTADO"
                  ? "border-blue-600 ring-2 ring-blue-600/25"
                  : "border-blue-200 hover:border-blue-300"
              }`}
            >
              <p className="text-[11px] font-medium text-blue-800 sm:text-xs">
                Emprestados
              </p>
              <p className="mt-1 text-xl font-bold text-blue-900 sm:text-2xl">
                {resumo.contadores.emprestados}
              </p>
            </button>

            <button
              type="button"
              aria-pressed={abaAtiva === "EM_MANUTENCAO"}
              onClick={() => handleSelecionarAba("EM_MANUTENCAO")}
              className={`cursor-pointer rounded-xl border bg-amber-50/60 p-3 text-left shadow-xs transition sm:p-4 ${
                abaAtiva === "EM_MANUTENCAO"
                  ? "border-amber-600 ring-2 ring-amber-500/25"
                  : "border-amber-200 hover:border-amber-300"
              }`}
            >
              <p className="text-[11px] font-medium text-amber-800 sm:text-xs">
                Em manutenção
              </p>
              <p className="mt-1 text-xl font-bold text-amber-900 sm:text-2xl">
                {resumo.contadores.emManutencao}
              </p>
            </button>

            <button
              type="button"
              aria-pressed={abaAtiva === "EXTRAVIADO"}
              onClick={() => handleSelecionarAba("EXTRAVIADO")}
              className={`cursor-pointer rounded-xl border bg-red-50/60 p-3 text-left shadow-xs transition sm:p-4 ${
                abaAtiva === "EXTRAVIADO"
                  ? "border-red-600 ring-2 ring-red-600/25"
                  : "border-red-200 hover:border-red-300"
              }`}
            >
              <p className="text-[11px] font-medium text-red-800 sm:text-xs">
                Extraviados
              </p>
              <p className="mt-1 text-xl font-bold text-red-900 sm:text-2xl">
                {resumo.contadores.extraviados}
              </p>
            </button>

            <button
              type="button"
              aria-pressed={abaAtiva === "OCORRENCIAS"}
              onClick={() => handleSelecionarAba("OCORRENCIAS")}
              className={`cursor-pointer rounded-xl border bg-orange-50/60 p-3 text-left shadow-xs transition sm:p-4 ${
                abaAtiva === "OCORRENCIAS"
                  ? "border-orange-600 ring-2 ring-orange-500/25"
                  : "border-orange-200 hover:border-orange-300"
              }`}
            >
              <p className="text-[11px] font-medium text-orange-800 sm:text-xs">
                Ocorrências
              </p>
              <p className="mt-1 text-xl font-bold text-orange-900 sm:text-2xl">
                {resumo.contadores.ocorrenciasPendentes}
              </p>
            </button>

            <button
              type="button"
              aria-pressed={abaAtiva === "ATRASADOS"}
              onClick={() => handleSelecionarAba("ATRASADOS")}
              className={`col-span-2 cursor-pointer rounded-xl border bg-red-50 p-3 text-left shadow-xs transition sm:p-4 md:col-span-3 lg:col-span-1 ${
                abaAtiva === "ATRASADOS"
                  ? "border-red-700 ring-2 ring-red-600/30"
                  : "border-red-300 hover:border-red-400"
              }`}
            >
              <p className="text-[11px] font-medium text-red-800 sm:text-xs">
                Empréstimos atrasados
              </p>
              <p className="mt-1 text-xl font-bold text-red-900 sm:text-2xl">
                {resumo.contadores.emprestimosAtrasados}
              </p>
              <p className="mt-0.5 text-[11px] text-red-700">
                {resumo.contadores.itensAtrasados}{" "}
                {resumo.contadores.itensAtrasados === 1
                  ? "item vencido"
                  : "itens vencidos"}
              </p>
            </button>
          </section>

          {(abaAtiva === "EMPRESTADO" || abaAtiva === "ATRASADOS") && (
            <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-neutral-900">
                    {abaAtiva === "ATRASADOS"
                      ? `Empréstimos atrasados (${resumo.contadores.emprestimosAtrasados})`
                      : `Emprestados — Devoluções pendentes (${resumo.contadores.emprestimosEmAberto})`}
                  </h2>
                  <p className="text-xs text-neutral-600">
                    {abaAtiva === "ATRASADOS"
                      ? "Empréstimos com prazo vencido para cobrança e devolução rápida."
                      : "Empréstimos vencidos aparecem primeiro para facilitar a cobrança."}
                  </p>
                </div>

                {abaAtiva === "EMPRESTADO" && (
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setFiltroPendencia("TODOS");
                        setMostrarTodasPendencias(false);
                      }}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        filtroPendencia === "TODOS"
                          ? "bg-neutral-900 text-white"
                          : "border border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50"
                      }`}
                    >
                      Todos ({resumo.contadores.emprestimosEmAberto})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFiltroPendencia("ATRASADOS");
                        setMostrarTodasPendencias(false);
                      }}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        filtroPendencia === "ATRASADOS"
                          ? "bg-red-700 text-white"
                          : "border border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50"
                      }`}
                    >
                      Atrasados ({resumo.contadores.emprestimosAtrasados})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFiltroPendencia("EM_ABERTO");
                        setMostrarTodasPendencias(false);
                      }}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        filtroPendencia === "EM_ABERTO"
                          ? "bg-blue-700 text-white"
                          : "border border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50"
                      }`}
                    >
                      Em aberto ({resumo.contadores.emprestimosNoPrazo})
                    </button>
                  </div>
                )}
              </div>

              {pendenciasFiltradas.length === 0 ? (
                <p className="mt-4 text-sm text-neutral-500">
                  {abaAtiva === "ATRASADOS"
                    ? "Nenhum empréstimo atrasado no momento."
                    : "Nenhuma devolução pendente para o filtro selecionado."}
                </p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {pendenciasVisiveis.map((pend) => (
                    <li
                      key={pend.id}
                      className={`rounded-lg border p-4 ${
                        pend.status === "ATRASADO"
                          ? "border-red-200 bg-red-50/40"
                          : "border-neutral-200 bg-white"
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-neutral-900">
                              {pend.responsavel.nome}
                            </p>
                            <EmprestimoStatusBadge status={pend.status} />
                            {pend.diasAtraso > 0 && (
                              <span className="rounded-md bg-red-100 px-2 py-0.5 text-xs font-medium text-red-800">
                                {pend.diasAtraso}{" "}
                                {pend.diasAtraso === 1 ? "dia" : "dias"} de
                                atraso
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-neutral-600">
                            Matrícula {pend.responsavel.matricula} · Contato:{" "}
                            {pend.responsavel.contato}
                          </p>
                          <p className="mt-1 text-xs text-neutral-700">
                            Motivo: {pend.motivo}
                          </p>
                          <p className="mt-0.5 text-xs text-neutral-600">
                            Retirada: {formatDateTime(pend.retiradoEm)} ·
                            Previsão: {formatDateTime(pend.previsaoDevolucao)}
                          </p>
                        </div>

                        <Link
                          href={`/devolucoes?emprestimoId=${pend.id}`}
                          className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-800"
                        >
                          Registrar devolução
                        </Link>
                      </div>

                      <div className="mt-3 border-t border-neutral-200/70 pt-2.5">
                        <p className="text-xs font-medium text-neutral-700">
                          Itens pendentes ({pend.itensPendentes.length}):
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-2">
                          {pend.itensPendentes.map((item) => {
                            const codigo =
                              item.codigoPatrimonio ??
                              item.codigoInterno ??
                              "Sem código";
                            return (
                              <Link
                                key={item.id}
                                href={`/equipamentos/${item.equipamentoId}`}
                                className="rounded-md border border-neutral-200 bg-white px-2.5 py-1 text-xs text-neutral-800 hover:border-emerald-600 hover:text-emerald-800"
                              >
                                {item.nome} ({codigo})
                              </Link>
                            );
                          })}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              {pendenciasFiltradas.length > LIMITE_ITENS_PAINEL && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-2.5 text-xs text-neutral-600">
                  <span>
                    {mostrarTodasPendencias
                      ? `Mostrando todos os ${pendenciasFiltradas.length} empréstimos`
                      : `Mostrando ${pendenciasVisiveis.length} de ${pendenciasFiltradas.length} empréstimos`}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setMostrarTodasPendencias((atual) => !atual)
                    }
                    className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-800 transition hover:bg-neutral-100"
                  >
                    {mostrarTodasPendencias
                      ? "Mostrar menos"
                      : `Mostrar todos (${pendenciasFiltradas.length})`}
                  </button>
                </div>
              )}
            </section>
          )}

          {isAbaEquipamento(abaAtiva) && (
            <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-neutral-900">
                    {EQUIPAMENTO_ABA_CONFIG[abaAtiva].titulo} (
                    {equipamentosFiltrados.length})
                  </h2>
                  <p className="text-xs text-neutral-600">
                    {EQUIPAMENTO_ABA_CONFIG[abaAtiva].subtitulo}
                  </p>
                </div>

                <Link
                  href={EQUIPAMENTO_ABA_CONFIG[abaAtiva].paginaHref}
                  className="text-xs font-semibold text-emerald-700 hover:underline"
                >
                  Abrir página completa →
                </Link>
              </div>

              <div className="mt-4">
                <input
                  type="search"
                  value={buscaEquipamento}
                  onChange={(e) => setBuscaEquipamento(e.target.value)}
                  placeholder="Filtrar por nome, código, categoria ou localização..."
                  aria-label="Filtrar equipamentos exibidos"
                  className="w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2 text-sm focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none sm:max-w-md"
                />
              </div>

              {erroEquipamentos && (
                <div
                  role="alert"
                  className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                >
                  {erroEquipamentos}
                </div>
              )}

              {loadingEquipamentos ? (
                <p className="mt-4 text-sm text-neutral-500">
                  Carregando equipamentos...
                </p>
              ) : equipamentosFiltrados.length === 0 ? (
                <p className="mt-4 text-sm text-neutral-500">
                  {buscaEquipamento.trim()
                    ? "Nenhum equipamento encontrado com esse filtro."
                    : EQUIPAMENTO_ABA_CONFIG[abaAtiva].vazioMsg}
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-neutral-200 rounded-lg border border-neutral-200">
                  {equipamentosVisiveis.map((item) => {
                    const codigo = formatarCodigoEquipamento(item);
                    const badge = STATUS_EQUIPAMENTO_UI[item.status];
                    const principalCode = item.equipamentoPrincipal
                      ? formatarCodigoEquipamento(item.equipamentoPrincipal)
                      : null;

                    return (
                      <li
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition hover:bg-neutral-50"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-neutral-600">
                              {codigo}
                            </span>
                            <Link
                              href={`/equipamentos/${item.id}`}
                              className="font-semibold text-neutral-900 hover:text-emerald-700 hover:underline"
                            >
                              {item.nome}
                            </Link>
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${badge.className}`}
                            >
                              {badge.label}
                            </span>
                            {!item.emprestavel && (
                              <span className="rounded bg-neutral-100 px-1.5 py-0.5 text-[11px] text-neutral-600">
                                Não emprestável
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-neutral-600">
                            {item.categoria.nome} · {item.localizacao}
                            {item.equipamentoPrincipal && (
                              <>
                                {" "}
                                · Acessório de {item.equipamentoPrincipal.nome}
                                {principalCode && principalCode !== "-"
                                  ? ` (${principalCode})`
                                  : ""}
                              </>
                            )}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {item.status === "DISPONIVEL" && item.emprestavel && (
                            <Link
                              href={`/emprestimos/novo?equipamentoId=${item.id}`}
                              className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-800"
                            >
                              Emprestar
                            </Link>
                          )}
                          <Link
                            href={`/equipamentos/${item.id}`}
                            className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 transition hover:bg-neutral-100"
                          >
                            Ficha
                          </Link>
                          {item.codigoInterno && (
                            <Link
                              href={`/equipamentos/${item.id}/etiqueta`}
                              className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 transition hover:bg-neutral-100"
                            >
                              Etiqueta
                            </Link>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}

              {!loadingEquipamentos &&
                equipamentosFiltrados.length > LIMITE_ITENS_PAINEL && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-2.5 text-xs text-neutral-600">
                    <span>
                      Mostrando {equipamentosVisiveis.length} de{" "}
                      {equipamentosFiltrados.length} equipamentos
                    </span>
                    <Link
                      href={EQUIPAMENTO_ABA_CONFIG[abaAtiva].paginaHref}
                      className="rounded-lg border border-emerald-700 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
                    >
                      Ver todos na página completa →
                    </Link>
                  </div>
                )}
            </section>
          )}

          {abaAtiva === "OCORRENCIAS" && (
            <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-neutral-900">
                    Ocorrências pendentes ({ocorrencias.length})
                  </h2>
                  <p className="text-xs text-neutral-600">
                    Acompanhe itens com perda, dano ou defeito e dê baixa direto
                    por aqui.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSomenteReposicao(false)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      !somenteReposicao
                        ? "bg-neutral-900 text-white"
                        : "border border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50"
                    }`}
                  >
                    Todas pendentes ({ocorrencias.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSomenteReposicao(true)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      somenteReposicao
                        ? "bg-red-700 text-white"
                        : "border border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50"
                    }`}
                  >
                    Com reposição devida (
                    {ocorrencias.filter((o) => o.deveRepor).length})
                  </button>
                  <Link
                    href="/ocorrencias"
                    className="ml-1 text-xs font-semibold text-emerald-700 hover:underline"
                  >
                    Abrir página completa →
                  </Link>
                </div>
              </div>

              {erroOcorrencias && (
                <div
                  role="alert"
                  className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                >
                  {erroOcorrencias}
                </div>
              )}

              {loadingOcorrencias ? (
                <p className="mt-4 text-sm text-neutral-500">
                  Carregando ocorrências...
                </p>
              ) : ocorrenciasFiltradas.length === 0 ? (
                <p className="mt-4 text-sm text-neutral-500">
                  Nenhuma ocorrência ou reposição pendente encontrada.
                </p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {ocorrenciasVisiveis.map((oc) => {
                    const codigo =
                      oc.equipamento.codigoPatrimonio ??
                      oc.equipamento.codigoInterno ??
                      "Sem código";
                    return (
                      <li
                        key={oc.id}
                        className="rounded-lg border border-neutral-200 bg-white p-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <Link
                                href={`/equipamentos/${oc.equipamento.id}`}
                                className="font-semibold text-emerald-700 hover:underline"
                              >
                                {oc.equipamento.nome} ({codigo})
                              </Link>
                              <span className="rounded-full bg-neutral-900 px-2.5 py-0.5 text-xs font-semibold text-white">
                                {OCORRENCIA_TIPO_LABEL[oc.tipo]}
                              </span>
                              {oc.deveRepor && (
                                <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-800">
                                  Reposição devida
                                </span>
                              )}
                            </div>

                            <p className="mt-1.5 text-sm text-neutral-800">
                              {oc.descricao}
                            </p>
                            <p className="mt-1 text-xs text-neutral-600">
                              Registrada em {formatDateTime(oc.criadoEm)}
                              {oc.responsavel &&
                                ` · Responsável: ${oc.responsavel.nome} (${oc.responsavel.matricula}) — ${oc.responsavel.contato}`}
                            </p>
                          </div>

                          <button
                            type="button"
                            disabled={concluindoOcorrenciaId === oc.id}
                            onClick={() => void handleConcluirOcorrencia(oc.id)}
                            className="rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-50"
                          >
                            {concluindoOcorrenciaId === oc.id
                              ? "Concluindo..."
                              : oc.deveRepor
                                ? "Concluir reposição"
                                : "Retornar da manutenção"}
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}

              {!loadingOcorrencias &&
                totalOcorrencias > LIMITE_ITENS_PAINEL && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-2.5 text-xs text-neutral-600">
                    <span>
                      Mostrando {ocorrenciasVisiveis.length} de{" "}
                      {totalOcorrencias} ocorrências
                    </span>
                    <Link
                      href="/ocorrencias"
                      className="rounded-lg border border-emerald-700 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
                    >
                      Ver todas na página completa →
                    </Link>
                  </div>
                )}
            </section>
          )}
        </>
      )}
    </div>
  );
}
