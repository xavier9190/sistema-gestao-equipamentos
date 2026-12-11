import { RelatoriosView } from "@/components/relatorios-view";

export const dynamic = "force-dynamic";

export default function RelatoriosPage() {
  return (
    <main className="mx-auto max-w-7xl px-4 pt-4 pb-8 md:py-8">
      <header className="mb-6 hidden md:block">
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
          Relatórios e histórico geral
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Consulte todas as movimentações por período, evento, equipamento ou
          responsável e exporte em CSV para conferência e auditorias.
        </p>
      </header>

      <RelatoriosView />
    </main>
  );
}
