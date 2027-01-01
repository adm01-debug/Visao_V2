BEGIN;
-- E391 — limite e aviso do volume de vídeo contínuo
--
-- ROLLBACK:
--   BEGIN;
--   DROP TRIGGER IF EXISTS trg_clip_avalia_volume ON public.video_clips;
DROP TRIGGER IF EXISTS trg_clip_avalia_volume ON public.stream_recordings;
--   DROP FUNCTION IF EXISTS public.registrar_aviso_de_volume();
--   DROP FUNCTION IF EXISTS public.avaliar_volume_de_video();
--   DROP FUNCTION IF EXISTS public.limite_de_volume_de_video();
--   DROP VIEW IF EXISTS public.video_volume_atual;
--   DROP TABLE IF EXISTS public.video_volume_avisos;
--   DROP TABLE IF EXISTS public.video_volume_config;
--   COMMIT;
--   (nenhum dado é apagado ao desfazer: as tabelas guardam só limite e
--    histórico de aviso, nada de vídeo.)
--
-- Problema: a guarda de 30 dias (`20261230190000`) decidia QUANTO tempo
-- guardar, mas nada media QUANTO espaço isso ocupa. O dono não tinha como
-- saber que o volume passou do previsto antes de a conta chegar.
--
-- Aqui:
--   1. `video_volume_config` guarda o limite em GB (padrão 4.000 GB = a faixa
--      HD de 6 câmeras/30 dias medida em docs/estado/e391-guarda-e-custo.md).
--   2. `video_volume_atual` soma `stream_recordings.file_size_bytes` só do que
--      ainda está na guarda de cada câmera (video_clips não tem tamanho).
--   3. `avaliar_volume_de_video()` compara e, quando o volume passa do limite,
--      grava UM aviso em `video_volume_avisos` e um alerta para o operador em
--      `alerts` (tipo `system`, severidade `high`). Enquanto o volume seguir
--      acima do limite, não repete o aviso; ao voltar para baixo do limite o
--      aviso em aberto é encerrado e um novo excesso avisa de novo.
--   4. O gatilho em `stream_recordings` chama a avaliação quando uma gravação
--      entra (INSERT ou UPDATE de file_size_bytes > 0), então o aviso sai na
--      hora certa sem depender de front.


CREATE TABLE IF NOT EXISTS public.video_volume_config (
  id BOOLEAN PRIMARY KEY DEFAULT true CHECK (id),
  limite_gb NUMERIC(14, 1) NOT NULL DEFAULT 4000
    CONSTRAINT video_volume_limite_positivo CHECK (limite_gb > 0),
  alertar_ao_ultrapassar BOOLEAN NOT NULL DEFAULT true,
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizado_por UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

COMMENT ON TABLE public.video_volume_config IS
  'E391: limite (GB) do volume de vídeo contínuo que dispara aviso ao operador. Linha única (id = true).';
COMMENT ON COLUMN public.video_volume_config.limite_gb IS
  'E391: padrão 4.000 GB = faixa HD (2 Mbps) de 6 câmeras por 30 dias, docs/estado/e391-guarda-e-custo.md.';

INSERT INTO public.video_volume_config (id) VALUES (true)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.video_volume_avisos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tipo TEXT NOT NULL DEFAULT 'volume_acima_do_limite',
  limite_gb NUMERIC(14, 1) NOT NULL,
  volume_gb NUMERIC(14, 1) NOT NULL,
  excesso_gb NUMERIC(14, 1) NOT NULL,
  excesso_percentual NUMERIC(7, 1) NOT NULL,
  clipes INTEGER NOT NULL,
  cameras INTEGER NOT NULL,
  alert_id UUID REFERENCES public.alerts(id) ON DELETE SET NULL,
  aberto BOOLEAN NOT NULL DEFAULT true,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  encerrado_em TIMESTAMPTZ,
  CONSTRAINT video_volume_aviso_tipo CHECK (tipo IN ('volume_acima_do_limite'))
);

COMMENT ON TABLE public.video_volume_avisos IS
  'E391: histórico dos avisos de volume acima do limite. Um aviso por excesso; encerrado quando o volume volta para baixo.';

-- Um único aviso em aberto: o excesso repetido não vira enxurrada de alerta.
CREATE UNIQUE INDEX IF NOT EXISTS uq_video_volume_aviso_aberto
  ON public.video_volume_avisos (tipo)
  WHERE aberto;

CREATE INDEX IF NOT EXISTS idx_video_volume_avisos_criado
  ON public.video_volume_avisos (criado_em DESC);

