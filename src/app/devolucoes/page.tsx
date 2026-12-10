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

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-neutral-900">
          Registrar devolução
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Confira os itens devolvidos, informe a condição de retorno e
          encerre empréstimos completos ou parciais.
        </p>
      </div>

      <DevolucaoFlow initialEmprestimoId={emprestimoId} />
    </main>
  );
}
