import { describe, expect, it } from "vitest";
import { gerarCodigoBarrasSvg } from "./etiqueta-qr";

describe("gerarCodigoBarrasSvg", () => {
  it("generates a valid Code 128B SVG barcode for an equipment code", () => {
    const svg = gerarCodigoBarrasSvg("INT-0012");

    expect(svg).toContain("<svg");
    expect(svg).toContain("</svg>");
    expect(svg).toContain("<rect ");
    // Start B (104) + 8 chars + checksum + Stop (106): 10*11 + 13 + 20 quiet zone = 143
    expect(svg).toContain('viewBox="0 0 143 64"');
  });

  it("rejects empty codes", () => {
    expect(() => gerarCodigoBarrasSvg("   ")).toThrow(
      "Código da etiqueta não pode ser vazio"
    );
  });

  it("rejects non-ASCII characters", () => {
    expect(() => gerarCodigoBarrasSvg("INT-AÇÃO")).toThrow(
      "Caractere não suportado"
    );
  });
});
