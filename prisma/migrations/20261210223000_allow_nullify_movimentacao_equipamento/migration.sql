-- Allow nullifying Movimentacao.equipamentoId when an unborrowed Equipamento is deleted,
-- while keeping all other fields and rows strictly immutable (ADR-0003).
CREATE OR REPLACE FUNCTION prevent_movimentacao_mutation()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'UPDATE'
    AND OLD."equipamentoId" IS NOT NULL
    AND NEW."equipamentoId" IS NULL
    AND NEW."id" = OLD."id"
    AND NEW."responsavelId" IS NOT DISTINCT FROM OLD."responsavelId"
    AND NEW."tipoEvento" = OLD."tipoEvento"
    AND NEW."detalhes" = OLD."detalhes"
    AND NEW."registradoPor" = OLD."registradoPor"
    AND NEW."ocorridoEm" = OLD."ocorridoEm"
  THEN
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'Movimentacao records are immutable and cannot be updated or deleted';
END;
$$ LANGUAGE plpgsql;
