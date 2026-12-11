import { describe, expect, it } from "vitest";
import { resolveServerlessDatabaseUrl } from "./prisma";

describe("resolveServerlessDatabaseUrl", () => {
  it("returns undefined or raw url when not serverless/production", () => {
    expect(resolveServerlessDatabaseUrl(undefined, true)).toBeUndefined();
    const devUrl = "postgresql://user:pass@localhost:5432/db?schema=public";
    expect(resolveServerlessDatabaseUrl(devUrl, false)).toBe(devUrl);
  });

  it("appends connection_limit=1 in production/serverless when not set", () => {
    const prodUrl =
      "postgresql://user:pass@aws-0-sa-east-1.pooler.supabase.com:5432/postgres";
    const resolved = resolveServerlessDatabaseUrl(prodUrl, true);
    expect(resolved).toContain("connection_limit=1");
    expect(resolved).not.toContain("pgbouncer=true");
  });

  it("adds pgbouncer=true when using Supabase transaction pooler port 6543", () => {
    const poolerUrl =
      "postgresql://user:pass@aws-0-sa-east-1.pooler.supabase.com:6543/postgres";
    const resolved = resolveServerlessDatabaseUrl(poolerUrl, true);
    expect(resolved).toContain("connection_limit=1");
    expect(resolved).toContain("pgbouncer=true");
  });

  it("preserves explicit connection_limit and pgbouncer params", () => {
    const explicitUrl =
      "postgresql://user:pass@host:6543/db?connection_limit=3&pgbouncer=false";
    const resolved = resolveServerlessDatabaseUrl(explicitUrl, true);
    expect(resolved).toContain("connection_limit=3");
    expect(resolved).toContain("pgbouncer=false");
  });
});
