import Link from "next/link";
import { DevolucaoFlow } from "@/components/devolucao-flow";

export const dynamic = "force-dynamic";

export default async function DevolucoesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const emprestimoId = Array.isArray(params.emprestimoId)
    ? params.emprestimoId[0]
    : params.emprestimoId;
  const equipamentoId = Array.isArray(params.equipamentoId)
    ? params.equipamentoId[0]
    : params.equipamentoId;

  return (
    <main className="mx-auto max-w-7xl px-4 py-8">
      <header className="mb-6">
        <Link
          href="/"
          className="text-xs font-medium text-neutral-500 hover:text-neutral-800"
        >
          ← Início
        </Link>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-neutral-900">
          Registrar devolução
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Confira os itens devolvidos, informe a condição de retorno e
          encerre empréstimos completos ou parciais.
        </p>
      </header>

      <DevolucaoFlow
        initialEmprestimoId={emprestimoId}
        initialEquipamentoId={equipamentoId}
      />
    </main>
  );
}
