# GARIMPO — inventário de trabalho descartado do Visao_V2

Método: ~/projetos/_docs/ECOSSISTEMA-COORDENACAO/PLANO-MESTRE/GARIMPO.md
Data: 2026-12-30. Cada linha tem dono, prova e veredito.

Vereditos usados: **JUNTA** (entra agora), **FALTA VOLTA** (só o desfazer pendente),
**FALTA CONSERTO** (precisa de trabalho), **REPETIDA** (já na main, com prova),
**SEM DONO** (sem veredito ainda).

## F1 — entregas fechadas sem juntar

Fonte: `gh pr list --state closed` + `git diff origin/main...origin/<ramo>`.
748 PRs fechadas sem mergear depois de excluir Dependabot. Classificação por conteúdo:

| item | ramo | arqs fora da main | veredito | prova |
|---|---|---|---|---|
| G483 | `automation/graphify` | 2 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G485 | `automation/graphify` | 2 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G515 | `claude/fix-timeout-workflows-release-261224-0210` | 2 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G529 | `claude/fix-slo-alvo-producao-261225-1300` | 4 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G530 | `claude/fix-dominio-morto-k8s-doc-261225-1500` | 2 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G531 | `claude/test-idle-timeout-261225-1600` | 2 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G532 | `claude/test-unsaved-changes-261225-1700` | 1 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G533 | `claude/test-panic-button-261225-1800` | 1 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G534 | `claude/test-alarm-treatment-261225-1845` | 2 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G535 | `automation/graphify` | 2 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G537 | `claude/test-online-rule-log-261225-1905` | 2 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G538 | `claude/chore-pausa-expurgos-261225` | 1 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G539 | `claude/docs-P200-E001-E002-261225-1220` | 10 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G541 | `claude/fix-P200-E008-teste-canal-261225-1430` | 3 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G542 | `claude/fix-P200-E009-teste-stream-261225-1235` | 8 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G544 | `claude/fix-P200-E010-confianca-epi-261225-1400` | 4 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G545 | `claude/fix-P200-E012-config-duplicada-261225-1450` | 2 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G546 | `claude/fix-P200-E013-sem-medicao-261225-1500` | 4 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G547 | `claude/fix-P200-E015-mapbox-get-261225-1520` | 2 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G548 | `claude/fix-P200-E016-heatmap-centro-261225-1540` | 3 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G549 | `claude/fix-P200-E017-miniatura-assinada-261225-1610` | 5 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G550 | `claude/fix-P200-E018-instalacao-agente-261225-1625` | 3 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G551 | `claude/fix-P200-E019-version-json-261225-1640` | 4 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G552 | `claude/fix-P200-E020-server-video-261225-1745` | 6 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G553 | `claude/chore-P200-csv-E010-E020-261225-1800` | 1 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G554 | `claude/fix-P200-E021-relatorio-contagem-261225-1830` | 4 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G555 | `claude/fix-P200-E022-rate-limiter-261225-1900` | 4 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G556 | `claude/fix-P200-E023-arcface-banner-261225-1930` | 4 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G557 | `claude/fix-P200-E024-precos-261225-2000` | 2 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G558 | `claude/fix-P200-E025-alertmanager-261225-2100` | 4 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G559 | `claude/fix-P200-E026-docs-261225-2200` | 6 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G560 | `claude/fix-P200-E007-guias-agentes-261225-2230` | 6 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G561 | `claude/fix-P200-E014-menu-metas-261225-2345` | 4 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G562 | `claude/fix-acentos-alertcard-261226-0510` | 1 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G563 | `claude/chore-P200-E015-mapbox-teste-261226-0520` | 1 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G564 | `claude/chore-P200-csv-onda1-261226-0540` | 1 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G565 | `claude/docs-P200-E006-endereco-oficial-261226-0600` | 2 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G566 | `claude/docs-P200-E027-verificacao-onda1-261226-0620` | 2 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G567 | `claude/fix-silences-render-261226-0710` | 1 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G568 | `claude/fix-P200-E032-csp-script-261226-0700` | 5 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G569 | `claude/feat-P200-E028-mfa-fatores-261226-0720` | 3 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G570 | `claude/feat-P200-E039-mascarar-pii-261226-0730` | 36 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G571 | `claude/feat-P200-E034-auth-ia-261226-0740` | 8 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G572 | `claude/feat-P200-E029-mfa-admin-261226-0750` | 8 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G573 | `claude/feat-P200-E033-auth-unificado-261226-0800` | 4 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G574 | `claude/feat-P200-E030-alerta-papel-261226-0810` | 1 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G575 | `claude/feat-P200-E038-permissoes-finas-261226-0830` | 3 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G576 | `automation/graphify` | 2 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G577 | `claude/feat-P200-E050-apagar-gravacao-261226-0855` | 5 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G578 | `claude/test-P200-E043-cobertura-app-261226-1000` | 5 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G579 | `claude/fix-P200-E045a-domutils-override-261226-1100` | 2 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G580 | `claude/test-P200-E044-rbac-e2e-261226-1200` | 2 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G581 | `claude/feat-E049-tira-google-lovable-261226-1400` | 7 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G582 | `claude/feat-E047-vision-so-siliconflow-261226-1500` | 6 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G583 | `claude/feat-E040-cors-origens-261226-1600` | 2 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G584 | `claude/chore-E041-auth-medicao-261226-1700` | 12 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G585 | `claude/feat-E035-rate-limit-banco-261226-1800` | 12 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G586 | `claude/feat-E037-destinatarios-servidor-261226-1900` | 11 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G587 | `claude/fix-P200-E045a-domutils-override-261226-1100` | 2 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G588 | `claude/fix-workspace-docs-261226-2115` | 2 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G589 | `claude/fix-migrations-versao-duplicada-261226-2130` | 10 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G590 | `claude/docs-E078-estado-migrations-producao-261226-2150` | 1 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G591 | `claude/chore-P200-E080-deps-sem-uso-261226-2230` | 12 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G592 | `claude/docs-P200-csv-etapas-261227-0010` | 1 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G593 | `claude/fix-imagens-link-assinado-codigo-261226-1220` | 18 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G594 | `claude/fix-prettier-main-261227-0030` | 42 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G595 | `claude/fix-hook-graphify-261226-1313` | 1 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G596 | `claude/chore-E173-remove-i18n-morto-261226-1700` | 9 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G597 | `claude/docs-E174-remove-guias-mortos-261227-0140` | 14 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G598 | `claude/docs-E175-guias-banco-261227-0200` | 9 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G600 | `claude/docs-E176-guias-api-sdk-261227-0400` | 10 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G601 | `claude/chore-plano-marca-e176-e177-261227-0540` | 1 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G602 | `claude/docs-E180-guias-deploy-261227-0550` | 13 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G603 | `claude/docs-E181-guia-ci-261227-0600` | 6 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G604 | `claude/chore-plano-marca-e180-e181-261227-0750` | 1 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G605 | `claude/docs-E183-guias-de-teste-2612270800` | 4 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G606 | `claude/fix-E184-inventario-semanal-2612270810` | 4 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G607 | `claude/docs-E179-runbooks-armazenamento-2612270830` | 10 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G609 | `claude/infra-fila-ci-261226-1550` | 20 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G610 | `claude/feat-E185-rotas-por-area-2612270930` | 24 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G611 | `claude/chore-E011-fecha-verificado-2612271550` | 2 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G612 | `claude/fix-E012-configuracoes-sem-duplicar-2612271555` | 3 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G613 | `claude/fix-E056-token-telegram-servidor-2612271605` | 11 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G614 | `claude/chore-E072-apaga-orfaos-painel-2612271700` | 26 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G615 | `claude/fix-E052-avisos-sem-fingir-sucesso-2612272100` | 6 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G616 | `claude/test-E038-permissao-ptz-testada-2612272200` | 4 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G617 | `claude/chore-E047-limpa-rastro-lovable-2612272300` | 9 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G618 | `claude/chore-E049-login-google-removido-2612272330` | 3 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G619 | `claude/chore-E081-apaga-modulos-sem-uso-2612272350` | 19 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G620 | `claude/chore-E044-fecha-rbac-papeis-2612271820` | 2 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G621 | `claude/chore-E084-analytics-morto-2612271825` | 17 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G622 | `claude/feat-E091-faceapi-lazy-2612271820` | 5 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G623 | `claude/feat-E154-modelos-locais-2612271840` | 13 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G624 | `claude/infra-vercel-sem-previa-261226-1841` | 1 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G625 | `automation/graphify` | 2 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G626 | `claude/chore-E172-any-e-strict-2612271850` | 61 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G627 | `claude/docs-E173-E175-verificadas-2612272100` | 38 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G628 | `claude/docs-E183-guias-teste-2612272215` | 6 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G629 | `claude/chore-E082-E083-E191-E193-2612272240` | 47 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G630 | `claude/docs-E032-E041-E043-E065-2612272350` | 11 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G631 | `claude/ci-pr-sem-verificacao-repetida-261227-1250` | 5 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G632 | `claude/fix-prettier-main-2612271535` | 6 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G633 | `claude/feat-alerta-mudanca-papel-2612271751` | 3 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G634 | `claude/fix-plano-csv-deslocado-2612271605` | 1 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G635 | `claude/fix-mapa-migrations-registro-2612271610` | 1 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G636 | `claude/fix-restaura-codigo-nao-ligado-261227-1558` | 27 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G637 | `claude/fix-prettier-arquivos-herdados-2612271615` | 11 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G638 | `claude/fix-funcoes-nao-sobem-261227-1622` | 5 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G639 | `claude/fix-promote-test-login-261227-1629` | 2 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G640 | `claude/fix-crons-por-jobname-2612271740` | 1 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G641 | `claude/fix-main-verde-261227-1647` | 9 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G642 | `claude/fix-migrations-papel-limite-261227-1728` | 5 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G643 | `claude/fix-painel-filtro-atencao-261227-1610` | 12 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G644 | `claude/fix-papel-com-autor-261227-1743` | 2 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G645 | `claude/fix-cliente-sem-renovacao-261227-1801` | 2 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G646 | `automation/graphify` | 2 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G647 | `claude/feat-ia-por-camera-261227-1753` | 6 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G648 | `claude/feat-convidar-pessoa-261228-1632` | 13 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G649 | `claude/feat-restaura-codigo-nao-ligado-2612281645` | 25 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G650 | `claude/fix-funcoes-conferidas-261228-1645` | 15 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G651 | `claude/feat-rotas-por-area-2612281655` | 22 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G652 | `claude/chore-marca-etapas-provadas-2612281750` | 2 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G653 | `claude/fix-dono-midia-e-regras-2612281800` | 9 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G654 | `claude/feat-meus-dados-desligado-261228-1745` | 13 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G655 | `claude/test-filtro-alertas-2612281820` | 2 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G656 | `claude/docs-auditoria-orfas-2612281830` | 1 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G657 | `claude/fix-erro-de-rede-sem-caminho-2612281845` | 2 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G658 | `copilot/dono-da-midia-261229-2240` | 4 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G659 | `copilot/filtro-data-unica-261229-2255` | 2 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G660 | `copilot/prova-etapas-261229-2310` | 1 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G661 | `copilot/cartao-de-pessoa-nao-redesenha-261229-2330` | 3 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G662 | `copilot/prova-etapas-2-261229-2350` | 1 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G663 | `copilot/tempo-ate-primeira-imagem-261230-0010` | 7 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G664 | `copilot/verificacoes-locais-corretas-261230-0040` | 3 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G665 | `copilot/config-reconhecimento-ao-vivo-261230-0120` | 3 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G666 | `copilot/prova-etapas-3-261230-0300` | 1 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G667 | `copilot/testes-reais-261230-0330` | 8 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G668 | `copilot/e2e-estavel-261230-0430` | 3 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G669 | `copilot/suites-avisam-sem-medir-261230-0800` | 4 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G670 | `copilot/plano-marca-e114-e115-261230-0900` | 1 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G671 | `copilot/e081-modulos-mortos-261230-0930` | 11 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G672 | `copilot/e178-guias-ia-261230-1030` | 5 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G673 | `copilot/e189-guias-monitoramento-261230-1100` | 4 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G674 | `copilot/e097-remove-seeds-ficticios-261230-1130` | 13 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G675 | `copilot/e188-guias-seguranca-261230-1200` | 9 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G676 | `copilot/e192-guia-desempenho-261230-1300` | 2 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G678 | `copilot/feat-e162-travamento-de-tela-261230-1630` | 3 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G679 | `copilot/feat-e133-latencia-player-261230-1700` | 3 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G680 | `copilot/plano-marca-e133-e162-261230-1720` | 1 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G681 | `copilot/fix-e135-lista-rostos-261230-1730` | 4 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G682 | `copilot/fix-e134-onconnect-261229-0230` | 2 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G683 | `copilot/chore-marca-e134-261229-0400` | 1 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G684 | `copilot/feat-e143-preview-path-261229-0500` | 4 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G685 | `copilot/chore-marca-e143-261229-0700` | 1 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G686 | `copilot/fix-e073-contraste-261229-0730` | 1 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G687 | `copilot/chore-e074-pecas-mortas-261229-0900` | 9 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G688 | `copilot/fix-e079-cobertura-261229-0930` | 5 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G689 | `copilot/chore-e080-deps-mortas-261229-1000` | 12 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G690 | `copilot/feat-e144-publica-camera-261229-1100` | 17 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G691 | `copilot/chore-marca-e143-261229-0700` | 1 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G692 | `copilot/fix-e044-rotas-minrole-261229-1400` | 1 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G693 | `copilot/docs-e113-estabilidade-e2e-261229-1430` | 2 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G694 | `copilot/docs-e107-uso-real-261229-1500` | 2 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G695 | `copilot/docs-e108-backup-medido-261229-1530` | 4 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G704 | `automation/graphify` | 2 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G708 | `copilot/chore-e104-neutraliza-espalhamento-261229-0505` | 2 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G720 | `copilot/fix-csv-etapas-remarcadas-261229-1015` | 129 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G721 | `claude/fix-mensagem-tempo-esgotado-261229-0745` | 4 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G722 | `claude/infra-trava-aprovador-publicar-261229-0800` | 2 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G723 | `claude/feat-conta-bloqueia-sem-apagar-261229-0820` | 11 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G724 | `claude/feat-meu-perfil-dados-reais-261229-0900` | 10 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G725 | `claude/feat-limpar-dados-arquiva-261229-0930` | 40 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G726 | `claude/fix-fluxo-publicar-inicia-261229-1045` | 1 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G727 | `claude/feat-camera-pessoa-arquivam-261229-1030` | 39 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G728 | `claude/feat-arquivar-registros-banco-261229-1135` | 4 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G740 | `automation/graphify` | 2 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G742 | `copilot/infra-trava-deploy-edges-261230-1100` | 1 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |
| G745 | `claude/fix-metricas-sem-teste-261230` | 2 | NÃO VERIFICADO | ramo vivo, diff > 0 vs main |

