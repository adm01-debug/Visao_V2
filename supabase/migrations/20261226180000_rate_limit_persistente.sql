-- E035 (N-149): o limite de uso deixa de morar na memoria da instancia.
--
-- O contador antigo (`_shared/rateLimiter.ts`) guardava tudo num Map por
-- instancia de edge. Cada instancia nova comecava do zero, entao o limite de
-- 10 por minuto da IA, 20 dos avisos e 60 do resto nao valia de verdade: quem
-- chamasse 10 vezes em paralelo podia cair em 10 instancias diferentes.
--
-- Aqui o contador passa a ficar no banco, com uma linha por (chave, janela).
-- A chave e do PRODUTO (usuario, ou IP quando nao ha usuario logado), nunca
-- do fornecedor. Nenhum texto livre entra na tabela: so a chave e o numero.

-- ROLLBACK:
--   BEGIN;
--     SELECT cron.unschedule('limpa-rate-limit-diario');
--     DROP FUNCTION IF EXISTS public.consume_rate_limit(TEXT, INTEGER, INTEGER, TIMESTAMPTZ);
--     DROP FUNCTION IF EXISTS public.limpar_rate_limit_expirados(TIMESTAMPTZ);
--     DROP TABLE IF EXISTS public.rate_limit_hits;
--   COMMIT;
--
-- Antes de reverter, publique as edges que chamam consume_rate_limit: elas tem
-- volta automatica para o contador em memoria quando a funcao nao existe, mas
-- o ideal e reverter codigo e banco na mesma janela. Nada se perde alem do
-- contador do minuto corrente.

BEGIN;

-- lint-ignore: R9 tabela interna: so service_role escreve e le, sem dono
CREATE TABLE IF NOT EXISTS public.rate_limit_hits (
  chave TEXT NOT NULL,
  janela_inicio TIMESTAMPTZ NOT NULL,
  quantidade INTEGER NOT NULL DEFAULT 0 CHECK (quantidade >= 0),
  expira_em TIMESTAMPTZ NOT NULL,
  PRIMARY KEY (chave, janela_inicio)
);

COMMENT ON TABLE public.rate_limit_hits IS
  'Contador de janela deslizante fixa consumido por consume_rate_limit(). Linha por (chave, inicio da janela). Limpa uma vez por dia por limpar_rate_limit_expirados().';

-- A limpeza diaria varre por data: indice para nao virar varredura completa.
CREATE INDEX IF NOT EXISTS idx_rate_limit_hits_expira_em
  ON public.rate_limit_hits (expira_em);

-- RLS: a tabela e do servidor. Mesmo assim fica com RLS ligada e sem policy
-- de nenhum papel do cliente — a funcao SECURITY DEFINER e o unico caminho.
ALTER TABLE public.rate_limit_hits ENABLE ROW LEVEL SECURITY;

-- Sem GRANT para anon nem authenticated: quem consulta a tabela pelo PostgREST
-- recebe 401 antes de chegar na RLS. service_role continua podendo tudo.
REVOKE ALL ON public.rate_limit_hits FROM anon;
REVOKE ALL ON public.rate_limit_hits FROM authenticated;
GRANT ALL ON public.rate_limit_hits TO service_role;

-- consume_rate_limit: incrementa a janela corrente e devolve true enquanto
-- estiver dentro do limite. p_janela_segundos e o tamanho da janela; a janela
-- real e alinhada a partir de p_agora para dar o mesmo reset para todos que
-- usam a mesma chave.
CREATE OR REPLACE FUNCTION public.consume_rate_limit(
  p_chave TEXT,
  p_limite INTEGER,
  p_janela_segundos INTEGER,
  p_agora TIMESTAMPTZ DEFAULT now()
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _inicio TIMESTAMPTZ;
  _quantidade INTEGER;
BEGIN
  IF p_chave IS NULL OR length(p_chave) = 0 THEN
    RAISE EXCEPTION 'chave obrigatoria' USING ERRCODE = '22023';
  END IF;
  IF p_limite IS NULL OR p_limite <= 0 THEN
    RAISE EXCEPTION 'limite deve ser positivo' USING ERRCODE = '22023';
  END IF;
  IF p_janela_segundos IS NULL OR p_janela_segundos <= 0 THEN
    RAISE EXCEPTION 'janela deve ser positiva' USING ERRCODE = '22023';
  END IF;

  -- Inicio da janela alinhado ao multiplo de p_janela_segundos.
  _inicio := to_timestamp(
    floor(extract(epoch FROM p_agora) / p_janela_segundos) * p_janela_segundos
  );

  INSERT INTO public.rate_limit_hits (chave, janela_inicio, quantidade, expira_em)
  VALUES (p_chave, _inicio, 1, _inicio + make_interval(secs => p_janela_segundos))
  ON CONFLICT (chave, janela_inicio) DO UPDATE
    SET quantidade = public.rate_limit_hits.quantidade + 1
  RETURNING quantidade INTO _quantidade;

  RETURN _quantidade <= p_limite;
END;
$$;

COMMENT ON FUNCTION public.consume_rate_limit(TEXT, INTEGER, INTEGER, TIMESTAMPTZ) IS
  'Consome 1 do limite. true = pode seguir, false = estourou a janela. Chamada so pelo service_role.';

-- Limpeza: remove janelas vencidas. Chamada pelo cron diario; tambem pode ser
-- chamada a mao sem efeito colateral.
CREATE OR REPLACE FUNCTION public.limpar_rate_limit_expirados(
  p_agora TIMESTAMPTZ DEFAULT now()
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _removidas INTEGER;
BEGIN
  DELETE FROM public.rate_limit_hits WHERE expira_em < p_agora;
  GET DIAGNOSTICS _removidas = ROW_COUNT;
  RETURN _removidas;
END;
$$;

COMMENT ON FUNCTION public.limpar_rate_limit_expirados(TIMESTAMPTZ) IS
  'Remove janelas de rate limit ja vencidas. Chamada pelo cron diario.';

-- Nenhum papel do cliente executa as duas funcoes: so service_role (edge) e
-- o cron interno. Tirar so de PUBLIC nao basta: a permissao padrao do schema
-- entrega EXECUTE direto a authenticated.
REVOKE ALL ON FUNCTION public.consume_rate_limit(TEXT, INTEGER, INTEGER, TIMESTAMPTZ)
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.limpar_rate_limit_expirados(TIMESTAMPTZ)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_rate_limit(TEXT, INTEGER, INTEGER, TIMESTAMPTZ) TO service_role;
GRANT EXECUTE ON FUNCTION public.limpar_rate_limit_expirados(TIMESTAMPTZ) TO service_role;

-- Limpeza diaria so dos contadores de janelas vencidas.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.schedule(
      'limpa-rate-limit-diario', '25 4 * * *', 'SELECT public.limpar_rate_limit_expirados()'
    );
  END IF;
END;
$$;

COMMIT;