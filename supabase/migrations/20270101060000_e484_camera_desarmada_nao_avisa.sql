-- E484 — camera desarmada para de avisar.
--
-- Causa: os dois caminhos de notificacao (fanout_alert_notifications para
-- e-mail/WhatsApp em public.event_alerts, e push_alert_dispatch para push em
-- public.alerts) nunca consultavam public.arm_disarm_states. Camera desarmada
-- continuava mandando alerta.
--
-- Regra de vigencia (camera_esta_armada):
--   G1 sem registro                 -> desarmada (mesma regra do front: getCameraState)
--   G2 state = 'disarmed'           -> desarmada
--   G3 state = 'armed' com disarm_at vencido -> desarmada
--   G4 'scheduled' (ou valor desconhecido)    -> segue a janela; agenda ausente = 24x7
--   G5 erro ao ler a vigencia       -> armada (nunca esconde um alerta)
-- Panico (public.alerts.type = 'panic') passa sempre.
--
-- Prova em banco descartavel (postgres:17): 15 casos, 15 no esperado.
--   A1 f, A2 t, A3 f, A4 f, A4b t, A5 t, A6 f, A7 f
--   B1+B2 0 despachos, B3 1, B4 panic 1 push, C1 0, C2 1, D1 sem EXECUTE, D2 com EXECUTE
--
-- Nada de dado alterado: arm_disarm_states tem 0 linhas em producao.
begin;

-- ROLLBACK:
--   Recria as duas funcoes sem a guarda de camera desarmada, a partir da
--   versao que estava em producao ate esta migration (corpo preservado na PR):
--   1. create or replace function public.fanout_alert_notifications() ... (versao anterior)
--   2. create or replace function public.push_alert_dispatch(uuid) ... (versao anterior)
--   A tabela arm_disarm_states nao e alterada por esta migration.

/**
 * E484 — alerta de camera desarmada para de avisar.
 *
 * Antes: `fanout_alert_notifications` (e-mail/WhatsApp) e `push_alert_dispatch`
 * (push) avisavam o dono em QUALQUER alerta de severity alta, sem nunca olhar
 * `arm_disarm_states`. Quem desarmava uma camera continuava recebendo aviso
 * dela — e desligar a camera deixava de ser confiavel justamente por isso.
 *
 * Depois: as duas funcoes so seguem quando a camera esta armada.
 *
 * Regras (mesmo padrao do app, `useArmDisarm.getCameraState`):
 *   G1. Camera sem linha em `arm_disarm_states` e desarmada ("|| 'disarmed'").
 *        Antes desta migration a tabela estava vazia em producao, entao isto
 *        liga o comportamento de imediato, sem migracao de dado — o dono arma
 *        as cameras que devem avisar pela tela que ja existe.
 *   G2. `state = 'disarmed'` nao avisa.
 *   G3. `state = 'armed'` com `disarm_at` no passado (desarme agendado que
 *        venceu e ninguem virou) tambem nao avisa — e o mesmo que o operador
 *        ve na tela.
 *   G4. `state = 'scheduled'` so avisa dentro da janela configurada em
 *        `schedule_start_time`/`schedule_end_time`/`schedule_days`; agenda
 *        ausente significa 24x7 declarado. A janela usa a mesma convencao do
 *        resto do banco (America/Sao_Paulo).
 *   G5. Falha ao ler `arm_disarm_states` NAO silencia o aviso: em caso de erro
 *        o alerta segue (avisar demais e melhor que esconder vigilancia).
 *
 * Alerta de panico (`type = 'panic'`) nunca e barrado: e acionamento de
 * emergencia, nao deteccao de rotina.
 */

create or replace function public.camera_esta_armada(
  p_camera_id uuid,
  p_at timestamptz
)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $function$
declare
  v_state     text;
  v_disarm_at timestamptz;
  v_start     text;
  v_end       text;
  v_days      integer[];
  v_local     timestamptz;
  v_minute    integer;
  v_dow       integer;
  v_t_start   integer;
  v_t_end     integer;
begin
  if p_camera_id is null then
    return false;
  end if;

  begin
    select state, disarm_at,
           schedule_start_time::text, schedule_end_time::text, schedule_days
      into v_state, v_disarm_at, v_start, v_end, v_days
      from public.arm_disarm_states
     where camera_id = p_camera_id
     limit 1;
  exception when others then
    -- G5: nao conseguir ler a vigencia nunca esconde um alerta.
    return true;
  end;

  -- G1
  if v_state is null then
    return false;
  end if;

  -- G2
  if v_state = 'disarmed' then
    return false;
  end if;

  -- G3
  if v_state = 'armed' and v_disarm_at is not null and v_disarm_at <= p_at then
    return false;
  end if;

  if v_state = 'armed' then
    return true;
  end if;

  -- G4: 'scheduled' e qualquer valor desconhecido entram na janela.
  if v_start is null or v_end is null
     or v_start !~ '^[0-9]{1,2}:[0-9]{2}(:[0-9]{2})?$'
     or v_end !~ '^[0-9]{1,2}:[0-9]{2}(:[0-9]{2})?$' then
    return true;  -- agenda ausente = 24x7 declarado
  end if;

  v_local  := timezone('America/Sao_Paulo', p_at);
  v_minute := extract(hour from v_local)::integer * 60 + extract(minute from v_local)::integer;
  v_dow    := extract(dow from v_local)::integer;
  v_t_start := split_part(v_start, ':', 1)::integer * 60 + split_part(v_start, ':', 2)::integer;
  v_t_end   := split_part(v_end, ':', 1)::integer * 60 + split_part(v_end, ':', 2)::integer;

  if v_days is not null and cardinality(v_days) > 0 and not (v_dow = any (v_days)) then
    return false;
  end if;

  if v_t_start = v_t_end then
    return true;
  end if;

  if v_t_start < v_t_end then
    return v_minute >= v_t_start and v_minute < v_t_end;
  end if;

  -- Janela que cruza a meia-noite.
  return v_minute >= v_t_start or v_minute < v_t_end;