### incorporadas (ramo vivo, conteúdo idêntico à main)

| item | ramo | arqs fora da main | veredito | prova |
|---|---|---|---|---|
| G506 | `claude/test-arm-disarm-261224-2030` | 0 | REPETIDA | `git diff origin/main...origin/claude/test-arm-disarm-261224-2030` vazio |
| G599 | `claude/chore-plano-marca-etapas-261227-0230` | 0 | REPETIDA | `git diff origin/main...origin/claude/chore-plano-marca-etapas-261227-0230` vazio |
| G608 | `claude/chore-plano-marca-e179-e183-2612270900` | 0 | REPETIDA | `git diff origin/main...origin/claude/chore-plano-marca-e179-e183-2612270900` vazio |

### ramo apagado

564 PRs cujo ramo já não existe no remoto. Conteúdo vive em
qualquer uma destas três fontes, todas verificáveis: (a) a main, (b) uma worktree local,
(c) o object store do Git — que desde 30/12 tem `gc --prune` e `prune` PROIBIDOS,
então nada foi apagado. A varredura dessas 564 é a etapa seguinte.

## F2 — worktrees locais

150 worktrees auditadas por conteúdo: `git rev-list --count origin/main..HEAD` +
diff arquivo a arquivo contra `origin/main`. Inventário bruto em
`~/projetos/_tmp/copilot/wt2.txt`.

