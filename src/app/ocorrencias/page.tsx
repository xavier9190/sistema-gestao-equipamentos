import { ReposicoesPendentes } from "@/components/reposicoes-pendentes";

export const dynamic = "force-dynamic";

export default function OcorrenciasPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-neutral-900">
          Ocorrências e reposições pendentes
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Acompanhe itens extraviados ou em manutenção e dê baixa quando a
          reposição ou reparo for concluído.
        </p>
      </div>

      <ReposicoesPendentes />
    </main>
  );
}
