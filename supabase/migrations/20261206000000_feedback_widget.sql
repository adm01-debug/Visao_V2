-- ROLLBACK: `drop policy if exists "feedback_select_proprio_ou_admin" on public.app_feedback;`
-- `drop policy if exists "feedback_insert_autenticado" on public.app_feedback;`
-- `drop policy if exists "feedback_update_admin" on public.app_feedback;`
-- `drop table if exists public.app_feedback;`
-- Apaga o feedback enviado pelos usuarios. Exportar antes se houver dado real.
BEGIN;

-- N-242: o `FeedbackWidget` foi removido em c171dbb33 (limpeza de componentes
-- sem consumidor) e nunca teve onde gravar. Esta tabela da destino ao envio:
-- o usuario escreve, o admin triagem em /admin/feedback.
create table if not exists public.app_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  tipo text not null check (tipo in ('bug', 'feature', 'other')),
  mensagem text not null check (char_length(mensagem) between 1 and 2000),
  nota smallint check (nota in (-1, 1)),
  status text not null default 'novo' check (status in ('novo', 'em_analise', 'resolvido', 'descartado')),
  pagina text,
  user_agent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists app_feedback_created_at_idx on public.app_feedback (created_at desc);
create index if not exists app_feedback_status_idx on public.app_feedback (status);

alter table public.app_feedback enable row level security;

-- Cada usuario ve e cria apenas o proprio feedback; o admin ve e triagem tudo.
drop policy if exists "feedback_select_proprio_ou_admin" on public.app_feedback;
create policy "feedback_select_proprio_ou_admin"
  on public.app_feedback for select
  to authenticated
  using (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));

drop policy if exists "feedback_insert_autenticado" on public.app_feedback;
create policy "feedback_insert_autenticado"
  on public.app_feedback for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "feedback_update_admin" on public.app_feedback;
create policy "feedback_update_admin"
  on public.app_feedback for update
  to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

grant select, insert, update on public.app_feedback to authenticated;

create or replace function public.app_feedback_touch_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists app_feedback_touch on public.app_feedback;
create trigger app_feedback_touch
  before update on public.app_feedback
  for each row execute function public.app_feedback_touch_updated_at();

COMMIT;
