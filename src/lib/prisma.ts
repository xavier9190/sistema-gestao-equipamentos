import { PrismaClient } from "@prisma/client";
import { movimentacaoQueryGuard } from "./prisma-guards";

/**
 * Ensures serverless/production environments cap Prisma's per-instance pool
 * to 1 connection (and enable pgbouncer mode on Supabase transaction port 6543)
 * unless explicitly configured in DATABASE_URL.
 */
export function resolveServerlessDatabaseUrl(
  rawUrl: string | undefined,
  isServerlessOrProd: boolean
): string | undefined {
  if (!rawUrl || !isServerlessOrProd) {
    return rawUrl;
  }

  try {
    const parsed = new URL(rawUrl);
    if (!parsed.searchParams.has("connection_limit")) {
      parsed.searchParams.set("connection_limit", "1");
    }
    if (parsed.port === "6543" && !parsed.searchParams.has("pgbouncer")) {
      parsed.searchParams.set("pgbouncer", "true");
    }
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

function createPrismaClient() {
  const isProdOrVercel =
    process.env.NODE_ENV === "production" || process.env.VERCEL === "1";
  const databaseUrl = resolveServerlessDatabaseUrl(
    process.env.DATABASE_URL,
    isProdOrVercel
  );

  return new PrismaClient(
    databaseUrl ? { datasources: { db: { url: databaseUrl } } } : undefined
  ).$extends({
    query: {
      movimentacao: {
        $allOperations({ operation, args, query }) {
          return movimentacaoQueryGuard({ operation, args, query });
        },
      },
    },
  });
}

export type AppPrismaClient = ReturnType<typeof createPrismaClient>;

const globalForPrisma = globalThis as unknown as {
  prisma: AppPrismaClient | undefined;
};

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

globalForPrisma.prisma = prisma;
