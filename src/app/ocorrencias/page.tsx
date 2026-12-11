import { ReposicoesPendentes } from "@/components/reposicoes-pendentes";

export const dynamic = "force-dynamic";

export default function OcorrenciasPage() {
  return (
    <main className="mx-auto max-w-7xl px-4 pt-4 pb-8 md:py-8">
      <header className="mb-6 hidden md:block">
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
          Ocorrências e reposições pendentes
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Acompanhe itens extraviados ou em manutenção e dê baixa quando a
          reposição ou reparo for concluído.
        </p>
      </header>

      <ReposicoesPendentes />
    </main>
  );
}
