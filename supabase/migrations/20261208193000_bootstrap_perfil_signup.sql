-- =============================================================================
-- N-449 - Perfil no cadastro: a funcao existe em producao, o gatilho nunca foi
--         versionado e esta desligado
-- =============================================================================
-- Achado em 2026-12-08 comparando `pg_proc` / `pg_trigger` / `pg_policies` de
-- producao (pmzxbffnbenkmzpnbehb) contra o historico de migrations.
--
-- `public.handle_new_user()` existe no banco (SECURITY DEFINER, search_path
-- `public`) e insere em `public.profiles` quando um usuario se cadastra - mas
-- nenhum gatilho a chama. O unico gatilho em `auth.users` e
-- `on_auth_user_created_assign_role` -> `handle_new_user_role()`, que so concede
-- o papel `viewer`. A `20260711154024_...` chega a executar
-- `REVOKE ALL ON FUNCTION public.handle_new_user()`, prova de que o autor
-- contava com o gatilho ativo. Na pratica: a auto-criacao de perfil esta morta
-- em producao e nunca existiu no historico de migrations.
--
-- Efeito medido: `auth.users` = 6, `public.profiles` = 1. Os 5 usuarios sem linha
-- caem no caminho silencioso do front:
--   * `src/pages/ProfilePage.tsx:60`     - `.update()` em 0 linhas, sem erro, e
--                                          ainda mostra "Perfil atualizado";
--   * `src/hooks/useAvatarUpload.ts:40`  - mesmo `.update()`, avatar nao persiste;
--   * `src/hooks/usePresence.ts:97`      - le `profiles` para o nome exibido.
--
-- Esta migracao (1) recria a funcao exatamente como esta no ar, (2) religa o
-- gatilho em `auth.users` e (3) preenche as linhas faltantes a partir de
-- `auth.users`. O `ON CONFLICT (user_id) DO NOTHING` nao existe na versao do
-- painel: sem ele, um usuario cuja linha ja exista aborta o proprio cadastro.
--
-- ROLLBACK:
--   drop trigger if exists on_auth_user_created_profile on auth.users;
--   -- o backfill e reversivel pela lista exata de `user_id` sem perfil capturada
--   -- antes do INSERT (SELECT u.id FROM auth.users u WHERE NOT EXISTS ...):
--   delete from public.profiles where user_id in (...);

BEGIN;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.profiles (user_id, full_name)
  VALUES (NEW.id, NEW.raw_user_meta_data ->> 'full_name')
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created_profile ON auth.users;
CREATE TRIGGER on_auth_user_created_profile
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

INSERT INTO public.profiles (user_id, full_name)
SELECT u.id, u.raw_user_meta_data ->> 'full_name'
FROM auth.users u
WHERE NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.user_id = u.id);

COMMIT;
