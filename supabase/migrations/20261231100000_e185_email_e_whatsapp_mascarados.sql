BEGIN;

-- E185: e-mail e WhatsApp do destinatario deixam de ser lidos direto na tabela.
--
-- Antes: o papel authenticated tinha SELECT em notification_recipients e a policy
-- recipients_own_select liberava a linha inteira (user_id = auth.uid()). O e-mail
-- chegava ao navegador por leitura direta da tabela, com select('*') na tela.
--
-- Agora: a leitura passa por esta visao security_invoker=false, que filtra pelo
-- dono (ou administrador) e devolve o contato ja mascarado. A escrita continua
-- direto na tabela, com as policies proprias dela.
--
-- ROLLBACK: supabase/volta/20261231100000_e185_email_e_whatsapp_mascarados.volta.sql
-- (a tela precisa voltar a ler a tabela e a mostrar email/whatsapp_phone).

-- Mascara de e-mail: mantem o inicio do local e o dominio, esconde o resto.
CREATE OR REPLACE FUNCTION public.mascarar_email(_email text)
RETURNS text
LANGUAGE sql IMMUTABLE
SET search_path = public, pg_temp
AS $$
  SELECT CASE
    WHEN _email IS NULL OR position('@' IN _email) = 0 THEN NULL
    ELSE left(_email, 2) || repeat('*', greatest(length(_email) - 2, 1))
  END
$$;

COMMENT ON FUNCTION public.mascarar_email(text) IS
  'Devolve o e-mail com o dominio visivel e o restante oculto. Usada pela visao notification_recipients_seguro.';

-- Mascara de WhatsApp: mantem DDI e DDD, esconde o numero.
CREATE OR REPLACE FUNCTION public.mascarar_telefone(_fone text)
RETURNS text
LANGUAGE sql IMMUTABLE
SET search_path = public, pg_temp
AS $$
  SELECT CASE
    WHEN _fone IS NULL THEN NULL
    ELSE left(regexp_replace(_fone, '\D', '', 'g'), 4) || '****'
  END
$$;

COMMENT ON FUNCTION public.mascarar_telefone(text) IS
  'Devolve DDI e DDD de um telefone e oculta o restante. Usada pela visao notification_recipients_seguro.';

CREATE OR REPLACE VIEW public.notification_recipients_seguro
WITH (security_invoker = false, security_barrier = true) AS
SELECT
  r.id,
  r.user_id,
  r.name,
  r.min_severity,
  r.channels,
  r.active,
  r.created_at,
  r.updated_at,
  CASE WHEN r.user_id = auth.uid()
       THEN public.mascarar_email(r.email)
  END AS email_mascarado,
  CASE WHEN r.user_id = auth.uid()
       THEN public.mascarar_telefone(r.whatsapp_phone)
  END AS whatsapp_mascarado,
  r.email IS NOT NULL AS tem_email,
  r.whatsapp_phone IS NOT NULL AS tem_whatsapp
FROM public.notification_recipients r
WHERE r.user_id = auth.uid()
   OR public.has_role(auth.uid(), 'admin'::public.app_role);

-- As funcoes de mascara nascem com EXECUTE para PUBLIC (padrao do Postgres).
-- Elas nao sao RPC: nada no front as chama por /rest/v1/rpc. Ficam so para a
-- visao, que roda como dono. Visitante (anon) nao executa.
REVOKE ALL ON FUNCTION public.mascarar_email(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.mascarar_telefone(text) FROM PUBLIC, anon;

COMMENT ON VIEW public.notification_recipients_seguro IS
  'Destinatarios visiveis ao usuario logado, com e-mail e WhatsApp mascarados. A tabela base nao tem mais leitura para authenticated.';

REVOKE ALL ON public.notification_recipients_seguro FROM PUBLIC, anon;
GRANT SELECT ON public.notification_recipients_seguro TO authenticated;

-- Sem leitura direta do dado pessoal: e-mail, WhatsApp e o restante da linha
-- saem do banco apenas pela visao mascarada.
REVOKE SELECT ON public.notification_recipients FROM authenticated, anon;
-- EXCECAO: update/delete da propria linha com .eq('id') precisam enxergar id
-- (WHERE id = ...) e a policy recipients_own_select autoriza a linha do dono.
-- Sem isto o Postgres devolve "permission denied for table notification_recipients"
-- ao editar ou excluir o proprio destinatario (medido pelo coordenador, 10946).
GRANT SELECT (id) ON public.notification_recipients TO authenticated;
DROP POLICY IF EXISTS recipients_own_select ON public.notification_recipients;
CREATE POLICY recipients_own_select ON public.notification_recipients
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

COMMIT;