ALTER TABLE public.video_volume_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.video_volume_avisos ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.video_volume_config FROM anon, authenticated;
REVOKE ALL ON TABLE public.video_volume_avisos FROM anon, authenticated;
GRANT SELECT ON TABLE public.video_volume_config TO authenticated;
GRANT SELECT ON TABLE public.video_volume_avisos TO authenticated;
GRANT ALL ON TABLE public.video_volume_config TO service_role;
GRANT ALL ON TABLE public.video_volume_avisos TO service_role;

-- Qualquer usuário autenticado lê o limite (é um número do sistema, não dado
-- pessoal); só service_role muda, para o valor não ser afrouxado pelo cliente.
DROP POLICY IF EXISTS "Limite de volume e legivel por quem esta logado" ON public.video_volume_config;
-- lint-ignore: R1 policy criada logo abaixo, no mesmo bloco da tabela
CREATE POLICY "Limite de volume e legivel por quem esta logado"
  ON public.video_volume_config FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Avisos de volume sao legiveis por quem esta logado" ON public.video_volume_avisos;
CREATE POLICY "Avisos de volume sao legiveis por quem esta logado"
  ON public.video_volume_avisos FOR SELECT TO authenticated USING (true);

-- Volume ocupado hoje: soma o tamanho das gravações que ainda estão dentro da
-- guarda da própria câmera. A tabela `video_clips` não tem coluna de tamanho
-- (colunas reais: start_time, end_time, duration, status…); o tamanho real
-- gravado é `stream_recordings.file_size_bytes` (nulo/zero = ainda sem
-- tamanho medido, não entra na conta). O total é 0 quando não há gravação —
-- estado vazio legítimo.
CREATE OR REPLACE VIEW public.video_volume_atual
WITH (security_invoker = true)
AS
SELECT
  coalesce(sum(sr.file_size_bytes), 0)::numeric / 1073741824 AS volume_gb,
  count(sr.id) FILTER (WHERE coalesce(sr.file_size_bytes, 0) > 0)::integer AS clipes,
  count(DISTINCT sr.camera_id) FILTER (WHERE coalesce(sr.file_size_bytes, 0) > 0)::integer AS cameras,
  max(coalesce(sr.ended_at, sr.started_at)) AS clipe_mais_recente
FROM public.stream_recordings sr
LEFT JOIN public.recording_configs rc ON rc.camera_id = sr.camera_id
WHERE coalesce(sr.status::text, '') NOT IN ('error', 'deleted')
  AND coalesce(sr.started_at, sr.created_at) >= now() - make_interval(days => coalesce(rc.retention_days, 30));

COMMENT ON VIEW public.video_volume_atual IS
  'E391: GB ocupados pelas gravações (stream_recordings.file_size_bytes) ainda dentro da guarda (retention_days) de cada câmera.';

GRANT SELECT ON public.video_volume_atual TO authenticated, service_role;

-- Limite vigente (nunca NULL: cai no padrão se a linha faltar).
CREATE OR REPLACE FUNCTION public.limite_de_volume_de_video()
RETURNS numeric
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
  SELECT coalesce((SELECT limite_gb FROM public.video_volume_config WHERE id), 4000);
$fn$;

REVOKE ALL ON FUNCTION public.limite_de_volume_de_video() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.limite_de_volume_de_video() TO authenticated, service_role;

-- Avalia volume x limite. Devolve o estado em JSON, sempre, sem erro.
--   acao = 'sem_limite'        -> dono desligou o aviso
--   acao = 'abaixo_do_limite'  -> volume <= limite (encerra aviso em aberto, se houver)
--   acao = 'aviso_criado'      -> passou do limite e não havia aviso em aberto
--   acao = 'aviso_ja_aberto'   -> segue acima do limite; não duplica
CREATE OR REPLACE FUNCTION public.avaliar_volume_de_video()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
DECLARE
  v_limite         numeric;
  v_alertar        boolean;
  v_volume         numeric;
  v_clipes         integer;
  v_cameras        integer;
  v_excesso        numeric;
  v_excesso_pct    numeric;
  v_aberto         uuid;
  v_alert_id       uuid;
  v_aviso_id       uuid;
  v_dono           uuid;
