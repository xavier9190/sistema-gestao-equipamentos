"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

const NAV_LINKS = [
  { href: "/", label: "Painel" },
  { href: "/equipamentos", label: "Equipamentos" },
  { href: "/responsaveis", label: "Responsáveis" },
  { href: "/ocorrencias", label: "Ocorrências" },
  { href: "/relatorios", label: "Relatório/Histórico" },
] as const;

const ICON_PROPS = {
  className: "h-5 w-5",
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true as const,
};

const MOBILE_NAV_LINKS = [
  {
    href: "/",
    label: "Painel",
    icon: (
      <svg {...ICON_PROPS}>
        <rect width="7" height="9" x="3" y="3" rx="1" />
        <rect width="7" height="5" x="14" y="3" rx="1" />
        <rect width="7" height="9" x="14" y="12" rx="1" />
        <rect width="7" height="5" x="3" y="16" rx="1" />
      </svg>
    ),
  },
  {
    href: "/equipamentos",
    label: "Equipamentos",
    icon: (
      <svg {...ICON_PROPS}>
        <path d="M16.5 9.4 7.55 4.24" />
        <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
        <polyline points="3.29 7 12 12 20.71 7" />
        <line x1="12" x2="12" y1="22" y2="12" />
      </svg>
    ),
  },
  {
    href: "/responsaveis",
    label: "Responsáveis",
    icon: (
      <svg {...ICON_PROPS}>
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
  {
    href: "/ocorrencias",
    label: "Ocorrências",
    icon: (
      <svg {...ICON_PROPS}>
        <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
        <path d="M12 9v4" />
        <path d="M12 17h.01" />
      </svg>
    ),
  },
  {
    href: "/relatorios",
    label: "Relatórios",
    icon: (
      <svg {...ICON_PROPS}>
        <path d="M3 3v16a2 2 0 0 0 2 2h16" />
        <path d="M18 17V9" />
        <path d="M13 17V5" />
        <path d="M8 17v-3" />
      </svg>
    ),
  },
] as const;

const MOBILE_PAGE_TITLES: Array<{
  prefix: string;
  title: string;
  exact?: boolean;
}> = [
  { prefix: "/", title: "Painel de situação", exact: true },
  { prefix: "/painel", title: "Painel de situação", exact: true },
  { prefix: "/equipamentos/novo", title: "Novo item" },
  { prefix: "/equipamentos/", title: "Equipamento" },
  { prefix: "/equipamentos", title: "Equipamentos" },
  { prefix: "/responsaveis", title: "Responsáveis" },
  { prefix: "/ocorrencias", title: "Ocorrências" },
  { prefix: "/relatorios", title: "Relatórios" },
  { prefix: "/emprestimos/novo", title: "Novo empréstimo" },
  { prefix: "/devolucoes", title: "Devolução" },
  { prefix: "/ler-codigo", title: "Ler código" },
];

function getMobileTitle(pathname: string): string {
  const match = MOBILE_PAGE_TITLES.find((item) =>
    item.exact ? pathname === item.prefix : pathname.startsWith(item.prefix)
  );
  return match?.title ?? "Gestão de Equipamentos";
}

export function AppNavbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [saindo, setSaindo] = useState(false);

  if (pathname === "/login" || pathname.endsWith("/etiqueta")) {
    return null;
  }

  async function handleLogout() {
    setSaindo(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setSaindo(false);
    }
  }

  function isActive(href: string): boolean {
    if (href === "/") {
      return pathname === "/" || pathname === "/painel";
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-4">
            <span className="text-sm font-bold tracking-tight text-neutral-900 md:hidden">
              {getMobileTitle(pathname)}
            </span>

            <nav
              aria-label="Navegação principal"
              className="hidden flex-wrap items-center gap-1 md:flex"
            >
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    isActive(item.href)
                      ? "bg-emerald-700 text-white"
                      : "text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleLogout()}
              disabled={saindo}
              className="hidden rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-700 transition hover:bg-neutral-100 disabled:opacity-60 md:inline-flex"
            >
              {saindo ? "Saindo..." : "Sair"}
            </button>

            <button
              type="button"
              aria-label={saindo ? "Saindo" : "Sair"}
              title="Sair"
              onClick={() => void handleLogout()}
              disabled={saindo}
              className="inline-flex items-center justify-center rounded-lg border border-red-200 bg-white p-2 text-red-600 transition hover:bg-red-50 disabled:opacity-60 md:hidden"
            >
              <svg {...ICON_PROPS}>
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" x2="9" y1="12" y2="12" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      <nav
        aria-label="Navegação móvel"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-neutral-200 bg-white/95 backdrop-blur-xs md:hidden print:hidden"
      >
        <div className="grid grid-cols-5">
          {MOBILE_NAV_LINKS.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center justify-center gap-0.5 px-0.5 py-2 text-[10px] font-semibold leading-tight transition ${
                  active
                    ? "text-emerald-700"
                    : "text-neutral-600 hover:text-neutral-900"
                }`}
              >
                {item.icon}
                <span className="max-w-full truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
