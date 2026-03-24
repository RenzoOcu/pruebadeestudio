-- ============================================================
-- TABLA PARA PIROPOS DE AMOR
-- Ejecuta este script en SQL Editor de Supabase
-- ============================================================

CREATE TABLE IF NOT EXISTS public.piropos (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  mensaje TEXT NOT NULL CHECK (length(mensaje) >= 1 AND length(mensaje) <= 500),
  autor TEXT DEFAULT 'Anónimo' CHECK (length(autor) <= 100),
  favorito BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_piropos_created_at ON public.piropos(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_piropos_favorito ON public.piropos(favorito) WHERE favorito = true;

-- Habilitar RLS
ALTER TABLE public.piropos ENABLE ROW LEVEL SECURITY;

-- Políticas
CREATE POLICY "allow_select_piropos" ON public.piropos FOR SELECT USING (true);
CREATE POLICY "allow_insert_piropos" ON public.piropos FOR INSERT WITH CHECK (true);
CREATE POLICY "allow_update_piropos" ON public.piropos FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "allow_delete_piropos" ON public.piropos FOR DELETE USING (true);

-- Comentarios
COMMENT ON TABLE public.piropos IS 'Tabla para almacenar piropos y notas de amor';
COMMENT ON COLUMN public.piropos.mensaje IS 'El mensaje del piropo (1-500 caracteres)';
COMMENT ON COLUMN public.piropos.autor IS 'Quién escribió el piropo';
COMMENT ON COLUMN public.piropos.favorito IS 'Si el piropo está marcado como favorito';
