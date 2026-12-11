import type { Metadata } from "next";
import { AppNavbar } from "@/components/app-navbar";
import "./globals.css";

export const metadata: Metadata = {
  title: "Gestão de Equipamentos — IFPE Campus Belo Jardim",
  description: "Sistema de controle de empréstimos, devoluções e inventário da coordenação.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen bg-neutral-50 pb-16 text-neutral-900 antialiased md:pb-0 print:pb-0">
        <AppNavbar />
        {children}
      </body>
    </html>
  );
}
