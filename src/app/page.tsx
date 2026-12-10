import Link from "next/link";
import { PainelSituacao } from "@/components/painel-situacao";

export const dynamic = "force-dynamic";

export default function HomePage() {
  return (
    <main className="mx-auto max-w-6xl px-4 pt-8 pb-24">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
            Painel de situação
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            IFPE Campus Belo Jardim — resumo dos equipamentos e devoluções em
            aberto ou atrasadas.
          </p>
        </div>

        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
          <Link
            href="/emprestimos/novo"
            className="rounded-lg bg-emerald-700 px-3 py-2 text-center text-xs font-semibold text-white transition hover:bg-emerald-800 sm:px-3.5 sm:text-sm"
          >
            Novo empréstimo
          </Link>
          <Link
            href="/devolucoes"
            className="rounded-lg bg-neutral-900 px-3 py-2 text-center text-xs font-semibold text-white transition hover:bg-neutral-800 sm:px-3.5 sm:text-sm"
          >
            Devolução
          </Link>
          <Link
            href="/equipamentos/novo"
            className="col-span-2 rounded-lg border border-emerald-700 px-3 py-2 text-center text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50 sm:col-span-1 sm:px-3.5 sm:text-sm"
          >
            Novo item +
          </Link>
        </div>
      </div>

      <PainelSituacao />

      <div className="pointer-events-none fixed inset-x-0 bottom-5 z-40 sm:bottom-6">
        <div className="mx-auto flex max-w-6xl justify-end px-5 sm:px-4">
          <Link
            href="/ler-codigo"
            aria-label="Ler código"
            title="Ler código"
            className="pointer-events-auto inline-flex h-14 w-14 items-center justify-center rounded-full bg-emerald-700 text-white shadow-lg shadow-emerald-950/25 ring-2 ring-white/80 transition hover:scale-105 hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 active:scale-95 sm:h-auto sm:w-auto sm:gap-2.5 sm:px-5 sm:py-3.5"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-6 w-6 shrink-0"
              aria-hidden="true"
            >
              <path d="M3 7V5a2 2 0 0 1 2-2h2" />
              <path d="M17 3h2a2 2 0 0 1 2 2v2" />
              <path d="M21 17v2a2 2 0 0 1-2 2h-2" />
              <path d="M7 21H5a2 2 0 0 1-2-2v-2" />
              <line x1="7" y1="12" x2="17" y2="12" />
            </svg>
            <span className="hidden text-sm font-semibold sm:inline">
              Ler código
            </span>
          </Link>
        </div>
      </div>
    </main>
  );
}