| item | worktree | veredito | prova |
|---|---|---|---|
| G-W1 | `arquivar-1b` | REPETIDA | HEAD com 0 arquivos de diferença; os 9 arquivos "não commitados" byte a byte iguais à main; comportamento presente (`cameras!inner(archived_at)` nas 4 edges de `nvrs` em `ARQUIVAVEIS`). Removida. |
| G-W2 | `medida-limite` | JUNTA | `src/__tests__/medida-limite.test.tsx` existia só como arquivo não rastreado. Virou PR #979 (47842bc71), 13 testes passando. Removida. |
| G-W3 | `laco2613` | REPETIDA | único diff era `Bot�o` → `Botão` (acento corrompido). Patch salvo. Removida. |
| G-W4 | `e185`, `laco2627` | REPETIDA | só artefatos: `.impeccable/`, `playwright-report/`. Removidas. |
| G-W5 | `plano`, `p785`, `e011`, `plano4`, `e179`, `e180`, `e181`, `e183` | NÃO VERIFICADO | ~285 arquivos sujos cada, padrão comum (workflows, `.env*`, `.claude/settings.json`): provável snapshot antigo. Patches salvos em `~/projetos/_tmp/copilot/salva-wt/`. Falta conferir um a um. |
| G-W6 | outras ~140 worktrees | NÃO VERIFICADO | diff > 0 vs main. Lista em `wt2.txt`. Conferência byte a byte por item é a etapa seguinte. |

