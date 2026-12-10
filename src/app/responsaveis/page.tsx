import Link from "next/link";
import { ResponsaveisManager } from "@/components/responsaveis-manager";
import { listarResponsaveisComPendencias } from "@/lib/responsavel-prisma";

export const dynamic = "force-dynamic";

export default async function ResponsaveisPage() {
  const initialResponsaveis = await listarResponsaveisComPendencias({
    ativo: true,
  });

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
          Responsáveis
        </h1>
        <p className="text-sm text-neutral-600">
          Cadastro e busca por matrícula de docentes, discentes e servidores.
        </p>
      </header>

      <ResponsaveisManager initialResponsaveis={initialResponsaveis} />
    </main>
  );
}
