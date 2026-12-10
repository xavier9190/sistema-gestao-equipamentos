import { RelatoriosView } from "@/components/relatorios-view";

export const dynamic = "force-dynamic";

export default function RelatoriosPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-neutral-900">
          Relatórios e histórico geral
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Consulte todas as movimentações por período, evento, equipamento ou
          responsável e exporte em CSV para conferência e auditorias.
        </p>
      </div>

      <RelatoriosView />
    </main>
  );
}