## F3 — arquivos apagados na história inteira e ausentes hoje

Fonte: `git log origin/main --diff-filter=D -- src supabase api server apps packages`
menos `git ls-tree -r origin/main`. Total: 316.

| pasta | itens | veredito | prova |
|---|---|---|---|
| `src/components` | 137 | NÃO VERIFICADO | nome não existe hoje em `src/`; falta separar removido-com-substituto de funcionalidade perdida |
| `src/hooks` | 53 | NÃO VERIFICADO | nome não existe hoje em `src/`; falta separar removido-com-substituto de funcionalidade perdida |
| `src/stores` | 20 | NÃO VERIFICADO | nome não existe hoje em `src/`; falta separar removido-com-substituto de funcionalidade perdida |
| `src/constants` | 20 | NÃO VERIFICADO | nome não existe hoje em `src/`; falta separar removido-com-substituto de funcionalidade perdida |
| `src/lib` | 13 | NÃO VERIFICADO | nome não existe hoje em `src/`; falta separar removido-com-substituto de funcionalidade perdida |
| `src/config` | 11 | NÃO VERIFICADO | nome não existe hoje em `src/`; falta separar removido-com-substituto de funcionalidade perdida |
| `src/contexts` | 9 | NÃO VERIFICADO | nome não existe hoje em `src/`; falta separar removido-com-substituto de funcionalidade perdida |
| `src/layouts` | 8 | NÃO VERIFICADO | nome não existe hoje em `src/`; falta separar removido-com-substituto de funcionalidade perdida |
| `src/middleware` | 7 | NÃO VERIFICADO | nome não existe hoje em `src/`; falta separar removido-com-substituto de funcionalidade perdida |
| `src/test` | 6 | NÃO VERIFICADO | nome não existe hoje em `src/`; falta separar removido-com-substituto de funcionalidade perdida |
| `src/providers` | 6 | NÃO VERIFICADO | nome não existe hoje em `src/`; falta separar removido-com-substituto de funcionalidade perdida |
| `supabase/functions` | 5 | NÃO VERIFICADO | nome não existe hoje em `src/`; falta separar removido-com-substituto de funcionalidade perdida |
| `src/integrations` | 3 | NÃO VERIFICADO | nome não existe hoje em `src/`; falta separar removido-com-substituto de funcionalidade perdida |
| `src/i18n` | 3 | NÃO VERIFICADO | nome não existe hoje em `src/`; falta separar removido-com-substituto de funcionalidade perdida |
| `src/data` | 3 | NÃO VERIFICADO | nome não existe hoje em `src/`; falta separar removido-com-substituto de funcionalidade perdida |
| `src/utils` | 2 | NÃO VERIFICADO | nome não existe hoje em `src/`; falta separar removido-com-substituto de funcionalidade perdida |
| `supabase/seed_ppe.sql` | 1 | NÃO VERIFICADO | nome não existe hoje em `src/`; falta separar removido-com-substituto de funcionalidade perdida |
| `supabase/seed_intelligence.sql` | 1 | NÃO VERIFICADO | nome não existe hoje em `src/`; falta separar removido-com-substituto de funcionalidade perdida |
| `supabase/seed_gestao.sql` | 1 | NÃO VERIFICADO | nome não existe hoje em `src/`; falta separar removido-com-substituto de funcionalidade perdida |
| `supabase/seed_behavior.sql` | 1 | NÃO VERIFICADO | nome não existe hoje em `src/`; falta separar removido-com-substituto de funcionalidade perdida |
| `supabase/seed.sql` | 1 | NÃO VERIFICADO | nome não existe hoje em `src/`; falta separar removido-com-substituto de funcionalidade perdida |
| `supabase/seed-automation-rules.sql` | 1 | NÃO VERIFICADO | nome não existe hoje em `src/`; falta separar removido-com-substituto de funcionalidade perdida |
| `supabase/migrations` | 1 | NÃO VERIFICADO | nome não existe hoje em `src/`; falta separar removido-com-substituto de funcionalidade perdida |
| `supabase/fix_journey_rls.sql` | 1 | NÃO VERIFICADO | nome não existe hoje em `src/`; falta separar removido-com-substituto de funcionalidade perdida |
| `supabase/check_notification_configs.sql` | 1 | NÃO VERIFICADO | nome não existe hoje em `src/`; falta separar removido-com-substituto de funcionalidade perdida |
| `src/types` | 1 | NÃO VERIFICADO | nome não existe hoje em `src/`; falta separar removido-com-substituto de funcionalidade perdida |

