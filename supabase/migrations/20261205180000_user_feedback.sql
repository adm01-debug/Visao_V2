-- N-242: feedback do usuário (widget apagado em c171dbb33, recuperado aqui).
-- Guarda bug/sugestão/outro com avaliação opcional. Dados pessoais no limite
-- mínimo: autor = auth.uid(), nada de e-mail/nome duplicado.

DO $$ BEGIN
  CREATE TYPE public.feedback_kind AS ENUM ('bug', 'feature', 'other');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.user_feedback (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind public.feedback_kind NOT NULL DEFAULT 'other',
  message TEXT NOT NULL CHECK (char_length(btrim(message)) BETWEEN 1 AND 2000),
  rating SMALLINT CHECK (rating IN (-1, 1)),
  page_path TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_user_feedback_created ON public.user_feedback (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_feedback_user ON public.user_feedback (user_id, created_at DESC);

ALTER TABLE public.user_feedback ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "user_feedback insere o proprio" ON public.user_feedback;
CREATE POLICY "user_feedback insere o proprio"
  ON public.user_feedback FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "user_feedback le o proprio" ON public.user_feedback;
CREATE POLICY "user_feedback le o proprio"
  ON public.user_feedback FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

REVOKE ALL ON public.user_feedback FROM anon;
GRANT SELECT, INSERT ON public.user_feedback TO authenticated;

COMMENT ON TABLE public.user_feedback IS 'Feedback enviado pelo widget flutuante (N-242). Leitura restrita ao autor e a admin.';
