"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

interface ExcluirEquipamentoButtonProps {
  equipamentoId: string;
  equipamentoNome: string;
}

export function ExcluirEquipamentoButton({
  equipamentoId,
  equipamentoNome,
}: ExcluirEquipamentoButtonProps) {
  const router = useRouter();
  const [excluindo, setExcluindo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function handleExcluir() {
    if (
      !window.confirm(
        `Excluir o equipamento "${equipamentoNome}"? Essa ação não pode ser desfeita.`
      )
    ) {
      return;
    }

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

      router.push("/equipamentos");
      router.refresh();
    } catch {
      setErro("Falha de comunicação ao excluir equipamento.");
    } finally {
      setExcluindo(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={() => void handleExcluir()}
        disabled={excluindo}
        className="rounded-lg border border-red-200 bg-white px-3.5 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-60"
      >
        {excluindo ? "Excluindo..." : "Excluir"}
      </button>
      {erro && (
        <p role="alert" className="text-xs font-medium text-red-600">
          {erro}
        </p>
      )}
    </div>
  );
}