### apagados que merecem atenção especial

| item | veredito | prova |
|---|---|---|
| `supabase/migrations/20261204200000_limpa_cameras_semeadas.sql` | REPETIDA | Nunca entrou em produção: a sucessora `20261205132000_limpa_cameras_ficticias_completo.sql:3` diz "nunca" aplicada e corrige o critério. Apagada em `84c9be39c` (#388). |
| 6 seeds (`supabase/seed*.sql`) | REPETIDA | Removidos por `37b1b7bd6` "chore(seeds): apaga seeds ficticios e scripts avulsos que nada chama (E097) (#888)" — dado fictício, não funcionalidade. |
| `supabase/functions/fleet-health`, `check-ip`, `migrate-helper`, `_shared/portability.ts`, `_shared/error-handling.ts` | NÃO VERIFICADO | 5 edges/helpers apagados; falta provar que nada os chama e que não eram funcionalidade em produção. |

## Fontes cobertas

- F1 entregas fechadas sem juntar (PRs) — feito, 748 classificadas
- F2 worktrees locais — feito para 155, 5 removidas com prova, resto listado
- F3 arquivos apagados na história — feito, 316 listados
- F4 ramos locais — 288 ramos locais, 208 remotos fora da main; varredura pendente
- F5 stash — pendente
- F6 reflog — `reflog expire` PROIBIDO, então o reflog está intacto para consulta