BEGIN
  SELECT limite_gb, alertar_ao_ultrapassar
    INTO v_limite, v_alertar
    FROM public.video_volume_config
   WHERE id;

  v_limite := coalesce(v_limite, 4000);

  SELECT coalesce(volume_gb, 0), coalesce(clipes, 0), coalesce(cameras, 0)
    INTO v_volume, v_clipes, v_cameras
    FROM public.video_volume_atual;

  v_volume := round(coalesce(v_volume, 0), 1);

  -- Dono do clipe mais recente dentro da guarda: alerts.user_id e NOT NULL e o
  -- gatilho roda no contexto do usuario que gravou o clipe.
  SELECT sr.user_id INTO v_dono
    FROM public.stream_recordings sr
    LEFT JOIN public.recording_configs rc ON rc.camera_id = sr.camera_id
   WHERE coalesce(sr.status::text, '') NOT IN ('error', 'deleted')
     AND coalesce(sr.started_at, sr.created_at) >= now() - make_interval(days => coalesce(rc.retention_days, 30))
   ORDER BY coalesce(sr.started_at, sr.created_at) DESC
   LIMIT 1;
  IF v_dono IS NULL THEN
    SELECT c.user_id INTO v_dono FROM public.cameras c ORDER BY c.created_at LIMIT 1;
  END IF;

  SELECT id INTO v_aberto
    FROM public.video_volume_avisos
   WHERE aberto
   ORDER BY criado_em DESC
   LIMIT 1;

  IF NOT coalesce(v_alertar, true) THEN
    RETURN jsonb_build_object(
      'acao', 'sem_limite', 'limite_gb', v_limite, 'volume_gb', v_volume,
      'clipes', v_clipes, 'cameras', v_cameras);
  END IF;

  -- Guarda de volume: só avisa acima do limite. Igual ao limite ainda é aceito
  -- (o dono comprou o limite; o aviso é para o que passou dele).
  IF v_volume <= v_limite THEN
    IF v_aberto IS NOT NULL THEN
      UPDATE public.video_volume_avisos
         SET aberto = false, encerrado_em = now()
       WHERE id = v_aberto;
    END IF;
    RETURN jsonb_build_object(
      'acao', 'abaixo_do_limite', 'limite_gb', v_limite, 'volume_gb', v_volume,
      'clipes', v_clipes, 'cameras', v_cameras,
      'aviso_encerrado', v_aberto IS NOT NULL);
  END IF;

  IF v_aberto IS NOT NULL THEN
    RETURN jsonb_build_object(
      'acao', 'aviso_ja_aberto', 'limite_gb', v_limite, 'volume_gb', v_volume,
      'clipes', v_clipes, 'cameras', v_cameras, 'aviso_id', v_aberto);
  END IF;

  v_excesso := round(v_volume - v_limite, 1);
  v_excesso_pct := round((v_volume - v_limite) / v_limite * 100, 1);

  INSERT INTO public.alerts (camera_id, camera_name, user_id, type, severity, message)
  VALUES (
    NULL,
    'Armazenamento',
    v_dono,
    'operations'::public.alert_type,
    'high'::public.rule_severity,
    format('Volume de vídeo em %s GB passou do limite de %s GB (%s%%, %s clipes de %s câmeras).',
           v_volume, v_limite, v_excesso_pct, v_clipes, v_cameras)
  )
  RETURNING id INTO v_alert_id;

  INSERT INTO public.video_volume_avisos
    (limite_gb, volume_gb, excesso_gb, excesso_percentual, clipes, cameras, alert_id)
  VALUES (v_limite, v_volume, v_excesso, v_excesso_pct, v_clipes, v_cameras, v_alert_id)
  RETURNING id INTO v_aviso_id;

  RETURN jsonb_build_object(
    'acao', 'aviso_criado', 'limite_gb', v_limite, 'volume_gb', v_volume,
    'excesso_gb', v_excesso, 'excesso_percentual', v_excesso_pct,
    'clipes', v_clipes, 'cameras', v_cameras,
    'aviso_id', v_aviso_id, 'alert_id', v_alert_id);
END;
$fn$;

REVOKE ALL ON FUNCTION public.avaliar_volume_de_video() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.avaliar_volume_de_video() TO authenticated, service_role;

-- Chamada pelo gatilho: nada de erro de medição pode impedir o clipe de entrar.
CREATE OR REPLACE FUNCTION public.registrar_aviso_de_volume()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
BEGIN
  PERFORM public.avaliar_volume_de_video();
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'E391: avaliacao de volume falhou (%): %', SQLERRM, SQLSTATE;
  RETURN NULL;
END;
$fn$;

REVOKE ALL ON FUNCTION public.registrar_aviso_de_volume() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_clip_avalia_volume ON public.video_clips;
DROP TRIGGER IF EXISTS trg_clip_avalia_volume ON public.stream_recordings;
CREATE TRIGGER trg_clip_avalia_volume
AFTER INSERT OR UPDATE OF file_size_bytes ON public.stream_recordings
FOR EACH ROW
WHEN (coalesce(NEW.file_size_bytes, 0) > 0)
EXECUTE FUNCTION public.registrar_aviso_de_volume();

COMMIT;