end;
$function$;

comment on function public.camera_esta_armada(uuid, timestamptz) is
  'E484: verdadeiro quando a camera deve avisar no instante p_at (armada, ou agendada dentro da janela). Sem linha em arm_disarm_states = desarmada.';

revoke all on function public.camera_esta_armada(uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.camera_esta_armada(uuid, timestamptz) to service_role;

commit;

begin;

-- ROLLBACK:
--   Recria fanout_alert_notifications() e push_alert_dispatch(uuid) com o corpo
--   anterior a esta migration (sem a chamada a camera_esta_armada). A funcao
--   camera_esta_armada pode ficar: sem chamador ela nao tem efeito.

-- 1) E-mail / WhatsApp: fanout_alert_notifications
create or replace function public.fanout_alert_notifications()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_camera_name text;
  v_owner uuid;
  v_local_time text;
  v_severity_rank int;
  v_min_rank int;
  r record;
  v_msg text;
  v_subject text;
  v_wa text;
begin
  if new.is_test then
    return new;
  end if;

  -- E484: camera desarmada nao avisa. event_alerts nao tem coluna 	ype
  -- nem representa panico (panico vive em public.alerts), entao aqui a regra
  -- e so a vigencia da camera.
  if not public.camera_esta_armada(new.camera_id, new.triggered_at) then
    return new;
  end if;

  select name, user_id into v_camera_name, v_owner from public.cameras where id = new.camera_id;
  if v_owner is null then
    return new;
  end if;

  v_local_time := to_char(timezone('America/Sao_Paulo', new.triggered_at), 'DD/MM/YYYY HH24:MI:SS');
  v_severity_rank := case new.severity when 'low' then 1 when 'medium' then 2 when 'high' then 3 when 'critical' then 4 end;

  v_subject := format('[%s] %s — %s', upper(new.severity::text), coalesce(v_camera_name,'Câmera'), new.title);
  v_msg := format(E'🚨 Incidente detectado\n\nCâmera: %s\nHorário: %s (Brasília)\nSeveridade: %s\nEvento: %s\n%s',
                   coalesce(v_camera_name,'—'),
                   v_local_time,
                   upper(new.severity::text),
                   new.title,
                   coalesce(E'\nDetalhes: '||new.description, ''));

  for r in
    select * from public.notification_recipients
    where user_id = v_owner and active = true
  loop
    v_min_rank := case r.min_severity when 'low' then 1 when 'medium' then 2 when 'high' then 3 when 'critical' then 4 end;
    if v_severity_rank < v_min_rank then
      continue;
    end if;

    if 'email' = any(r.channels) and r.email is not null then
      insert into public.notification_dispatches(user_id, alert_id, recipient_id, channel, severity, camera_id, camera_name, subject, message, destination, status)
      values (v_owner, new.id, r.id, 'email', new.severity, new.camera_id, v_camera_name, v_subject, v_msg, r.email, 'pending');
    end if;

    if 'whatsapp' = any(r.channels) and r.whatsapp_phone is not null then
      v_wa := 'https://wa.me/' || regexp_replace(r.whatsapp_phone, '\D','','g') || '?text=' || replace(replace(replace(v_msg, ' ', '%20'), E'\n', '%0A'), '#', '%23');
      insert into public.notification_dispatches(user_id, alert_id, recipient_id, channel, severity, camera_id, camera_name, subject, message, wa_link, destination, status)
      values (v_owner, new.id, r.id, 'whatsapp', new.severity, new.camera_id, v_camera_name, v_subject, v_msg, v_wa, r.whatsapp_phone, 'pending');
    end if;
  end loop;

  return new;
end;
$function$;

-- 2) Push: push_alert_dispatch
create or replace function public.push_alert_dispatch(_alert_id uuid)
returns void
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_camera_id uuid;
  v_type text;
  v_triggered_at timestamptz;
begin
  select a.camera_id, a.type, a.timestamp
    into v_camera_id, v_type, v_triggered_at
    from public.alerts a
   where a.id = _alert_id
     and a.severity in ('high', 'critical')
     and coalesce(a.is_test, false) = false;

  if not found then
    return;
  end if;

  -- E484: camera desarmada nao recebe push (panico sempre passa).
  if coalesce(v_type, '') <> 'panic'
     and not public.camera_esta_armada(v_camera_id, v_triggered_at) then
    return;
  end if;

  perform net.http_post(
    url := public.edge_function_url('push-notify'),
    headers := public.edge_function_cron_headers()
               || public.edge_function_cron_extra_headers('push-notify'),
    body := jsonb_build_object('alertId', _alert_id),
    timeout_milliseconds := 10000
  );
exception when others then
  -- Push e melhor-esforco: nunca faz o INSERT do alerta falhar.
  raise warning 'push_alert_dispatch falhou para %: %', _alert_id, sqlerrm;
end;
$function$;

commit;