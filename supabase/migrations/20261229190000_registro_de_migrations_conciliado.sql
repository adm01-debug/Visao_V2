-- O registro de migrations perdeu o rastro do que já está no banco.
--
-- Entre 10 e 18/12 as migrations foram aplicadas direto no SQL Editor, sem deixar linha em
-- `supabase_migrations.schema_migrations`. O esquema está certo; o papel não. Consequência: o
-- `supabase db push` lê "não aplicada" e tentaria rodar 44 migrations de novo em produção.
--
-- Esta migration só escreve no registro, nunca no esquema: marca como aplicado o que foi conferido
-- objeto por objeto. As duas que realmente faltam continuam fora daqui de propósito:
--   * 20261218100000_kpi_goals_metas_de_produtividade -> `public.kpi_goals` não existe
--   * 20261226180000_rate_limit_persistente         -> `consume_rate_limit()` não existe
--   * 20261229170000_limpar_dados_arquiva            -> `limpar_dados()` não existe
-- Elas entram por deploy normal, depois desta.
--
-- Como rodar: com esta já aplicada, `supabase db push --include-all` executa só as de 18, 26 e 29/12.
-- ROLLBACK: `DELETE FROM supabase_migrations.schema_migrations WHERE version BETWEEN '20261210000000' AND '20261219120000' AND <as versões listadas abaixo>;`
BEGIN;

INSERT INTO supabase_migrations.schema_migrations (version, statements, name) VALUES
  -- aplicadas em 10-18/12 e conferidas no banco em 30/12
  ('20261210120000', '{}', 'cron_secret_lista_completa'),
  ('20261210130000', '{}', 'lock_do_tiering_em_tabela'),
  ('20261210140000', '{}', 'convergencia_helpers_cron'),
  ('20261210150000', '{}', 'revoga_truncate_e_trigger_das_tabelas'),
  ('20261210160000', '{}', 'escrita_so_por_rotina_nas_tabelas_de_prova'),
  ('20261210160001', '{}', 'revoga_execute_das_rotinas_internas'),
  ('20261210170000', '{}', 'politicas_storage_plantas_emap'),
  ('20261211100000', '{}', 'restaura_cadencia_por_minuto_dos_crons'),
  ('20261211103000', '{}', 'attestations_somente_insercao'),
  ('20261211120000', '{}', 'crons_entregam_segredo_a_todas_as_edges'),
  ('20261211180000', '{}', 'forca_rls_historico_conciliacoes'),
  ('20261211190000', '{}', 'restaura_reconhecimento_alertas_manutencao'),
  ('20261211194500', '{}', 'grants_das_validadoras_de_check'),
  ('20261211201000', '{}', 'grants_silences_so_leitura_direta'),
  ('20261211210000', '{}', 'guarda_funcoes_operacionais_sensiveis'),
  ('20261211220000', '{}', 'fecha_definer_residual'),
  ('20261211230000', '{}', 'rls_policies_to_authenticated'),
  ('20261211233000', '{}', 'acl_trilhas_append_only'),
  ('20261211234000', '{}', 'forca_rls_trilhas_de_retencao'),
  ('20261211235000', '{}', 'remove_funcoes_orfas_restantes'),
  ('20261211240000', '{}', 'desativa_cron_particionamento_orfao'),
  ('20261212010000', '{}', 'fix_coletor_backlog_sem_default'),
  ('20261212020000', '{}', 'fix_autoteste_decaimento_honrado'),
  ('20261212100000', '{}', 'revoga_grants_excedentes_residual'),
  ('20261212120000', '{}', 'heatmap_snapshots_produtor'),
  ('20261212130000', '{}', 'telegram_config_no_servidor'),
  ('20261212160000', '{}', 'selftest_retencao_ignora_fotos_reais'),
  ('20261212180000', '{}', 'autoteste_decaimento_congelamento_limitado'),
  ('20261212193000', '{}', 'consentimento_biometrico'),
  ('20261212200000', '{}', 'api_keys_integradores'),
  ('20261212210000', '{}', 'centroide_com_security_definer'),
  ('20261212220000', '{}', 'resolucao_automatica_de_alertas'),
  ('20261212233000', '{}', 'tique_do_minuto_consolidado'),
  ('20261213050000', '{}', 'tique_do_minuto_absorve_tres_jobs'),
  ('20261213120000', '{}', 'tique_webhook_retry_segredo_certo'),
  ('20261213140000', '{}', 'vigia_nao_cobra_rotina_sem_como_agir'),
  ('20261213141500', '{}', 'remove_registros_simulados'),
  ('20261213150000', '{}', 'escalada_nao_escala_despachante_mudo'),
  ('20261214014000', '{}', 'alerta_de_particionamento_aposentado_nao_e_incidente'),
  ('20261214140000', '{}', 'web_vitals_events'),
  ('20261218120000', '{}', 'corrige_guarda_x2_da_prova_adversarial'),
  -- aplicadas em 06/12: `app_feedback` existe no banco
  ('20261206000001', '{}', 'feedback_widget')
ON CONFLICT (version) DO NOTHING;

COMMIT;
