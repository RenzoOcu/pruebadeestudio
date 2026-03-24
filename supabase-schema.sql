-- ============================================================
-- SCRIPT COMPLETO PARA BASE DE DATOS - ACADEMIC DASHBOARD
-- Supabase PostgreSQL
-- ============================================================
-- Instrucciones:
-- 1. Ve a Supabase Dashboard → SQL Editor
-- 2. Copia y pega TODO este script
-- 3. Haz clic en "Run" o presiona Ctrl+Enter
-- ============================================================

-- ============================================================
-- 1. CREAR TABLA PRINCIPAL
-- ============================================================

DROP TABLE IF EXISTS public.academic_tasks CASCADE;

CREATE TABLE public.academic_tasks (
  -- Identificador único (UUID v4)
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  
  -- Datos principales de la tarea
  titulo TEXT NOT NULL CHECK (length(titulo) >= 1 AND length(titulo) <= 200),
  curso TEXT NOT NULL CHECK (length(curso) >= 1 AND length(curso) <= 100),
  apuntes TEXT DEFAULT '' CHECK (length(apuntes) <= 2000),
  
  -- Importancia del 1 al 5
  importancia SMALLINT NOT NULL DEFAULT 3 
    CHECK (importancia >= 1 AND importancia <= 5),
  
  -- Estado de completitud
  completada BOOLEAN NOT NULL DEFAULT false,
  
  -- Fecha de entrega opcional
  fecha_entrega TIMESTAMPTZ,
  
  -- Campos de auditoría (preparados para futuro usuario)
  user_id UUID, -- Para cuando implementes autenticación
  
  -- Timestamps automáticos
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- 2. CREAR ÍNDICES PARA MEJOR RENDIMIENTO
-- ============================================================

-- Índice para búsquedas por estado (completada/pendiente)
CREATE INDEX idx_tasks_completada ON public.academic_tasks(completada);

-- Índice para ordenar por fecha de creación
CREATE INDEX idx_tasks_created_at ON public.academic_tasks(created_at DESC);

-- Índice para búsquedas por curso
CREATE INDEX idx_tasks_curso ON public.academic_tasks(curso);

-- Índice para búsquedas por importancia
CREATE INDEX idx_tasks_importancia ON public.academic_tasks(importancia DESC);

-- Índice para fechas de entrega (tareas próximas)
CREATE INDEX idx_tasks_fecha_entrega ON public.academic_tasks(fecha_entrega) 
  WHERE fecha_entrega IS NOT NULL;

-- Índice compuesto para consultas frecuentes
CREATE INDEX idx_tasks_user_completada ON public.academic_tasks(user_id, completada);

-- ============================================================
-- 3. CONFIGURAR ROW LEVEL SECURITY (RLS)
-- ============================================================

-- Habilitar RLS en la tabla
ALTER TABLE public.academic_tasks ENABLE ROW LEVEL SECURITY;

-- Eliminar políticas existentes (si las hay)
DROP POLICY IF EXISTS "任何人可以查看任务" ON public.academic_tasks;
DROP POLICY IF EXISTS "任何人可以创建任务" ON public.academic_tasks;
DROP POLICY IF EXISTS "任何人可以更新任务" ON public.academic_tasks;
DROP POLICY IF EXISTS "任何人可以删除任务" ON public.academic_tasks;

-- Política: Cualquiera puede LEER tareas
CREATE POLICY "allow_select_all"
  ON public.academic_tasks
  FOR SELECT
  USING (true);

-- Política: Cualquiere puede CREAR tareas
CREATE POLICY "allow_insert_all"
  ON public.academic_tasks
  FOR INSERT
  WITH CHECK (true);

-- Política: Cualquiere puede ACTUALIZAR tareas
CREATE POLICY "allow_update_all"
  ON public.academic_tasks
  FOR UPDATE
  USING (true)
  WITH CHECK (true);

-- Política: Cualquiere puede ELIMINAR tareas
CREATE POLICY "allow_delete_all"
  ON public.academic_tasks
  FOR DELETE
  USING (true);

-- ============================================================
-- 4. CREAR FUNCIÓN PARA AUTO-ACTUALIZAR updated_at
-- ============================================================

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger para actualizar updated_at automáticamente
DROP TRIGGER IF EXISTS update_academic_tasks_updated_at ON public.academic_tasks;

CREATE TRIGGER update_academic_tasks_updated_at
  BEFORE UPDATE ON public.academic_tasks
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================
-- 5. VISTAS ÚTILES PARA FUTURAS FUNCIONALIDADES
-- ============================================================

-- Vista: Resumen de tareas por curso
CREATE OR REPLACE VIEW public.v_tareas_por_curso AS
SELECT 
  curso,
  COUNT(*) as total_tareas,
  COUNT(*) FILTER (WHERE completada = true) as completadas,
  COUNT(*) FILTER (WHERE completada = false) as pendientes,
  ROUND(
    (COUNT(*) FILTER (WHERE completada = true)::NUMERIC / NULLIF(COUNT(*), 0)) * 100, 
    1
  ) as porcentaje_progreso
FROM public.academic_tasks
GROUP BY curso
ORDER BY total_tareas DESC;

-- Vista: Tareas próximas a vencer (próximos 7 días)
CREATE OR REPLACE VIEW public.v_tareas_proximas AS
SELECT 
  *,
  fecha_entrega - now() as tiempo_restante
FROM public.academic_tasks
WHERE 
  fecha_entrega IS NOT NULL 
  AND fecha_entrega > now()
  AND fecha_entrega <= now() + INTERVAL '7 days'
  AND completada = false
ORDER BY fecha_entrega ASC;

-- Vista: Estadísticas generales
CREATE OR REPLACE VIEW public.v_estadisticas_generales AS
SELECT 
  COUNT(*) as total_tareas,
  COUNT(*) FILTER (WHERE completada = true) as tareas_completadas,
  COUNT(*) FILTER (WHERE completada = false) as tareas_pendientes,
  ROUND(
    (COUNT(*) FILTER (WHERE completada = true)::NUMERIC / NULLIF(COUNT(*), 0)) * 100, 
    1
  ) as porcentaje_progreso,
  COUNT(*) FILTER (WHERE importancia = 5) as tareas_urgentes,
  COUNT(*) FILTER (WHERE fecha_entrega < now() AND completada = false) as tareas_vencidas
FROM public.academic_tasks;

-- ============================================================
-- 6. FUNCIONES PARA FUTURAS FUNCIONALIDADES
-- ============================================================

-- Función: Obtener estadísticas de un curso específico
CREATE OR REPLACE FUNCTION public.get_estadisticas_curso(nombre_curso TEXT)
RETURNS TABLE (
  total BIGINT,
  completadas BIGINT,
  pendientes BIGINT,
  progreso NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(*) as total,
    COUNT(*) FILTER (WHERE completada = true) as completadas,
    COUNT(*) FILTER (WHERE completada = false) as pendientes,
    ROUND(
      (COUNT(*) FILTER (WHERE completada = true)::NUMERIC / NULLIF(COUNT(*), 0)) * 100, 
      1
    ) as progreso
  FROM public.academic_tasks
  WHERE curso = nombre_curso;
END;
$$ LANGUAGE plpgsql;

-- Función: Marcar tareas vencidas automáticamente
CREATE OR REPLACE FUNCTION public.marcar_tareas_vencidas()
RETURNS INTEGER AS $$
DECLARE
  affected_rows INTEGER;
BEGIN
  -- Esta función puede usarse con un cron job futuro
  -- Por ahora solo retorna el count de tareas vencidas
  SELECT COUNT(*) INTO affected_rows
  FROM public.academic_tasks
  WHERE fecha_entrega < now() 
    AND completada = false;
  
  RETURN affected_rows;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- 7. COMENTARIOS PARA DOCUMENTACIÓN
-- ============================================================

COMMENT ON TABLE public.academic_tasks IS 'Tabla principal para almacenar tareas académicas del dashboard';
COMMENT ON COLUMN public.academic_tasks.id IS 'Identificador único de la tarea (UUID v4)';
COMMENT ON COLUMN public.academic_tasks.titulo IS 'Título/nombre de la tarea (1-200 caracteres)';
COMMENT ON COLUMN public.academic_tasks.curso IS 'Nombre de la materia o curso (1-100 caracteres)';
COMMENT ON COLUMN public.academic_tasks.apuntes IS 'Notas o descripción adicional (máx 2000 caracteres)';
COMMENT ON COLUMN public.academic_tasks.importancia IS 'Nivel de importancia: 1=baja, 3=media, 5=alta';
COMMENT ON COLUMN public.academic_tasks.completada IS 'Estado de la tarea: false=pendiente, true=completada';
COMMENT ON COLUMN public.academic_tasks.fecha_entrega IS 'Fecha y hora límite de entrega (opcional)';
COMMENT ON COLUMN public.academic_tasks.user_id IS 'ID del usuario propietario (para futura autenticación)';
COMMENT ON COLUMN public.academic_tasks.created_at IS 'Fecha y hora de creación automática';
COMMENT ON COLUMN public.academic_tasks.updated_at IS 'Fecha y hora de última actualización automática';

COMMENT ON VIEW public.v_tareas_por_curso IS 'Resumen estadístico de tareas agrupadas por curso';
COMMENT ON VIEW public.v_tareas_proximas IS 'Tareas pendientes con fecha de entrega en los próximos 7 días';
COMMENT ON VIEW public.v_estadisticas_generales IS 'Estadísticas globales de todas las tareas';

-- ============================================================
-- 8. DATOS DE EJEMPLO (OPCIONAL - DESCOMENTA PARA PROBAR)
-- ============================================================

/*
INSERT INTO public.academic_tasks (titulo, curso, apuntes, importancia, completada, fecha_entrega) VALUES
('Ensayo de Historia Moderna', 'Historia', 'Investigar sobre la Revolución Francesa y sus consecuencias', 5, false, now() + INTERVAL '3 days'),
('Ejercicios de Cálculo Cap. 5', 'Matemáticas', 'Resolver ejercicios 1-20 de integrales', 4, false, now() + INTERVAL '5 days'),
('Presentación de Literatura', 'Literatura', 'Preparar slides sobre el Romanticismo', 3, true, now() - INTERVAL '1 day'),
('Laboratorio de Química', 'Química', 'Completar informe del experimento de titulación', 4, false, now() + INTERVAL '2 days'),
('Lectura Cap. 7-9', 'Filosofía', 'Leer y tomar apuntes del libro assignments', 2, false, now() + INTERVAL '7 days'),
('Proyecto Final Programación', 'Informática', 'Desarrollar aplicación web con React y Node', 5, false, now() + INTERVAL '14 days'),
('Ejercicios de Física', 'Física', 'Problemas de cinemática y dinámica', 3, true, now() - INTERVAL '2 days'),
('Trabajo de Investigación', 'Sociología', 'Investigar sobre estructuras sociales', 4, false, now() + INTERVAL '10 days');
*/

-- ============================================================
-- 9. VERIFICACIÓN FINAL
-- ============================================================

-- Mostrar estructura de la tabla creada
SELECT 
  column_name, 
  data_type, 
  is_nullable,
  column_default
FROM information_schema.columns 
WHERE table_schema = 'public' 
  AND table_name = 'academic_tasks'
ORDER BY ordinal_position;

-- Mostrar políticas RLS activas
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd
FROM pg_policies 
WHERE tablename = 'academic_tasks';

-- Mostrar índices creados
SELECT 
  indexname,
  indexdef
FROM pg_indexes 
WHERE tablename = 'academic_tasks';

-- ============================================================
-- ¡SCRIPT COMPLETADO EXITOSAMENTE!
-- ============================================================
