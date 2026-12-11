import { NextResponse } from "next/server";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const equipamento = await prisma.equipamento.findUnique({
      where: { id },
      select: {
        id: true,
        nome: true,
        status: true,
        _count: {
          select: {
            emprestimoItens: true,
            ocorrencias: true,
          },
        },
      },
    });

    if (!equipamento) {
      return NextResponse.json(
        { ok: false, message: "Equipamento não encontrado." },
        { status: 404 }
      );
    }

    if (
      equipamento.status === "EMPRESTADO" ||
      equipamento._count.emprestimoItens > 0 ||
      equipamento._count.ocorrencias > 0
    ) {
      return NextResponse.json(
        {
          ok: false,
          message:
            "Equipamento possui empréstimos ou ocorrências registradas e não pode ser excluído.",
        },
        { status: 409 }
      );
    }

    await prisma.$transaction(async (tx) => {
      // Preserve immutable Movimentacao audit rows while clearing FK before delete.
      await tx.$executeRaw`UPDATE "Movimentacao" SET "equipamentoId" = NULL WHERE "equipamentoId" = ${id}`;
      await tx.equipamento.delete({ where: { id } });
    });

    logger.info("equipamento.delete.success", {
      equipamentoId: id,
      nome: equipamento.nome,
    });

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (err) {
    logger.error("equipamento.delete.error", {
      equipamentoId: id,
      reason: err instanceof Error ? err.message : "unknown_error",
    });

    return NextResponse.json(
      { ok: false, message: "Erro interno ao excluir equipamento." },
      { status: 500 }
    );
  }
}
