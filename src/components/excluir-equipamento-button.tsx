"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface ExcluirEquipamentoButtonProps {
  equipamentoId: string;
  equipamentoNome: string;
}

export function ExcluirEquipamentoButton({
  equipamentoId,
  equipamentoNome,
}: ExcluirEquipamentoButtonProps) {
  const router = useRouter();
  const [modalAberto, setModalAberto] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (!modalAberto) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !excluindo) {
        setModalAberto(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [modalAberto, excluindo]);

  function abrirModal() {
    setErro(null);
    setModalAberto(true);
  }

  function fecharModal() {
    if (excluindo) return;
    setModalAberto(false);
    setErro(null);
  }

  async function handleConfirmarExclusao() {
    setExcluindo(true);
    setErro(null);

    try {
      const res = await fetch(`/api/equipamentos/${equipamentoId}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { ok?: boolean; message?: string };

      if (!res.ok || !data.ok) {
        setErro(data.message ?? "Não foi possível excluir o equipamento.");
        return;
      }

      setModalAberto(false);
      router.push("/equipamentos");
      router.refresh();
    } catch {
      setErro("Falha de comunicação ao excluir equipamento.");
    } finally {
      setExcluindo(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={abrirModal}
        className="rounded-lg border border-red-200 bg-white px-3.5 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50"
      >
        Excluir
      </button>

      {modalAberto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/50 p-4 backdrop-blur-[1px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              fecharModal();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="excluir-equipamento-title"
            className="w-full max-w-md rounded-xl border border-neutral-200 bg-white p-6 shadow-xl"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  className="h-5 w-5"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"
                  />
                </svg>
              </div>
              <div className="min-w-0 flex-1">
                <h2
                  id="excluir-equipamento-title"
                  className="text-base font-semibold text-neutral-900"
                >
                  Excluir equipamento
                </h2>
                <p className="mt-1.5 text-sm text-neutral-600">
                  Tem certeza que deseja excluir{" "}
                  <span className="font-semibold text-neutral-900">
                    {equipamentoNome}
                  </span>
                  ? Essa ação não pode ser desfeita.
                </p>
              </div>
            </div>

            {erro && (
              <div
                role="alert"
                className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800"
              >
                {erro}
              </div>
            )}

            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={fecharModal}
                disabled={excluindo}
                className="rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-700 transition hover:bg-neutral-50 disabled:opacity-60"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmarExclusao()}
                disabled={excluindo}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
              >
                {excluindo ? "Excluindo..." : "Confirmar exclusão"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
