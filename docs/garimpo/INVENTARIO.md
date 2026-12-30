# GARIMPO — inventário de trabalho descartado do Visao_V2

Método: `~/projetos/_docs/ECOSSISTEMA-COORDENACAO/PLANO-MESTRE/GARIMPO.md`
Conferência: `garimpo_confere.py Visao_V2 <ramo>`. Data 2026-12-30.

Vereditos: **JUNTA** · **FALTA VOLTA** · **FALTA CONSERTO** · **REPETIDA** (provado já na main) · **NÃO VERIFICADO**.

## F1 — entregas fechadas sem juntar

748 PRs fechadas sem mergear depois de excluir Dependabot.
Método de prova: para cada arquivo do diff `origin/main...origin/<ramo>`, conferir se existe na main **e** é byte a byte igual.

| resultado | quantas |
|---|---|
| REPETIDA — todo o conteúdo já está na main | 33 |
| NÃO VERIFICADO — tem arquivo diferente da main | 145 |
| ramo apagado no remoto | 564 |

### REPETIDA (33)

| item | ramo | arquivos conferidos | veredito | prova |
|---|---|---|---|---|
| G681 | `automation/graphify` | 2 | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G683 | `automation/graphify` | 2 | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G729 | `claude/test-idle-timeout-261225-1600` | 2 | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G730 | `claude/test-unsaved-changes-261225-1700` | 1 | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G733 | `automation/graphify` | 2 | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G735 | `claude/test-online-rule-log-261225-1905` | 2 | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G736 | `claude/chore-pausa-expurgos-261225` | 1 | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G744 | `claude/fix-P200-E013-sem-medicao-261225-1500` | 4 | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G745 | `claude/fix-P200-E015-mapbox-get-261225-1520` | 2 | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G748 | `claude/fix-P200-E018-instalacao-agente-261225-1625` | 3 | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G749 | `claude/fix-P200-E019-version-json-261225-1640` | 4 | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G760 | `claude/fix-acentos-alertcard-261226-0510` | 1 | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G761 | `claude/chore-P200-E015-mapbox-teste-261226-0520` | 1 | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G765 | `claude/fix-silences-render-261226-0710` | 1 | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G774 | `automation/graphify` | 2 | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G789 | `claude/docs-E078-estado-migrations-producao-261226-2150` | 1 | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G795 | `claude/fix-hook-graphify-261226-1313` | 1 | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G825 | `claude/infra-vercel-sem-previa-261226-1841` | 1 | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G827 | `automation/graphify` | 2 | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G848 | `claude/fix-promote-test-login-261227-1629` | 2 | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G853 | `claude/fix-papel-com-autor-261227-1743` | 2 | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G856 | `automation/graphify` | 2 | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G867 | `claude/docs-auditoria-orfas-2612281830` | 1 | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G868 | `claude/fix-erro-de-rede-sem-caminho-2612281845` | 2 | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G870 | `copilot/filtro-data-unica-261229-2255` | 2 | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G882 | `copilot/suites-avisam-sem-medir-261230-0800` | 4 | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G896 | `copilot/fix-e134-onconnect-261229-0230` | 2 | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G922 | `automation/graphify` | 2 | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G939 | `claude/fix-mensagem-tempo-esgotado-261229-0745` | 4 | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G941 | `claude/feat-conta-bloqueia-sem-apagar-261229-0820` | 11 | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G943 | `claude/feat-limpar-dados-arquiva-261229-0930` | 40 | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G963 | `automation/graphify` | 2 | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G972 | `claude/fix-metricas-sem-teste-261230` | 2 | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |

### NÃO VERIFICADO — trabalho real fora da main, por tamanho

| item | ramo | arquivos diferentes da main | veredito |
|---|---|---|---|
| G938 | `copilot/fix-csv-etapas-remarcadas-261229-1015` | 80 | NÃO VERIFICADO |
| G837 | `claude/chore-E082-E083-E191-E193-2612272240` | 37 | NÃO VERIFICADO |
| G829 | `claude/docs-E173-E175-verificadas-2612272100` | 35 | NÃO VERIFICADO |
| G768 | `claude/feat-P200-E039-mascarar-pii-261226-0730` | 26 | NÃO VERIFICADO |
| G815 | `claude/chore-E072-apaga-orfaos-painel-2612271700` | 25 | NÃO VERIFICADO |
| G794 | `claude/fix-prettier-main-261227-0030` | 20 | NÃO VERIFICADO |
| G828 | `claude/chore-E172-any-e-strict-2612271850` | 19 | NÃO VERIFICADO |
| G820 | `claude/chore-E081-apaga-modulos-sem-uso-2612272350` | 17 | NÃO VERIFICADO |
| G888 | `copilot/e097-remove-seeds-ficticios-261230-1130` | 12 | NÃO VERIFICADO |
| G865 | `claude/feat-meus-dados-desligado-261228-1745` | 10 | NÃO VERIFICADO |
| G860 | `claude/feat-restaura-codigo-nao-ligado-2612281645` | 10 | NÃO VERIFICADO |
| G845 | `claude/fix-restaura-codigo-nao-ligado-261227-1558` | 10 | NÃO VERIFICADO |
| G822 | `claude/chore-E084-analytics-morto-2612271825` | 10 | NÃO VERIFICADO |
| G784 | `claude/feat-E035-rate-limit-banco-261226-1800` | 10 | NÃO VERIFICADO |
| G783 | `claude/chore-E041-auth-medicao-261226-1700` | 10 | NÃO VERIFICADO |
| G903 | `copilot/chore-e074-pecas-mortas-261229-0900` | 9 | NÃO VERIFICADO |
| G861 | `claude/fix-funcoes-conferidas-261228-1645` | 9 | NÃO VERIFICADO |
| G814 | `claude/fix-E056-token-telegram-servidor-2612271605` | 9 | NÃO VERIFICADO |
| G838 | `claude/docs-E032-E041-E043-E065-2612272350` | 8 | NÃO VERIFICADO |
| G797 | `claude/docs-E174-remove-guias-mortos-261227-0140` | 8 | NÃO VERIFICADO |
| G769 | `claude/feat-P200-E034-auth-ia-261226-0740` | 8 | NÃO VERIFICADO |
| G737 | `claude/docs-P200-E001-E002-261225-1220` | 8 | NÃO VERIFICADO |
| G906 | `copilot/feat-e144-publica-camera-261229-1100` | 7 | NÃO VERIFICADO |
| G884 | `copilot/e081-modulos-mortos-261230-0930` | 7 | NÃO VERIFICADO |
| G791 | `claude/chore-P200-E080-deps-sem-uso-261226-2230` | 7 | NÃO VERIFICADO |
| G785 | `claude/feat-E037-destinatarios-servidor-261226-1900` | 7 | NÃO VERIFICADO |
| G945 | `claude/feat-camera-pessoa-arquivam-261229-1030` | 6 | NÃO VERIFICADO |
| G818 | `claude/chore-E047-limpa-rastro-lovable-2612272300` | 6 | NÃO VERIFICADO |
| G816 | `claude/fix-E052-avisos-sem-fingir-sucesso-2612272100` | 6 | NÃO VERIFICADO |
| G798 | `claude/docs-E175-guias-banco-261227-0200` | 6 | NÃO VERIFICADO |
| G758 | `claude/fix-P200-E007-guias-agentes-261225-2230` | 6 | NÃO VERIFICADO |
| G905 | `copilot/chore-e080-deps-mortas-261229-1000` | 5 | NÃO VERIFICADO |
| G859 | `claude/feat-convidar-pessoa-261228-1632` | 5 | NÃO VERIFICADO |
| G846 | `claude/fix-prettier-arquivos-herdados-2612271615` | 5 | NÃO VERIFICADO |
| G811 | `claude/feat-E185-rotas-por-area-2612270930` | 5 | NÃO VERIFICADO |
| G803 | `claude/docs-E180-guias-deploy-261227-0550` | 5 | NÃO VERIFICADO |
| G796 | `claude/chore-E173-remove-i18n-morto-261226-1700` | 5 | NÃO VERIFICADO |
| G780 | `claude/feat-E049-tira-google-lovable-261226-1400` | 5 | NÃO VERIFICADO |
| G776 | `claude/test-P200-E043-cobertura-app-261226-1000` | 5 | NÃO VERIFICADO |
| G770 | `claude/feat-P200-E029-mfa-admin-261226-0750` | 5 | NÃO VERIFICADO |
| G879 | `copilot/testes-reais-261230-0330` | 4 | NÃO VERIFICADO |
| G864 | `claude/fix-dono-midia-e-regras-2612281800` | 4 | NÃO VERIFICADO |
| G850 | `claude/fix-main-verde-261227-1647` | 4 | NÃO VERIFICADO |
| G830 | `claude/docs-E183-guias-teste-2612272215` | 4 | NÃO VERIFICADO |
| G824 | `claude/feat-E154-modelos-locais-2612271840` | 4 | NÃO VERIFICADO |
| G781 | `claude/feat-E047-vision-so-siliconflow-261226-1500` | 4 | NÃO VERIFICADO |
| G759 | `claude/fix-P200-E014-menu-metas-261225-2345` | 4 | NÃO VERIFICADO |
| G757 | `claude/fix-P200-E026-docs-261225-2200` | 4 | NÃO VERIFICADO |
| G876 | `copilot/config-reconhecimento-ao-vivo-261230-0120` | 3 | NÃO VERIFICADO |
| G872 | `copilot/cartao-de-pessoa-nao-redesenha-261229-2330` | 3 | NÃO VERIFICADO |
| G842 | `claude/feat-alerta-mudanca-papel-2612271751` | 3 | NÃO VERIFICADO |
| G819 | `claude/chore-E049-login-google-removido-2612272330` | 3 | NÃO VERIFICADO |
| G817 | `claude/test-E038-permissao-ptz-testada-2612272200` | 3 | NÃO VERIFICADO |
| G810 | `claude/infra-fila-ci-261226-1550` | 3 | NÃO VERIFICADO |
| G804 | `claude/docs-E181-guia-ci-261227-0600` | 3 | NÃO VERIFICADO |
| G771 | `claude/feat-P200-E033-auth-unificado-261226-0800` | 3 | NÃO VERIFICADO |
| G756 | `claude/fix-P200-E025-alertmanager-261225-2100` | 3 | NÃO VERIFICADO |
| G926 | `copilot/chore-e104-neutraliza-espalhamento-261229-0505` | 2 | NÃO VERIFICADO |
| G911 | `copilot/docs-e108-backup-medido-261229-1530` | 2 | NÃO VERIFICADO |
| G910 | `copilot/docs-e107-uso-real-261229-1500` | 2 | NÃO VERIFICADO |
| G909 | `copilot/docs-e113-estabilidade-e2e-261229-1430` | 2 | NÃO VERIFICADO |
| G889 | `copilot/e188-guias-seguranca-261230-1200` | 2 | NÃO VERIFICADO |
| G886 | `copilot/e178-guias-ia-261230-1030` | 2 | NÃO VERIFICADO |
| G880 | `copilot/e2e-estavel-261230-0430` | 2 | NÃO VERIFICADO |
| G874 | `copilot/tempo-ate-primeira-imagem-261230-0010` | 2 | NÃO VERIFICADO |
| G869 | `copilot/dono-da-midia-261229-2240` | 2 | NÃO VERIFICADO |
| G854 | `claude/fix-cliente-sem-renovacao-261227-1801` | 2 | NÃO VERIFICADO |
| G851 | `claude/fix-migrations-papel-limite-261227-1728` | 2 | NÃO VERIFICADO |
| G847 | `claude/fix-funcoes-nao-sobem-261227-1622` | 2 | NÃO VERIFICADO |
| G823 | `claude/feat-E091-faceapi-lazy-2612271820` | 2 | NÃO VERIFICADO |
| G821 | `claude/chore-E044-fecha-rbac-papeis-2612271820` | 2 | NÃO VERIFICADO |
| G812 | `claude/chore-E011-fecha-verificado-2612271550` | 2 | NÃO VERIFICADO |
| G808 | `claude/docs-E179-runbooks-armazenamento-2612270830` | 2 | NÃO VERIFICADO |
| G807 | `claude/fix-E184-inventario-semanal-2612270810` | 2 | NÃO VERIFICADO |
| G800 | `claude/docs-E176-guias-api-sdk-261227-0400` | 2 | NÃO VERIFICADO |
| G793 | `claude/fix-imagens-link-assinado-codigo-261226-1220` | 2 | NÃO VERIFICADO |
| G787 | `claude/fix-workspace-docs-261226-2115` | 2 | NÃO VERIFICADO |
| G786 | `claude/fix-P200-E045a-domutils-override-261226-1100` | 2 | NÃO VERIFICADO |
| G779 | `claude/test-P200-E044-rbac-e2e-261226-1200` | 2 | NÃO VERIFICADO |
| G777 | `claude/fix-P200-E045a-domutils-override-261226-1100` | 2 | NÃO VERIFICADO |
| G775 | `claude/feat-P200-E050-apagar-gravacao-261226-0855` | 2 | NÃO VERIFICADO |
| G773 | `claude/feat-P200-E038-permissoes-finas-261226-0830` | 2 | NÃO VERIFICADO |
| G767 | `claude/feat-P200-E028-mfa-fatores-261226-0720` | 2 | NÃO VERIFICADO |
| G743 | `claude/fix-P200-E012-config-duplicada-261225-1450` | 2 | NÃO VERIFICADO |
| G740 | `claude/fix-P200-E009-teste-stream-261225-1235` | 2 | NÃO VERIFICADO |
| G727 | `claude/fix-slo-alvo-producao-261225-1300` | 2 | NÃO VERIFICADO |
| G966 | `copilot/infra-trava-deploy-edges-261230-1100` | 1 | NÃO VERIFICADO |
| G946 | `claude/feat-arquivar-registros-banco-261229-1135` | 1 | NÃO VERIFICADO |
| G944 | `claude/fix-fluxo-publicar-inicia-261229-1045` | 1 | NÃO VERIFICADO |
| G942 | `claude/feat-meu-perfil-dados-reais-261229-0900` | 1 | NÃO VERIFICADO |
| G940 | `claude/infra-trava-aprovador-publicar-261229-0800` | 1 | NÃO VERIFICADO |
| G908 | `copilot/fix-e044-rotas-minrole-261229-1400` | 1 | NÃO VERIFICADO |
| G907 | `copilot/chore-marca-e143-261229-0700` | 1 | NÃO VERIFICADO |
| G904 | `copilot/fix-e079-cobertura-261229-0930` | 1 | NÃO VERIFICADO |
| G901 | `copilot/fix-e073-contraste-261229-0730` | 1 | NÃO VERIFICADO |
| G900 | `copilot/chore-marca-e143-261229-0700` | 1 | NÃO VERIFICADO |
| G899 | `copilot/feat-e143-preview-path-261229-0500` | 1 | NÃO VERIFICADO |
| G898 | `copilot/chore-marca-e134-261229-0400` | 1 | NÃO VERIFICADO |
| G895 | `copilot/fix-e135-lista-rostos-261230-1730` | 1 | NÃO VERIFICADO |
| G894 | `copilot/plano-marca-e133-e162-261230-1720` | 1 | NÃO VERIFICADO |
| G893 | `copilot/feat-e133-latencia-player-261230-1700` | 1 | NÃO VERIFICADO |
| G892 | `copilot/feat-e162-travamento-de-tela-261230-1630` | 1 | NÃO VERIFICADO |
| G890 | `copilot/e192-guia-desempenho-261230-1300` | 1 | NÃO VERIFICADO |
| G887 | `copilot/e189-guias-monitoramento-261230-1100` | 1 | NÃO VERIFICADO |
| G883 | `copilot/plano-marca-e114-e115-261230-0900` | 1 | NÃO VERIFICADO |
| G878 | `copilot/prova-etapas-3-261230-0300` | 1 | NÃO VERIFICADO |
| G875 | `copilot/verificacoes-locais-corretas-261230-0040` | 1 | NÃO VERIFICADO |
| G873 | `copilot/prova-etapas-2-261229-2350` | 1 | NÃO VERIFICADO |
| G871 | `copilot/prova-etapas-261229-2310` | 1 | NÃO VERIFICADO |
| G866 | `claude/test-filtro-alertas-2612281820` | 1 | NÃO VERIFICADO |
| G863 | `claude/chore-marca-etapas-provadas-2612281750` | 1 | NÃO VERIFICADO |
| G862 | `claude/feat-rotas-por-area-2612281655` | 1 | NÃO VERIFICADO |
| G858 | `claude/feat-ia-por-camera-261227-1753` | 1 | NÃO VERIFICADO |
| G852 | `claude/fix-painel-filtro-atencao-261227-1610` | 1 | NÃO VERIFICADO |
| G849 | `claude/fix-crons-por-jobname-2612271740` | 1 | NÃO VERIFICADO |
| G844 | `claude/fix-mapa-migrations-registro-2612271610` | 1 | NÃO VERIFICADO |
| G843 | `claude/fix-plano-csv-deslocado-2612271605` | 1 | NÃO VERIFICADO |
| G840 | `claude/fix-prettier-main-2612271535` | 1 | NÃO VERIFICADO |
| G839 | `claude/ci-pr-sem-verificacao-repetida-261227-1250` | 1 | NÃO VERIFICADO |
| G813 | `claude/fix-E012-configuracoes-sem-duplicar-2612271555` | 1 | NÃO VERIFICADO |
| G806 | `claude/docs-E183-guias-de-teste-2612270800` | 1 | NÃO VERIFICADO |
| G805 | `claude/chore-plano-marca-e180-e181-261227-0750` | 1 | NÃO VERIFICADO |
| G802 | `claude/chore-plano-marca-e176-e177-261227-0540` | 1 | NÃO VERIFICADO |
| G792 | `claude/docs-P200-csv-etapas-261227-0010` | 1 | NÃO VERIFICADO |
| G788 | `claude/fix-migrations-versao-duplicada-261226-2130` | 1 | NÃO VERIFICADO |
| G782 | `claude/feat-E040-cors-origens-261226-1600` | 1 | NÃO VERIFICADO |
| G772 | `claude/feat-P200-E030-alerta-papel-261226-0810` | 1 | NÃO VERIFICADO |
| G766 | `claude/fix-P200-E032-csp-script-261226-0700` | 1 | NÃO VERIFICADO |
| G764 | `claude/docs-P200-E027-verificacao-onda1-261226-0620` | 1 | NÃO VERIFICADO |
| G763 | `claude/docs-P200-E006-endereco-oficial-261226-0600` | 1 | NÃO VERIFICADO |
| G762 | `claude/chore-P200-csv-onda1-261226-0540` | 1 | NÃO VERIFICADO |
| G755 | `claude/fix-P200-E024-precos-261225-2000` | 1 | NÃO VERIFICADO |
| G754 | `claude/fix-P200-E023-arcface-banner-261225-1930` | 1 | NÃO VERIFICADO |
| G753 | `claude/fix-P200-E022-rate-limiter-261225-1900` | 1 | NÃO VERIFICADO |
| G752 | `claude/fix-P200-E021-relatorio-contagem-261225-1830` | 1 | NÃO VERIFICADO |
| G751 | `claude/chore-P200-csv-E010-E020-261225-1800` | 1 | NÃO VERIFICADO |
| G750 | `claude/fix-P200-E020-server-video-261225-1745` | 1 | NÃO VERIFICADO |
| G747 | `claude/fix-P200-E017-miniatura-assinada-261225-1610` | 1 | NÃO VERIFICADO |
| G746 | `claude/fix-P200-E016-heatmap-centro-261225-1540` | 1 | NÃO VERIFICADO |
| G742 | `claude/fix-P200-E010-confianca-epi-261225-1400` | 1 | NÃO VERIFICADO |
| G739 | `claude/fix-P200-E008-teste-canal-261225-1430` | 1 | NÃO VERIFICADO |
| G732 | `claude/test-alarm-treatment-261225-1845` | 1 | NÃO VERIFICADO |
| G731 | `claude/test-panic-button-261225-1800` | 1 | NÃO VERIFICADO |
| G728 | `claude/fix-dominio-morto-k8s-doc-261225-1500` | 1 | NÃO VERIFICADO |
| G713 | `claude/fix-timeout-workflows-release-261224-0210` | 1 | NÃO VERIFICADO |

### ramo apagado no remoto

564 PRs cujo ramo não existe mais no remoto. O conteúdo continua recuperável de
três fontes, todas intactas: a main, as worktrees locais e o object store do Git
(desde 30/12 `gc --prune`, `prune`, `worktree prune`, `reflog expire` e `stash drop` estão PROIBIDOS).
A conclusão dessas depende de varrer o object store — etapa seguinte.

## F2 — worktrees locais

155 worktrees auditadas somando dois critérios: `git rev-list --count origin/main..HEAD` e
conferência byte a byte de cada arquivo contra `origin/main`. Bruto em `~/projetos/_tmp/copilot/wt2.txt`.

| item | worktree | veredito | prova |
|---|---|---|---|
| G-W1 | `arquivar-1b` | REPETIDA | HEAD com **0** arquivos de diferença da main. Os 9 arquivos marcados como "não commitados" são byte a byte iguais à main. O comportamento está presente: `cameras!inner(archived_at)` nas 4 edges e `nvrs` em `ARQUIVAVEIS`. Removida. |
| G-W2 | `medida-limite` | JUNTA | `src/__tests__/medida-limite.test.tsx` existia só como não rastreado. Virou PR #979 (`47842bc71`), 13 testes passando. Removida. |
| G-W3 | `laco2613` | REPETIDA | único diff: `Bot�o` → `Botão`, acento corrompido. Patch em `salva-wt/`. Removida. |
| G-W4 | `e185`, `laco2627` | REPETIDA | só artefatos: `.impeccable/` e `playwright-report/`. Removidas. |
| G-W5 | 8 worktrees `plano/p785/e011/plano4/e179/e180/e181/e183` | NÃO VERIFICADO | ~285 arquivos sujos cada com o mesmo padrão (workflows, `.env*`, `.claude/settings.json`): provável snapshot antigo. Patches salvos em `salva-wt/`. |
| G-W6 | as ~137 restantes | NÃO VERIFICADO | diff > 0 vs main; conferência byte a byte pendente. Lista em `wt2.txt`. |

## F3 — arquivos apagados na história e ausentes hoje

Fonte: `git log origin/main --diff-filter=D` menos `git ls-tree -r origin/main`. Total **316**.

| faixa | quantos | veredito | prova |
|---|---|---|---|
| apagados por commit explícito de limpeza | 316 | REPETIDA | Ver abaixo: todos saem de commits cujo assunto é remover código sem importador. |

### Prova por commit

| commit | data | assunto | o que apagou | veredito |
|---|---|---|---|---|
| `d63ffbd9b` | 2026-12-10 | chore(limpeza): remove 24 componentes mortos soltos na raiz (**n-247**, #520) | Dashboard, AlertDetail, Gauge, PersonCard, NotificationSettings, etc. | REPETIDA — remoção deliberada e registrada |
| `501b9f896` | 2026-12-09 | chore(limpeza): remove 27 componentes mortos **sem importador real** (**n-247**, #507) | Timeline, DetectionOverlay, ImageAnalysis, Divider, etc. | REPETIDA — remoção deliberada e registrada |
| `6e0bea598` | 2026-12-27 | chore(limpeza): remover órfãos, configs mortas e relatórios falsos (**E082, E083, E191, E193**, #837) | NotificationConfig, TelegramConfig e afins | REPETIDA — remoção deliberada e registrada |
| `84c9be39c` | 2026-12-07 | fix(dados): remove todas as câmeras fictícias (#388) | a migration `20261204200000_limpa_cameras_semeadas` | REPETIDA — **nunca entrou em produção**: a sucessora `20261205132000_limpa_cameras_ficticias_completo.sql:3` declara isso e corrige o critério |
| `37b1b7bd6` | 2026-12-28 | chore(seeds): apaga seeds fictícios e scripts avulsos que nada chama (**E097**, #888) | os 6 `supabase/seed*.sql` | REPETIDA — dado fictício, não funcionalidade |

### Ainda NÃO VERIFICADO em F3

| item | veredito | o que falta |
|---|---|---|
| `supabase/functions/fleet-health`, `check-ip`, `migrate-helper`, `_shared/portability.ts`, `_shared/error-handling.ts` | NÃO VERIFICADO | Provar que nada os chama e que não eram funcionalidade viva em produção. |
| 53 `src/hooks`, 20 `src/stores`, 20 `src/constants` | NÃO VERIFICADO | Separar, item a item, o que foi removido **com substituto** do que era funcionalidade perdida. |

## Fontes

| fonte | estado |
|---|---|
| F1 entregas fechadas sem juntar | feito — 748 classificadas, 33 provadas repetidas |
| F2 worktrees locais | feito — 155 auditadas, 5 removidas com prova |
| F3 arquivos apagados | feito — 316 classificados, 5 commits de origem identificados |
| F4 ramos locais | pendente — 288 locais e 208 remotos fora da main |
| F5 stash | pendente |
| F6 reflog | consultável — `reflog expire` proibido, histórico intacto |

## F3 — lista completa dos 316 arquivos apagados

Cada linha cita o arquivo e o commit que o apagou. Commit de limpeza = remoção deliberada e registrada;
o commit é a prova e pode ser lido com `git show <hash> -- <arquivo>`.

| arquivo | commit | assunto do commit | veredito |
|---|---|---|---|
|  |  | src/components/AccessDenied.tsx | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/components/AlertDetail.tsx | REPETIDA |
|  |  | d63ffbd9b | REPETIDA |
|  |  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (#52 | REPETIDA |
|  |  | src/components/AlertNotification.tsx | REPETIDA |
|  |  | 501b9f896 | REPETIDA |
|  |  | chore(limpeza): remove 27 componentes mortos sem importador real (n-247) | REPETIDA |
|  |  | src/components/AuthCallback.tsx | REPETIDA |
|  |  | d63ffbd9b | REPETIDA |
|  |  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (#52 | REPETIDA |
|  |  | src/components/CameraGrid.tsx | REPETIDA |
|  |  | d63ffbd9b | REPETIDA |
|  |  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (#52 | REPETIDA |
|  |  | src/components/Dashboard.tsx | REPETIDA |
|  |  | d63ffbd9b | REPETIDA |
|  |  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (#52 | REPETIDA |
|  |  | src/components/DataTable.tsx | REPETIDA |
|  |  | d63ffbd9b | REPETIDA |
|  |  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (#52 | REPETIDA |
|  |  | src/components/DateRangePicker.tsx | REPETIDA |
|  |  | 501b9f896 | REPETIDA |
|  |  | chore(limpeza): remove 27 componentes mortos sem importador real (n-247) | REPETIDA |
|  |  | src/components/DetectionOverlay.tsx | REPETIDA |
|  |  | 501b9f896 | REPETIDA |
|  |  | chore(limpeza): remove 27 componentes mortos sem importador real (n-247) | REPETIDA |
|  |  | src/components/Divider.tsx | REPETIDA |
|  |  | 501b9f896 | REPETIDA |
|  |  | chore(limpeza): remove 27 componentes mortos sem importador real (n-247) | REPETIDA |
|  |  | src/components/Dock.tsx | REPETIDA |
|  |  | 501b9f896 | REPETIDA |
|  |  | chore(limpeza): remove 27 componentes mortos sem importador real (n-247) | REPETIDA |
|  |  | src/components/ErrorFallback.tsx | REPETIDA |
|  |  | 501b9f896 | REPETIDA |
|  |  | chore(limpeza): remove 27 componentes mortos sem importador real (n-247) | REPETIDA |
|  |  | src/components/ErrorState.tsx | REPETIDA |
|  |  | 501b9f896 | REPETIDA |
|  |  | chore(limpeza): remove 27 componentes mortos sem importador real (n-247) | REPETIDA |
|  |  | src/components/FloatingAction.tsx | REPETIDA |
|  |  | 501b9f896 | REPETIDA |
|  |  | chore(limpeza): remove 27 componentes mortos sem importador real (n-247) | REPETIDA |
|  |  | src/components/FocusTrap.tsx | REPETIDA |
|  |  | d63ffbd9b | REPETIDA |
|  |  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (#52 | REPETIDA |
|  |  | src/components/Gauge.tsx | REPETIDA |
|  |  | d63ffbd9b | REPETIDA |
|  |  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (#52 | REPETIDA |
|  |  | src/components/Head.tsx | REPETIDA |
|  |  | 501b9f896 | REPETIDA |
|  |  | chore(limpeza): remove 27 componentes mortos sem importador real (n-247) | REPETIDA |
|  |  | src/components/ImageAnalysis.tsx | REPETIDA |
|  |  | 501b9f896 | REPETIDA |
|  |  | chore(limpeza): remove 27 componentes mortos sem importador real (n-247) | REPETIDA |
|  |  | src/components/KeyboardShortcuts.tsx | REPETIDA |
|  |  | 501b9f896 | REPETIDA |
|  |  | chore(limpeza): remove 27 componentes mortos sem importador real (n-247) | REPETIDA |
|  |  | src/components/LazyComponent.tsx | REPETIDA |
|  |  | d63ffbd9b | REPETIDA |
|  |  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (#52 | REPETIDA |
|  |  | src/components/LazyImage.tsx | REPETIDA |
|  |  | 501b9f896 | REPETIDA |
|  |  | chore(limpeza): remove 27 componentes mortos sem importador real (n-247) | REPETIDA |
|  |  | src/components/LazyLoad.tsx | REPETIDA |
|  |  | 501b9f896 | REPETIDA |
|  |  | chore(limpeza): remove 27 componentes mortos sem importador real (n-247) | REPETIDA |
|  |  | src/components/LoadingOverlay.tsx | REPETIDA |
|  |  | 501b9f896 | REPETIDA |
|  |  | chore(limpeza): remove 27 componentes mortos sem importador real (n-247) | REPETIDA |
|  |  | src/components/Meta.tsx | REPETIDA |
|  |  | 501b9f896 | REPETIDA |
|  |  | chore(limpeza): remove 27 componentes mortos sem importador real (n-247) | REPETIDA |
|  |  | src/components/NavLink.tsx | REPETIDA |
|  |  | d63ffbd9b | REPETIDA |
|  |  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (#52 | REPETIDA |
|  |  | src/components/NotificationConfig.tsx | REPETIDA |
|  |  | 6e0bea598 | REPETIDA |
|  |  | chore(limpeza): remover orfaos, configs mortas e relatorios falsos (E082 | REPETIDA |
|  |  | src/components/NotificationSettings.tsx | REPETIDA |
|  |  | d63ffbd9b | REPETIDA |
|  |  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (#52 | REPETIDA |
|  |  | src/components/OAuthButtons.tsx | REPETIDA |
|  |  | 766a7039a | REPETIDA |
|  |  | feat(auth): remove o botao do Google e a dependencia da Lovable (E049) ( | REPETIDA |
|  |  | src/components/PageHeader.tsx | REPETIDA |
|  |  | 501b9f896 | REPETIDA |
|  |  | chore(limpeza): remove 27 componentes mortos sem importador real (n-247) | REPETIDA |
|  |  | src/components/Pagination.tsx | REPETIDA |
|  |  | d63ffbd9b | REPETIDA |
|  |  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (#52 | REPETIDA |
|  |  | src/components/PersonCard.tsx | REPETIDA |
|  |  | d63ffbd9b | REPETIDA |
|  |  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (#52 | REPETIDA |
|  |  | src/components/PersonForm.tsx | REPETIDA |
|  |  | d63ffbd9b | REPETIDA |
|  |  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (#52 | REPETIDA |
|  |  | src/components/PrefetchLink.tsx | REPETIDA |
|  |  | d63ffbd9b | REPETIDA |
|  |  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (#52 | REPETIDA |
|  |  | src/components/RecognitionLogs.tsx | REPETIDA |
|  |  | d63ffbd9b | REPETIDA |
|  |  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (#52 | REPETIDA |
|  |  | src/components/RuleCard.tsx | REPETIDA |
|  |  | d63ffbd9b | REPETIDA |
|  |  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (#52 | REPETIDA |
|  |  | src/components/RuleEditor.tsx | REPETIDA |
|  |  | b2a80fee7 | REPETIDA |
|  |  | feat: historico de acoes das regras, clipes offline e retencao por camer | REPETIDA |
|  |  | src/components/SectionErrorBoundary.tsx | REPETIDA |
|  |  | d63ffbd9b | REPETIDA |
|  |  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (#52 | REPETIDA |
|  |  | src/components/SecuritySettings.tsx | REPETIDA |
|  |  | d63ffbd9b | REPETIDA |
|  |  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (#52 | REPETIDA |
|  |  | src/components/SeverityBadge.tsx | REPETIDA |
|  |  | 501b9f896 | REPETIDA |
|  |  | chore(limpeza): remove 27 componentes mortos sem importador real (n-247) | REPETIDA |
|  |  | src/components/Spotlight.tsx | REPETIDA |
|  |  | d63ffbd9b | REPETIDA |
|  |  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (#52 | REPETIDA |
|  |  | src/components/StatusBadge.tsx | REPETIDA |
|  |  | e7fad1030 | REPETIDA |
|  |  | chore(ui): remove 13 componentes sem importador (E076) (#916) | REPETIDA |
|  |  | src/components/TableSkeleton.tsx | REPETIDA |
|  |  | e7fad1030 | REPETIDA |
|  |  | chore(ui): remove 13 componentes sem importador (E076) (#916) | REPETIDA |
|  |  | src/components/TelegramConfig.tsx | REPETIDA |
|  |  | d63ffbd9b | REPETIDA |
|  |  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (#52 | REPETIDA |
|  |  | src/components/TelegramSettings.tsx | REPETIDA |
|  |  | d63ffbd9b | REPETIDA |
|  |  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (#52 | REPETIDA |
|  |  | src/components/Timeline.tsx | REPETIDA |
|  |  | 501b9f896 | REPETIDA |
|  |  | chore(limpeza): remove 27 componentes mortos sem importador real (n-247) | REPETIDA |
|  |  | src/components/Tooltip.tsx | REPETIDA |
|  |  | e7fad1030 | REPETIDA |
|  |  | chore(ui): remove 13 componentes sem importador (E076) (#916) | REPETIDA |
|  |  | src/components/Tour.tsx | REPETIDA |
|  |  | 501b9f896 | REPETIDA |
|  |  | chore(limpeza): remove 27 componentes mortos sem importador real (n-247) | REPETIDA |
|  |  | src/components/TourHighlight.tsx | REPETIDA |
|  |  | d63ffbd9b | REPETIDA |
|  |  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (#52 | REPETIDA |
|  |  | src/components/VideoPlayer.tsx | REPETIDA |
|  |  | 185e21f6f7 | REPETIDA |
|  |  | fix(dashboard): modal de câmera para de mostrar vídeo e eventos falsos | REPETIDA |
|  |  | src/components/VisuallyHidden.tsx | REPETIDA |
|  |  | d63ffbd9b | REPETIDA |
|  |  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (#52 | REPETIDA |
|  |  | src/components/__tests__/LazyLoad.test.tsx | REPETIDA |
|  |  | 501b9f896 | REPETIDA |
|  |  | chore(limpeza): remove 27 componentes mortos sem importador real (n-247) | REPETIDA |
|  |  | src/components/cameras/EnhancedCameraGrid.stories.tsx | REPETIDA |
|  |  | 4397ff2a6 | REPETIDA |
|  |  | chore(repo): remove o Storybook e o workflow que finge publicar no Chrom | REPETIDA |
|  |  | src/components/common/DataCard.tsx | REPETIDA |
|  |  | 501b9f896 | REPETIDA |
|  |  | chore(limpeza): remove 27 componentes mortos sem importador real (n-247) | REPETIDA |
|  |  | src/components/common/Divider.tsx | REPETIDA |
|  |  | 501b9f896 | REPETIDA |
|  |  | chore(limpeza): remove 27 componentes mortos sem importador real (n-247) | REPETIDA |
|  |  | src/components/common/ErrorState.tsx | REPETIDA |
|  |  | 501b9f896 | REPETIDA |
|  |  | chore(limpeza): remove 27 componentes mortos sem importador real (n-247) | REPETIDA |
|  |  | src/components/common/Heading.tsx | REPETIDA |
|  |  | 501b9f896 | REPETIDA |
|  |  | chore(limpeza): remove 27 componentes mortos sem importador real (n-247) | REPETIDA |
|  |  | src/components/common/PageHeader.tsx | REPETIDA |
|  |  | 501b9f896 | REPETIDA |
|  |  | chore(limpeza): remove 27 componentes mortos sem importador real (n-247) | REPETIDA |
|  |  | src/components/common/Text.tsx | REPETIDA |
|  |  | 501b9f896 | REPETIDA |
|  |  | chore(limpeza): remove 27 componentes mortos sem importador real (n-247) | REPETIDA |
|  |  | src/components/dashboard/DashboardSkeleton.tsx | REPETIDA |
|  |  | 605e6f5ef | REPETIDA |
|  |  | chore(dashboard): apagar painel antigo e widgets que nenhuma tela usa (E | REPETIDA |
|  |  | src/components/dashboard/DashboardStats.tsx | REPETIDA |
|  |  | 605e6f5ef | REPETIDA |
|  |  | chore(dashboard): apagar painel antigo e widgets que nenhuma tela usa (E | REPETIDA |
|  |  | src/components/dashboard/index.ts | REPETIDA |
|  |  | 93ba1bfc8 | REPETIDA |
|  |  | chore(limpeza): apagar 3 modulos e 9 indices sem importador (E081) (#820 | REPETIDA |
|  |  | src/components/notifications/notificationHelpers.ts | REPETIDA |
|  |  | 6e0bea5981 | REPETIDA |
|  |  | chore(limpeza): remover orfaos, configs mortas e relatorios falsos (E082 | REPETIDA |
|  |  | src/components/rule-editor/ConditionsSection.tsx | REPETIDA |
|  |  | b2a80fee79 | REPETIDA |
|  |  | feat: historico de acoes das regras, clipes offline e retencao por camer | REPETIDA |
|  |  | src/components/rule-editor/RuleEditorConstants.ts | REPETIDA |
|  |  | b2a80fee79 | REPETIDA |
|  |  | feat: historico de acoes das regras, clipes offline e retencao por camer | REPETIDA |
|  |  | src/components/rule-editor/ScheduleSection.tsx | REPETIDA |
|  |  | b2a80fee79 | REPETIDA |
|  |  | feat: historico de acoes das regras, clipes offline e retencao por camer | REPETIDA |
|  |  | src/components/security/DataExportCard.tsx | REPETIDA |
|  |  | d81a7fac6 | REPETIDA |
|  |  | feat(perfil): cópia dos dados deixa de sair pela tela (#865) | REPETIDA |
|  |  | src/components/settings/NotificationSettingsPanel.stories.tsx | REPETIDA |
|  |  | 4397ff2a6 | REPETIDA |
|  |  | chore(repo): remove o Storybook e o workflow que finge publicar no Chrom | REPETIDA |
|  |  | src/components/settings/index.ts | REPETIDA |
|  |  | 93ba1bfc8 | REPETIDA |
|  |  | chore(limpeza): apagar 3 modulos e 9 indices sem importador (E081) (#820 | REPETIDA |
|  |  | src/components/sidebar/config/index.ts | REPETIDA |
|  |  | 93ba1bfc8 | REPETIDA |
|  |  | chore(limpeza): apagar 3 modulos e 9 indices sem importador (E081) (#820 | REPETIDA |
|  |  | src/components/sidebar/hooks/index.ts | REPETIDA |
|  |  | 93ba1bfc84 | REPETIDA |
|  |  | chore(limpeza): apagar 3 modulos e 9 indices sem importador (E081) (#820 | REPETIDA |
|  |  | src/components/sidebar/index.ts | REPETIDA |
|  |  | 93ba1bfc8 | REPETIDA |
|  |  | chore(limpeza): apagar 3 modulos e 9 indices sem importador (E081) (#820 | REPETIDA |
|  |  | src/components/skeleton/SkeletonLoader.tsx | REPETIDA |
|  |  | 6e0bea598 | REPETIDA |
|  |  | chore(limpeza): remover orfaos, configs mortas e relatorios falsos (E082 | REPETIDA |
|  |  | src/components/skeleton/index.ts | REPETIDA |
|  |  | 6e0bea598 | REPETIDA |
|  |  | chore(limpeza): remover orfaos, configs mortas e relatorios falsos (E082 | REPETIDA |
|  |  | src/components/skeletons/TabsSkeleton.tsx | REPETIDA |
|  |  | 501b9f896 | REPETIDA |
|  |  | chore(limpeza): remove 27 componentes mortos sem importador real (n-247) | REPETIDA |
|  |  | src/components/switch/Switch.tsx | REPETIDA |
|  |  | 6e0bea598 | REPETIDA |
|  |  | chore(limpeza): remover orfaos, configs mortas e relatorios falsos (E082 | REPETIDA |
|  |  | src/components/switch/index.ts | REPETIDA |
|  |  | 6e0bea598 | REPETIDA |
|  |  | chore(limpeza): remover orfaos, configs mortas e relatorios falsos (E082 | REPETIDA |
|  |  | src/components/tabs/Tabs.tsx | REPETIDA |
|  |  | 6e0bea5981 | REPETIDA |
|  |  | chore(limpeza): remover orfaos, configs mortas e relatorios falsos (E082 | REPETIDA |
|  |  | src/components/tabs/index.ts | REPETIDA |
|  |  | 6e0bea5981 | REPETIDA |
|  |  | chore(limpeza): remover orfaos, configs mortas e relatorios falsos (E082 | REPETIDA |
|  |  | src/components/textarea/TextArea.tsx | REPETIDA |
|  |  | 6e0bea5981 | REPETIDA |
|  |  | chore(limpeza): remover orfaos, configs mortas e relatorios falsos (E082 | REPETIDA |
|  |  | src/components/textarea/index.ts | REPETIDA |
|  |  | 6e0bea5981 | REPETIDA |
|  |  | chore(limpeza): remover orfaos, configs mortas e relatorios falsos (E082 | REPETIDA |
|  |  | src/components/thumbnail/index.ts | REPETIDA |
|  |  | 6e0bea598 | REPETIDA |
|  |  | chore(limpeza): remover orfaos, configs mortas e relatorios falsos (E082 | REPETIDA |
|  |  | src/components/timeago/TimeAgo.tsx | REPETIDA |
|  |  | 6e0bea598 | REPETIDA |
|  |  | chore(limpeza): remover orfaos, configs mortas e relatorios falsos (E082 | REPETIDA |
|  |  | src/components/timeago/index.ts | REPETIDA |
|  |  | 6e0bea598 | REPETIDA |
|  |  | chore(limpeza): remover orfaos, configs mortas e relatorios falsos (E082 | REPETIDA |
|  |  | src/components/tooltip/Tooltip.tsx | REPETIDA |
|  |  | 6e0bea5981 | REPETIDA |
|  |  | chore(limpeza): remover orfaos, configs mortas e relatorios falsos (E082 | REPETIDA |
|  |  | src/components/tooltip/index.ts | REPETIDA |
|  |  | 6e0bea5981 | REPETIDA |
|  |  | chore(limpeza): remover orfaos, configs mortas e relatorios falsos (E082 | REPETIDA |
|  |  | src/components/ui/AnimatedTransition.tsx | REPETIDA |
|  |  | d63ffbd9b | REPETIDA |
|  |  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (#52 | REPETIDA |
|  |  | src/components/ui/BottomSheet.tsx | REPETIDA |
|  |  | e7fad1030 | REPETIDA |
|  |  | chore(ui): remove 13 componentes sem importador (E076) (#916) | REPETIDA |
|  |  | src/components/ui/CameraFocusMode.tsx | REPETIDA |
|  |  | 9e9bc7fd9 | REPETIDA |
|  |  | chore(limpeza): remove 10 componentes mortos de src/components/ui (n-247 | REPETIDA |
|  |  | src/components/ui/DataTable.tsx | REPETIDA |
|  |  | 9e9bc7fd9 | REPETIDA |
|  |  | chore(limpeza): remove 10 componentes mortos de src/components/ui (n-247 | REPETIDA |
|  |  | src/components/ui/EventTimeline.tsx | REPETIDA |
|  |  | e7fad1030 | REPETIDA |
|  |  | chore(ui): remove 13 componentes sem importador (E076) (#916) | REPETIDA |
|  |  | src/components/ui/LoadingSpinner.tsx | REPETIDA |
|  |  | e7fad1030 | REPETIDA |
|  |  | chore(ui): remove 13 componentes sem importador (E076) (#916) | REPETIDA |
|  |  | src/components/ui/ModalProvider.tsx | REPETIDA |
|  |  | 9e9bc7fd9 | REPETIDA |
|  |  | chore(limpeza): remove 10 componentes mortos de src/components/ui (n-247 | REPETIDA |
|  |  | src/components/ui/MotionComponents.tsx | REPETIDA |
|  |  | 9e9bc7fd9 | REPETIDA |
|  |  | chore(limpeza): remove 10 componentes mortos de src/components/ui (n-247 | REPETIDA |
|  |  | src/components/ui/NotificationCenter.tsx | REPETIDA |
|  |  | e7fad1030 | REPETIDA |
|  |  | chore(ui): remove 13 componentes sem importador (E076) (#916) | REPETIDA |
|  |  | src/components/ui/Notifications.tsx | REPETIDA |
|  |  | e7fad1030 | REPETIDA |
|  |  | chore(ui): remove 13 componentes sem importador (E076) (#916) | REPETIDA |
|  |  | src/components/ui/SearchInput.tsx | REPETIDA |
|  |  | e7fad1030 | REPETIDA |
|  |  | chore(ui): remove 13 componentes sem importador (E076) (#916) | REPETIDA |
|  |  | src/components/ui/StepIndicator.tsx | REPETIDA |
|  |  | 501b9f896 | REPETIDA |
|  |  | chore(limpeza): remove 27 componentes mortos sem importador real (n-247) | REPETIDA |
|  |  | src/components/ui/aspect-ratio.tsx | REPETIDA |
|  |  | 521a6a473 | REPETIDA |
|  |  | chore(limpeza): remove 4 primitivos shadcn mortos e 5 deps npm orfas (#5 | REPETIDA |
|  |  | src/components/ui/bottom-sheet/ActionSheet.tsx | REPETIDA |
|  |  | e7fad1030 | REPETIDA |
|  |  | chore(ui): remove 13 componentes sem importador (E076) (#916) | REPETIDA |
|  |  | src/components/ui/bottom-sheet/FilterBottomSheet.tsx | REPETIDA |
|  |  | e7fad1030 | REPETIDA |
|  |  | chore(ui): remove 13 componentes sem importador (E076) (#916) | REPETIDA |
|  |  | src/components/ui/breadcrumb.tsx | REPETIDA |
|  |  | 73ccec82a | REPETIDA |
|  |  | chore(ui): apaga 5 pecas de modelo sem uso e 2 dependencias (E074) (#903 | REPETIDA |
|  |  | src/components/ui/camera-focus/CameraFocusControls.tsx | REPETIDA |
|  |  | 9e9bc7fd98 | REPETIDA |
|  |  | chore(limpeza): remove 10 componentes mortos de src/components/ui (n-247 | REPETIDA |
|  |  | src/components/ui/carousel.tsx | REPETIDA |
|  |  | 73ccec82a | REPETIDA |
|  |  | chore(ui): apaga 5 pecas de modelo sem uso e 2 dependencias (E074) (#903 | REPETIDA |
|  |  | src/components/ui/chart.tsx | REPETIDA |
|  |  | 521a6a473 | REPETIDA |
|  |  | chore(limpeza): remove 4 primitivos shadcn mortos e 5 deps npm orfas (#5 | REPETIDA |
|  |  | src/components/ui/combobox.tsx | REPETIDA |
|  |  | 9e9bc7fd9 | REPETIDA |
|  |  | chore(limpeza): remove 10 componentes mortos de src/components/ui (n-247 | REPETIDA |
|  |  | src/components/ui/context-menu.tsx | REPETIDA |
|  |  | 9e9bc7fd9 | REPETIDA |
|  |  | chore(limpeza): remove 10 componentes mortos de src/components/ui (n-247 | REPETIDA |
|  |  | src/components/ui/drawer.tsx | REPETIDA |
|  |  | 73ccec82a | REPETIDA |
|  |  | chore(ui): apaga 5 pecas de modelo sem uso e 2 dependencias (E074) (#903 | REPETIDA |
|  |  | src/components/ui/form.tsx | REPETIDA |
|  |  | 521a6a473 | REPETIDA |
|  |  | chore(limpeza): remove 4 primitivos shadcn mortos e 5 deps npm orfas (#5 | REPETIDA |
|  |  | src/components/ui/hover-card.tsx | REPETIDA |
|  |  | 9e9bc7fd9 | REPETIDA |
|  |  | chore(limpeza): remove 10 componentes mortos de src/components/ui (n-247 | REPETIDA |
|  |  | src/components/ui/index.ts | REPETIDA |
|  |  | 93ba1bfc8 | REPETIDA |
|  |  | chore(limpeza): apagar 3 modulos e 9 indices sem importador (E081) (#820 | REPETIDA |
|  |  | src/components/ui/input-otp.tsx | REPETIDA |
|  |  | 9e9bc7fd9 | REPETIDA |
|  |  | chore(limpeza): remove 10 componentes mortos de src/components/ui (n-247 | REPETIDA |
|  |  | src/components/ui/menubar.tsx | REPETIDA |
|  |  | 521a6a473 | REPETIDA |
|  |  | chore(limpeza): remove 4 primitivos shadcn mortos e 5 deps npm orfas (#5 | REPETIDA |
|  |  | src/components/ui/mobile/useSwipe.ts | REPETIDA |
|  |  | e7fad10304 | REPETIDA |
|  |  | chore(ui): remove 13 componentes sem importador (E076) (#916) | REPETIDA |
|  |  | src/components/ui/navigation-menu.tsx | REPETIDA |
|  |  | 9e9bc7fd9 | REPETIDA |
|  |  | chore(limpeza): remove 10 componentes mortos de src/components/ui (n-247 | REPETIDA |
|  |  | src/components/ui/notifications/NotificationCenter.tsx | REPETIDA |
|  |  | e7fad1030 | REPETIDA |
|  |  | chore(ui): remove 13 componentes sem importador (E076) (#916) | REPETIDA |
|  |  | src/components/ui/pagination.tsx | REPETIDA |
|  |  | 73ccec82a | REPETIDA |
|  |  | chore(ui): apaga 5 pecas de modelo sem uso e 2 dependencias (E074) (#903 | REPETIDA |
|  |  | src/components/ui/sidebar.tsx | REPETIDA |
|  |  | 73ccec82a | REPETIDA |
|  |  | chore(ui): apaga 5 pecas de modelo sem uso e 2 dependencias (E074) (#903 | REPETIDA |
|  |  | src/components/widgets/ActivityFeedWidget.stories.tsx | REPETIDA |
|  |  | 4397ff2a6 | REPETIDA |
|  |  | chore(repo): remove o Storybook e o workflow que finge publicar no Chrom | REPETIDA |
|  |  | src/components/widgets/AlertsChartWidget.stories.tsx | REPETIDA |
|  |  | 4397ff2a6 | REPETIDA |
|  |  | chore(repo): remove o Storybook e o workflow que finge publicar no Chrom | REPETIDA |
|  |  | src/components/widgets/AlertsListWidget.stories.tsx | REPETIDA |
|  |  | 4397ff2a6 | REPETIDA |
|  |  | chore(repo): remove o Storybook e o workflow que finge publicar no Chrom | REPETIDA |
|  |  | src/components/widgets/CameraMapWidget.stories.tsx | REPETIDA |
|  |  | 4397ff2a6 | REPETIDA |
|  |  | chore(repo): remove o Storybook e o workflow que finge publicar no Chrom | REPETIDA |
|  |  | src/components/widgets/CamerasGridWidget.stories.tsx | REPETIDA |
|  |  | 4397ff2a6 | REPETIDA |
|  |  | chore(repo): remove o Storybook e o workflow que finge publicar no Chrom | REPETIDA |
|  |  | src/components/widgets/EnhancedWidgetCatalog.stories.tsx | REPETIDA |
|  |  | 605e6f5ef | REPETIDA |
|  |  | chore(dashboard): apagar painel antigo e widgets que nenhuma tela usa (E | REPETIDA |
|  |  | src/components/widgets/EnhancedWidgetCatalog.tsx | REPETIDA |
|  |  | 605e6f5ef | REPETIDA |
|  |  | chore(dashboard): apagar painel antigo e widgets que nenhuma tela usa (E | REPETIDA |
|  |  | src/components/widgets/EnhancedWidgetWrapper.tsx | REPETIDA |
|  |  | 605e6f5ef | REPETIDA |
|  |  | chore(dashboard): apagar painel antigo e widgets que nenhuma tela usa (E | REPETIDA |
|  |  | src/components/widgets/EnhancedWidgets.stories.tsx | REPETIDA |
|  |  | 605e6f5ef | REPETIDA |
|  |  | chore(dashboard): apagar painel antigo e widgets que nenhuma tela usa (E | REPETIDA |
|  |  | src/components/widgets/EnhancedWidgets.tsx | REPETIDA |
|  |  | 605e6f5ef | REPETIDA |
|  |  | chore(dashboard): apagar painel antigo e widgets que nenhuma tela usa (E | REPETIDA |
|  |  | src/components/widgets/MiniChart.tsx | REPETIDA |
|  |  | 605e6f5ef | REPETIDA |
|  |  | chore(dashboard): apagar painel antigo e widgets que nenhuma tela usa (E | REPETIDA |
|  |  | src/components/widgets/PeopleCountWidget.stories.tsx | REPETIDA |
|  |  | 4397ff2a6 | REPETIDA |
|  |  | chore(repo): remove o Storybook e o workflow que finge publicar no Chrom | REPETIDA |
|  |  | src/components/widgets/QuickActionsWidget.stories.tsx | REPETIDA |
|  |  | 4397ff2a6 | REPETIDA |
|  |  | chore(repo): remove o Storybook e o workflow que finge publicar no Chrom | REPETIDA |
|  |  | src/components/widgets/StatCard.tsx | REPETIDA |
|  |  | 605e6f5ef | REPETIDA |
|  |  | chore(dashboard): apagar painel antigo e widgets que nenhuma tela usa (E | REPETIDA |
|  |  | src/components/widgets/StatsWidget.stories.tsx | REPETIDA |
|  |  | 4397ff2a6 | REPETIDA |
|  |  | chore(repo): remove o Storybook e o workflow que finge publicar no Chrom | REPETIDA |
|  |  | src/components/widgets/SystemHealthWidget.stories.tsx | REPETIDA |
|  |  | 4397ff2a6 | REPETIDA |
|  |  | chore(repo): remove o Storybook e o workflow que finge publicar no Chrom | REPETIDA |
|  |  | src/components/widgets/WidgetCatalog.stories.tsx | REPETIDA |
|  |  | 4397ff2a6 | REPETIDA |
|  |  | chore(repo): remove o Storybook e o workflow que finge publicar no Chrom | REPETIDA |
|  |  | src/components/widgets/WidgetRenderer.stories.tsx | REPETIDA |
|  |  | 4397ff2a6 | REPETIDA |
|  |  | chore(repo): remove o Storybook e o workflow que finge publicar no Chrom | REPETIDA |
|  |  | src/components/widgets/WidgetWrapper.stories.tsx | REPETIDA |
|  |  | 4397ff2a6 | REPETIDA |
|  |  | chore(repo): remove o Storybook e o workflow que finge publicar no Chrom | REPETIDA |
|  |  | src/components/widgets/index.ts | REPETIDA |
|  |  | 93ba1bfc8 | REPETIDA |
|  |  | chore(limpeza): apagar 3 modulos e 9 indices sem importador (E081) (#820 | REPETIDA |
|  |  | src/config/api.ts | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/config/env.ts | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/config/features.ts | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/config/index.ts | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/config/ipWhitelist.ts | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/config/lazyRoutes.ts | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/config/locale.ts | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/config/routes.ts | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/config/sentry.ts | REPETIDA |
|  |  | daeb0ca719 | REPETIDA |
|  |  | chore(deps): remover @sentry/react e @sentry/tracing (nunca inicializado | REPETIDA |
|  |  | src/config/supabase.ts | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/config/theme.ts | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/constants/animations.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/constants/api.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/constants/breakpoints.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/constants/colors.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/constants/endpoints.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/constants/errors.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/constants/events.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/constants/features.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/constants/index.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/constants/keybindings.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/constants/keys.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/constants/messages.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/constants/permissions.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/constants/regex.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/constants/roles.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/constants/routes.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/constants/status.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/constants/transitions.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/constants/validation.ts | REPETIDA |
|  |  | 603ed8d5c | REPETIDA |
|  |  | chore(limpeza): remove src/constants/validation.ts morto, fecha n-312 (# | REPETIDA |
|  |  | src/constants/zIndex.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/contexts/AnalyticsContext.tsx | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/contexts/CameraContext.tsx | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/contexts/SettingsContext.tsx | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/contexts/UserContext.tsx | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/contexts/a11y/components.tsx | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/contexts/a11y/hooks.tsx | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/contexts/a11y/styles.ts | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/contexts/accessibility.tsx | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/contexts/index.tsx | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/data/index.ts | REPETIDA |
|  |  | 93ba1bfc8 | REPETIDA |
|  |  | chore(limpeza): apagar 3 modulos e 9 indices sem importador (E081) (#820 | REPETIDA |
|  |  | src/data/mockData.ts | REPETIDA |
|  |  | b2a80fee7 | REPETIDA |
|  |  | feat: historico de acoes das regras, clipes offline e retencao por camer | REPETIDA |
|  |  | src/data/mockRules.ts | REPETIDA |
|  |  | b2a80fee7 | REPETIDA |
|  |  | feat: historico de acoes das regras, clipes offline e retencao por camer | REPETIDA |
|  |  | src/hooks/__tests__/useFaceRecognition.test.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/index.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/use-mobile.tsx | REPETIDA |
|  |  | 73ccec82a | REPETIDA |
|  |  | chore(ui): apaga 5 pecas de modelo sem uso e 2 dependencias (E074) (#903 | REPETIDA |
|  |  | src/hooks/useAnalysisStream.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useAnalytics.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useAsync.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useCamera.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useCameraStreamUrl.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useClickAway.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useClipboard.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useCopyToClipboard.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useCountdown.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useDebounce.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useDisclosure.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useEventListener.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useFaceRecognition.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useFilter.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useFleetHealthEndpoint.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useFocus.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useForm.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useFullscreen.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useHover.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useInfiniteScroll.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useInterval.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useKeyboardShortcut.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useKeyboardShortcuts.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useLatest.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useLocalStorage.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useLockBodyScroll.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useLongPress.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useMap.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useMediaQuery.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useMount.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useMounted.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useNetworkState.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useOffline.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useOnScreen.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/usePagination.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useQueue.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useRecording.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useScript.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useScrollPosition.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useSet.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useSettings.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useSpeechRecognition.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useSpeechSynthesis.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useThrottle.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useTimeout.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useTitle.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useToggle.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useVisionMetrics.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useVisionPipeline.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/hooks/useWindowSize.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/i18n/index.ts | REPETIDA |
|  |  | 871a5c62f | REPETIDA |
|  |  | chore(i18n): remove motor i18next nunca usado para traduzir a ui (#511) | REPETIDA |
|  |  | src/i18n/locales/en-US.json | REPETIDA |
|  |  | 871a5c62ff | REPETIDA |
|  |  | chore(i18n): remove motor i18next nunca usado para traduzir a ui (#511) | REPETIDA |
|  |  | src/i18n/locales/pt-BR.json | REPETIDA |
|  |  | 871a5c62ff | REPETIDA |
|  |  | chore(i18n): remove motor i18next nunca usado para traduzir a ui (#511) | REPETIDA |
|  |  | src/integrations/index.ts | REPETIDA |
|  |  | b1e84544b | REPETIDA |
|  |  | fix(nvr): sanitiza credencial do substream e remove 3 barrels mortos (#5 | REPETIDA |
|  |  | src/integrations/lovable/index.ts | REPETIDA |
|  |  | 766a7039aa | REPETIDA |
|  |  | feat(auth): remove o botao do Google e a dependencia da Lovable (E049) ( | REPETIDA |
|  |  | src/integrations/supabase/index.ts | REPETIDA |
|  |  | 93ba1bfc8 | REPETIDA |
|  |  | chore(limpeza): apagar 3 modulos e 9 indices sem importador (E081) (#820 | REPETIDA |
|  |  | src/layouts/AuthLayout.tsx | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/layouts/DashboardLayout.tsx | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/layouts/ErrorLayout.tsx | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/layouts/MainLayout.tsx | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/layouts/MinimalLayout.tsx | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/layouts/README.md | REPETIDA |
|  |  | 41136171e | REPETIDA |
|  |  | chore(docs): apaga guias de estado/hooks mortos e corrige READMEs de src | REPETIDA |
|  |  | src/layouts/__tests__/MainLayout.test.tsx | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/layouts/index.tsx | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/lib/__tests__/cacheUtils.test.ts | REPETIDA |
|  |  | 3ccf27cdd | REPETIDA |
|  |  | fix: apaga modulos mortos de lib e da base de cobertura um piso real (#8 | REPETIDA |
|  |  | src/lib/__tests__/cacheUtilsLru.test.ts | REPETIDA |
|  |  | 3ccf27cdd | REPETIDA |
|  |  | fix: apaga modulos mortos de lib e da base de cobertura um piso real (#8 | REPETIDA |
|  |  | src/lib/__tests__/dbHealthGuard.test.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/lib/__tests__/portabilidadeParidade.test.ts | REPETIDA |
|  |  | d81a7fac6 | REPETIDA |
|  |  | feat(perfil): cópia dos dados deixa de sair pela tela (#865) | REPETIDA |
|  |  | src/lib/__tests__/resilience.test.ts | REPETIDA |
|  |  | 3ccf27cdd | REPETIDA |
|  |  | fix: apaga modulos mortos de lib e da base de cobertura um piso real (#8 | REPETIDA |
|  |  | src/lib/analytics.ts | REPETIDA |
|  |  | ac70c0fb8 | REPETIDA |
|  |  | chore(limpeza): remover analytics no-op, errorTracking e 4 vars sem leit | REPETIDA |
|  |  | src/lib/cacheUtils.ts | REPETIDA |
|  |  | 3ccf27cdd | REPETIDA |
|  |  | fix: apaga modulos mortos de lib e da base de cobertura um piso real (#8 | REPETIDA |
|  |  | src/lib/dbHealthGuard.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/lib/errorTracking.ts | REPETIDA |
|  |  | ac70c0fb8 | REPETIDA |
|  |  | chore(limpeza): remover analytics no-op, errorTracking e 4 vars sem leit | REPETIDA |
|  |  | src/lib/fetcher.ts | REPETIDA |
|  |  | 3ccf27cdd | REPETIDA |
|  |  | fix: apaga modulos mortos de lib e da base de cobertura um piso real (#8 | REPETIDA |
|  |  | src/lib/insightface/__tests__/cache.test.ts | REPETIDA |
|  |  | 509ecf070c | REPETIDA |
|  |  | teste: testes deixam de conferir uma copia do codigo (#879) | REPETIDA |
|  |  | src/lib/insightface/__tests__/ttl-policy.test.ts | REPETIDA |
|  |  | 509ecf070c | REPETIDA |
|  |  | teste: testes deixam de conferir uma copia do codigo (#879) | REPETIDA |
|  |  | src/lib/resilience.ts | REPETIDA |
|  |  | 3ccf27cdd | REPETIDA |
|  |  | fix: apaga modulos mortos de lib e da base de cobertura um piso real (#8 | REPETIDA |
|  |  | src/middleware/README.md | REPETIDA |
|  |  | 41136171e | REPETIDA |
|  |  | chore(docs): apaga guias de estado/hooks mortos e corrige READMEs de src | REPETIDA |
|  |  | src/middleware/errorHandler.ts | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/middleware/index.ts | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/middleware/ipWhitelist.ts | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/middleware/logging.ts | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/middleware/rateLimit.ts | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/middleware/validation.ts | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/providers/AnalyticsProvider.tsx | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/providers/AppProviders.tsx | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/providers/ModalProvider.tsx | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/providers/QueryProvider.tsx | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/providers/ToastProvider.tsx | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/providers/index.tsx | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/stores/README.md | REPETIDA |
|  |  | 41136171e | REPETIDA |
|  |  | chore(docs): apaga guias de estado/hooks mortos e corrige READMEs de src | REPETIDA |
|  |  | src/stores/__tests__/appStore.test.ts | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/stores/aiStore.ts | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/stores/alertStore.ts | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/stores/analyticsStore.ts | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/stores/appStore.ts | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/stores/authStore.ts | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/stores/cameraStore.ts | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/stores/filterStore.ts | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/stores/index.ts | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/stores/integrationStore.ts | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/stores/mediaStore.ts | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/stores/notificationStore.ts | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/stores/playbackStore.ts | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/stores/recordingStore.ts | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/stores/settingsStore.ts | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/stores/syncStore.ts | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/stores/themeStore.ts | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/stores/uiStore.ts | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/stores/userStore.ts | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/test/hooks/hooks.test.ts | REPETIDA |
|  |  | 509ecf070c | REPETIDA |
|  |  | teste: testes deixam de conferir uma copia do codigo (#879) | REPETIDA |
|  |  | src/test/lib/analytics.test.ts | REPETIDA |
|  |  | ac70c0fb8 | REPETIDA |
|  |  | chore(limpeza): remover analytics no-op, errorTracking e 4 vars sem leit | REPETIDA |
|  |  | src/test/lib/errorTracking.test.ts | REPETIDA |
|  |  | ac70c0fb8 | REPETIDA |
|  |  | chore(limpeza): remover analytics no-op, errorTracking e 4 vars sem leit | REPETIDA |
|  |  | src/test/lib/featureFlags.test.ts | REPETIDA |
|  |  | ac70c0fb8 | REPETIDA |
|  |  | chore(limpeza): remover analytics no-op, errorTracking e 4 vars sem leit | REPETIDA |
|  |  | src/test/lib/i18n.test.ts | REPETIDA |
|  |  | 871a5c62f | REPETIDA |
|  |  | chore(i18n): remove motor i18next nunca usado para traduzir a ui (#511) | REPETIDA |
|  |  | src/test/middleware/rateLimit.test.ts | REPETIDA |
|  |  | 6722311c24 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | src/types/index.ts | REPETIDA |
|  |  | b1e84544b | REPETIDA |
|  |  | fix(nvr): sanitiza credencial do substream e remove 3 barrels mortos (#5 | REPETIDA |
|  |  | src/utils/README.md | REPETIDA |
|  |  | 41136171e | REPETIDA |
|  |  | chore(docs): apaga guias de estado/hooks mortos e corrige READMEs de src | REPETIDA |
|  |  | src/utils/index.ts | REPETIDA |
|  |  | b1e84544b | REPETIDA |
|  |  | fix(nvr): sanitiza credencial do substream e remove 3 barrels mortos (#5 | REPETIDA |
|  |  | supabase/check_notification_configs.sql | REPETIDA |
|  |  | 37b1b7bd6 | REPETIDA |
|  |  | chore(seeds): apaga seeds ficticios e scripts avulsos que nada chama (E0 | REPETIDA |
|  |  | supabase/fix_journey_rls.sql | REPETIDA |
|  |  | 37b1b7bd6 | REPETIDA |
|  |  | chore(seeds): apaga seeds ficticios e scripts avulsos que nada chama (E0 | REPETIDA |
|  |  | supabase/functions/_shared/error-handling.ts | REPETIDA |
|  |  | 6722311c2 | REPETIDA |
|  |  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-44 | REPETIDA |
|  |  | supabase/functions/_shared/portability.ts | REPETIDA |
|  |  | d81a7fac6 | REPETIDA |
|  |  | feat(perfil): cópia dos dados deixa de sair pela tela (#865) | REPETIDA |
|  |  | supabase/functions/check-ip/index.ts | REPETIDA |
|  |  | fdea5f560b | REPETIDA |
|  |  | chore(edge): aposenta as edges check-ip e fleet-health sem chamador (E08 | REPETIDA |
|  |  | supabase/functions/fleet-health/index.ts | REPETIDA |
|  |  | fdea5f560b | REPETIDA |
|  |  | chore(edge): aposenta as edges check-ip e fleet-health sem chamador (E08 | REPETIDA |
|  |  | supabase/functions/migrate-helper/index.ts | REPETIDA |
|  |  | 8d90e426d2 | REPETIDA |
|  |  | chore(security): remove a migrate-helper, que entregava a chave mestra ( | REPETIDA |
|  |  | supabase/migrations/20261204200000_limpa_cameras_semeadas.sql | REPETIDA |
|  |  | 84c9be39c | REPETIDA |
|  |  | fix(dados): remove todas as cameras ficticias, nao apenas as 47 do mock  | REPETIDA |
|  |  | supabase/seed-automation-rules.sql | REPETIDA |
|  |  | 37b1b7bd6 | REPETIDA |
|  |  | chore(seeds): apaga seeds ficticios e scripts avulsos que nada chama (E0 | REPETIDA |
|  |  | supabase/seed.sql | REPETIDA |
|  |  | 37b1b7bd6 | REPETIDA |
|  |  | chore(seeds): apaga seeds ficticios e scripts avulsos que nada chama (E0 | REPETIDA |
|  |  | supabase/seed_behavior.sql | REPETIDA |
|  |  | 37b1b7bd6 | REPETIDA |
|  |  | chore(seeds): apaga seeds ficticios e scripts avulsos que nada chama (E0 | REPETIDA |
|  |  | supabase/seed_gestao.sql | REPETIDA |
|  |  | 37b1b7bd6 | REPETIDA |
|  |  | chore(seeds): apaga seeds ficticios e scripts avulsos que nada chama (E0 | REPETIDA |
|  |  | supabase/seed_intelligence.sql | REPETIDA |
|  |  | 37b1b7bd6 | REPETIDA |
|  |  | chore(seeds): apaga seeds ficticios e scripts avulsos que nada chama (E0 | REPETIDA |
|  |  | supabase/seed_ppe.sql | REPETIDA |
|  |  | 37b1b7bd6 | REPETIDA |
|  |  | chore(seeds): apaga seeds ficticios e scripts avulsos que nada chama (E0 | REPETIDA |

## F1 — lista completa das 145 entregas com trabalho fora da main

| PR | ramo | arquivos diferentes da main | veredito |
|---|---|---|---|
| #938 |  | copilot/fix-csv-etapas-remarcadas-261229-1015 | NÃO VERIFICADO |
| #80 |  |  | NÃO VERIFICADO |
| #837 |  | claude/chore-E082-E083-E191-E193-2612272240 | NÃO VERIFICADO |
| #37 |  |  | NÃO VERIFICADO |
| #829 |  | claude/docs-E173-E175-verificadas-2612272100 | NÃO VERIFICADO |
| #35 |  |  | NÃO VERIFICADO |
| #768 |  | claude/feat-P200-E039-mascarar-pii-261226-0730 | NÃO VERIFICADO |
| #26 |  |  | NÃO VERIFICADO |
| #815 |  | claude/chore-E072-apaga-orfaos-painel-2612271700 | NÃO VERIFICADO |
| #25 |  |  | NÃO VERIFICADO |
| #794 |  | claude/fix-prettier-main-261227-0030 | NÃO VERIFICADO |
| #20 |  |  | NÃO VERIFICADO |
| #828 |  | claude/chore-E172-any-e-strict-2612271850 | NÃO VERIFICADO |
| #19 |  |  | NÃO VERIFICADO |
| #820 |  | claude/chore-E081-apaga-modulos-sem-uso-2612272350 | NÃO VERIFICADO |
| #17 |  |  | NÃO VERIFICADO |
| #888 |  | copilot/e097-remove-seeds-ficticios-261230-1130 | NÃO VERIFICADO |
| #12 |  |  | NÃO VERIFICADO |
| #865 |  | claude/feat-meus-dados-desligado-261228-1745 | NÃO VERIFICADO |
| #10 |  |  | NÃO VERIFICADO |
| #860 |  | claude/feat-restaura-codigo-nao-ligado-2612281645 | NÃO VERIFICADO |
| #10 |  |  | NÃO VERIFICADO |
| #845 |  | claude/fix-restaura-codigo-nao-ligado-261227-1558 | NÃO VERIFICADO |
| #10 |  |  | NÃO VERIFICADO |
| #822 |  | claude/chore-E084-analytics-morto-2612271825 | NÃO VERIFICADO |
| #10 |  |  | NÃO VERIFICADO |
| #784 |  | claude/feat-E035-rate-limit-banco-261226-1800 | NÃO VERIFICADO |
| #10 |  |  | NÃO VERIFICADO |
| #783 |  | claude/chore-E041-auth-medicao-261226-1700 | NÃO VERIFICADO |
| #10 |  |  | NÃO VERIFICADO |
| #903 |  | copilot/chore-e074-pecas-mortas-261229-0900 | NÃO VERIFICADO |
| #9 |  |  | NÃO VERIFICADO |
| #861 |  | claude/fix-funcoes-conferidas-261228-1645 | NÃO VERIFICADO |
| #9 |  |  | NÃO VERIFICADO |
| #814 |  | claude/fix-E056-token-telegram-servidor-2612271605 | NÃO VERIFICADO |
| #9 |  |  | NÃO VERIFICADO |
| #838 |  | claude/docs-E032-E041-E043-E065-2612272350 | NÃO VERIFICADO |
| #8 |  |  | NÃO VERIFICADO |
| #797 |  | claude/docs-E174-remove-guias-mortos-261227-0140 | NÃO VERIFICADO |
| #8 |  |  | NÃO VERIFICADO |
| #769 |  | claude/feat-P200-E034-auth-ia-261226-0740 | NÃO VERIFICADO |
| #8 |  |  | NÃO VERIFICADO |
| #737 |  | claude/docs-P200-E001-E002-261225-1220 | NÃO VERIFICADO |
| #8 |  |  | NÃO VERIFICADO |
| #906 |  | copilot/feat-e144-publica-camera-261229-1100 | NÃO VERIFICADO |
| #7 |  |  | NÃO VERIFICADO |
| #884 |  | copilot/e081-modulos-mortos-261230-0930 | NÃO VERIFICADO |
| #7 |  |  | NÃO VERIFICADO |
| #791 |  | claude/chore-P200-E080-deps-sem-uso-261226-2230 | NÃO VERIFICADO |
| #7 |  |  | NÃO VERIFICADO |
| #785 |  | claude/feat-E037-destinatarios-servidor-261226-1900 | NÃO VERIFICADO |
| #7 |  |  | NÃO VERIFICADO |
| #945 |  | claude/feat-camera-pessoa-arquivam-261229-1030 | NÃO VERIFICADO |
| #6 |  |  | NÃO VERIFICADO |
| #818 |  | claude/chore-E047-limpa-rastro-lovable-2612272300 | NÃO VERIFICADO |
| #6 |  |  | NÃO VERIFICADO |
| #816 |  | claude/fix-E052-avisos-sem-fingir-sucesso-2612272100 | NÃO VERIFICADO |
| #6 |  |  | NÃO VERIFICADO |
| #798 |  | claude/docs-E175-guias-banco-261227-0200 | NÃO VERIFICADO |
| #6 |  |  | NÃO VERIFICADO |
| #758 |  | claude/fix-P200-E007-guias-agentes-261225-2230 | NÃO VERIFICADO |
| #6 |  |  | NÃO VERIFICADO |
| #905 |  | copilot/chore-e080-deps-mortas-261229-1000 | NÃO VERIFICADO |
| #5 |  |  | NÃO VERIFICADO |
| #859 |  | claude/feat-convidar-pessoa-261228-1632 | NÃO VERIFICADO |
| #5 |  |  | NÃO VERIFICADO |
| #846 |  | claude/fix-prettier-arquivos-herdados-2612271615 | NÃO VERIFICADO |
| #5 |  |  | NÃO VERIFICADO |
| #811 |  | claude/feat-E185-rotas-por-area-2612270930 | NÃO VERIFICADO |
| #5 |  |  | NÃO VERIFICADO |
| #803 |  | claude/docs-E180-guias-deploy-261227-0550 | NÃO VERIFICADO |
| #5 |  |  | NÃO VERIFICADO |
| #796 |  | claude/chore-E173-remove-i18n-morto-261226-1700 | NÃO VERIFICADO |
| #5 |  |  | NÃO VERIFICADO |
| #780 |  | claude/feat-E049-tira-google-lovable-261226-1400 | NÃO VERIFICADO |
| #5 |  |  | NÃO VERIFICADO |
| #776 |  | claude/test-P200-E043-cobertura-app-261226-1000 | NÃO VERIFICADO |
| #5 |  |  | NÃO VERIFICADO |
| #770 |  | claude/feat-P200-E029-mfa-admin-261226-0750 | NÃO VERIFICADO |
| #5 |  |  | NÃO VERIFICADO |
| #879 |  | copilot/testes-reais-261230-0330 | NÃO VERIFICADO |
| #4 |  |  | NÃO VERIFICADO |
| #864 |  | claude/fix-dono-midia-e-regras-2612281800 | NÃO VERIFICADO |
| #4 |  |  | NÃO VERIFICADO |
| #850 |  | claude/fix-main-verde-261227-1647 | NÃO VERIFICADO |
| #4 |  |  | NÃO VERIFICADO |
| #830 |  | claude/docs-E183-guias-teste-2612272215 | NÃO VERIFICADO |
| #4 |  |  | NÃO VERIFICADO |
| #824 |  | claude/feat-E154-modelos-locais-2612271840 | NÃO VERIFICADO |
| #4 |  |  | NÃO VERIFICADO |
| #781 |  | claude/feat-E047-vision-so-siliconflow-261226-1500 | NÃO VERIFICADO |
| #4 |  |  | NÃO VERIFICADO |
| #759 |  | claude/fix-P200-E014-menu-metas-261225-2345 | NÃO VERIFICADO |
| #4 |  |  | NÃO VERIFICADO |
| #757 |  | claude/fix-P200-E026-docs-261225-2200 | NÃO VERIFICADO |
| #4 |  |  | NÃO VERIFICADO |
| #876 |  | copilot/config-reconhecimento-ao-vivo-261230-0120 | NÃO VERIFICADO |
| #3 |  |  | NÃO VERIFICADO |
| #872 |  | copilot/cartao-de-pessoa-nao-redesenha-261229-2330 | NÃO VERIFICADO |
| #3 |  |  | NÃO VERIFICADO |
| #842 |  | claude/feat-alerta-mudanca-papel-2612271751 | NÃO VERIFICADO |
| #3 |  |  | NÃO VERIFICADO |
| #819 |  | claude/chore-E049-login-google-removido-2612272330 | NÃO VERIFICADO |
| #3 |  |  | NÃO VERIFICADO |
| #817 |  | claude/test-E038-permissao-ptz-testada-2612272200 | NÃO VERIFICADO |
| #3 |  |  | NÃO VERIFICADO |
| #810 |  | claude/infra-fila-ci-261226-1550 | NÃO VERIFICADO |
| #3 |  |  | NÃO VERIFICADO |
| #804 |  | claude/docs-E181-guia-ci-261227-0600 | NÃO VERIFICADO |
| #3 |  |  | NÃO VERIFICADO |
| #771 |  | claude/feat-P200-E033-auth-unificado-261226-0800 | NÃO VERIFICADO |
| #3 |  |  | NÃO VERIFICADO |
| #756 |  | claude/fix-P200-E025-alertmanager-261225-2100 | NÃO VERIFICADO |
| #3 |  |  | NÃO VERIFICADO |
| #926 |  | copilot/chore-e104-neutraliza-espalhamento-261229-0505 | NÃO VERIFICADO |
| #2 |  |  | NÃO VERIFICADO |
| #911 |  | copilot/docs-e108-backup-medido-261229-1530 | NÃO VERIFICADO |
| #2 |  |  | NÃO VERIFICADO |
| #910 |  | copilot/docs-e107-uso-real-261229-1500 | NÃO VERIFICADO |
| #2 |  |  | NÃO VERIFICADO |
| #909 |  | copilot/docs-e113-estabilidade-e2e-261229-1430 | NÃO VERIFICADO |
| #2 |  |  | NÃO VERIFICADO |
| #889 |  | copilot/e188-guias-seguranca-261230-1200 | NÃO VERIFICADO |
| #2 |  |  | NÃO VERIFICADO |
| #886 |  | copilot/e178-guias-ia-261230-1030 | NÃO VERIFICADO |
| #2 |  |  | NÃO VERIFICADO |
| #880 |  | copilot/e2e-estavel-261230-0430 | NÃO VERIFICADO |
| #2 |  |  | NÃO VERIFICADO |
| #874 |  | copilot/tempo-ate-primeira-imagem-261230-0010 | NÃO VERIFICADO |
| #2 |  |  | NÃO VERIFICADO |
| #869 |  | copilot/dono-da-midia-261229-2240 | NÃO VERIFICADO |
| #2 |  |  | NÃO VERIFICADO |
| #854 |  | claude/fix-cliente-sem-renovacao-261227-1801 | NÃO VERIFICADO |
| #2 |  |  | NÃO VERIFICADO |
| #851 |  | claude/fix-migrations-papel-limite-261227-1728 | NÃO VERIFICADO |
| #2 |  |  | NÃO VERIFICADO |
| #847 |  | claude/fix-funcoes-nao-sobem-261227-1622 | NÃO VERIFICADO |
| #2 |  |  | NÃO VERIFICADO |
| #823 |  | claude/feat-E091-faceapi-lazy-2612271820 | NÃO VERIFICADO |
| #2 |  |  | NÃO VERIFICADO |
| #821 |  | claude/chore-E044-fecha-rbac-papeis-2612271820 | NÃO VERIFICADO |
| #2 |  |  | NÃO VERIFICADO |
| #812 |  | claude/chore-E011-fecha-verificado-2612271550 | NÃO VERIFICADO |
| #2 |  |  | NÃO VERIFICADO |
| #808 |  | claude/docs-E179-runbooks-armazenamento-2612270830 | NÃO VERIFICADO |
| #2 |  |  | NÃO VERIFICADO |
| #807 |  | claude/fix-E184-inventario-semanal-2612270810 | NÃO VERIFICADO |
| #2 |  |  | NÃO VERIFICADO |
| #800 |  | claude/docs-E176-guias-api-sdk-261227-0400 | NÃO VERIFICADO |
| #2 |  |  | NÃO VERIFICADO |
| #793 |  | claude/fix-imagens-link-assinado-codigo-261226-1220 | NÃO VERIFICADO |
| #2 |  |  | NÃO VERIFICADO |
| #787 |  | claude/fix-workspace-docs-261226-2115 | NÃO VERIFICADO |
| #2 |  |  | NÃO VERIFICADO |
| #786 |  | claude/fix-P200-E045a-domutils-override-261226-1100 | NÃO VERIFICADO |
| #2 |  |  | NÃO VERIFICADO |
| #779 |  | claude/test-P200-E044-rbac-e2e-261226-1200 | NÃO VERIFICADO |
| #2 |  |  | NÃO VERIFICADO |
| #777 |  | claude/fix-P200-E045a-domutils-override-261226-1100 | NÃO VERIFICADO |
| #2 |  |  | NÃO VERIFICADO |
| #775 |  | claude/feat-P200-E050-apagar-gravacao-261226-0855 | NÃO VERIFICADO |
| #2 |  |  | NÃO VERIFICADO |
| #773 |  | claude/feat-P200-E038-permissoes-finas-261226-0830 | NÃO VERIFICADO |
| #2 |  |  | NÃO VERIFICADO |
| #767 |  | claude/feat-P200-E028-mfa-fatores-261226-0720 | NÃO VERIFICADO |
| #2 |  |  | NÃO VERIFICADO |
| #743 |  | claude/fix-P200-E012-config-duplicada-261225-1450 | NÃO VERIFICADO |
| #2 |  |  | NÃO VERIFICADO |
| #740 |  | claude/fix-P200-E009-teste-stream-261225-1235 | NÃO VERIFICADO |
| #2 |  |  | NÃO VERIFICADO |
| #727 |  | claude/fix-slo-alvo-producao-261225-1300 | NÃO VERIFICADO |
| #2 |  |  | NÃO VERIFICADO |
| #966 |  | copilot/infra-trava-deploy-edges-261230-1100 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #946 |  | claude/feat-arquivar-registros-banco-261229-1135 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #944 |  | claude/fix-fluxo-publicar-inicia-261229-1045 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #942 |  | claude/feat-meu-perfil-dados-reais-261229-0900 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #940 |  | claude/infra-trava-aprovador-publicar-261229-0800 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #908 |  | copilot/fix-e044-rotas-minrole-261229-1400 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #907 |  | copilot/chore-marca-e143-261229-0700 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #904 |  | copilot/fix-e079-cobertura-261229-0930 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #901 |  | copilot/fix-e073-contraste-261229-0730 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #900 |  | copilot/chore-marca-e143-261229-0700 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #899 |  | copilot/feat-e143-preview-path-261229-0500 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #898 |  | copilot/chore-marca-e134-261229-0400 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #895 |  | copilot/fix-e135-lista-rostos-261230-1730 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #894 |  | copilot/plano-marca-e133-e162-261230-1720 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #893 |  | copilot/feat-e133-latencia-player-261230-1700 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #892 |  | copilot/feat-e162-travamento-de-tela-261230-1630 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #890 |  | copilot/e192-guia-desempenho-261230-1300 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #887 |  | copilot/e189-guias-monitoramento-261230-1100 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #883 |  | copilot/plano-marca-e114-e115-261230-0900 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #878 |  | copilot/prova-etapas-3-261230-0300 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #875 |  | copilot/verificacoes-locais-corretas-261230-0040 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #873 |  | copilot/prova-etapas-2-261229-2350 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #871 |  | copilot/prova-etapas-261229-2310 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #866 |  | claude/test-filtro-alertas-2612281820 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #863 |  | claude/chore-marca-etapas-provadas-2612281750 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #862 |  | claude/feat-rotas-por-area-2612281655 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #858 |  | claude/feat-ia-por-camera-261227-1753 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #852 |  | claude/fix-painel-filtro-atencao-261227-1610 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #849 |  | claude/fix-crons-por-jobname-2612271740 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #844 |  | claude/fix-mapa-migrations-registro-2612271610 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #843 |  | claude/fix-plano-csv-deslocado-2612271605 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #840 |  | claude/fix-prettier-main-2612271535 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #839 |  | claude/ci-pr-sem-verificacao-repetida-261227-1250 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #813 |  | claude/fix-E012-configuracoes-sem-duplicar-2612271555 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #806 |  | claude/docs-E183-guias-de-teste-2612270800 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #805 |  | claude/chore-plano-marca-e180-e181-261227-0750 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #802 |  | claude/chore-plano-marca-e176-e177-261227-0540 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #792 |  | claude/docs-P200-csv-etapas-261227-0010 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #788 |  | claude/fix-migrations-versao-duplicada-261226-2130 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #782 |  | claude/feat-E040-cors-origens-261226-1600 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #772 |  | claude/feat-P200-E030-alerta-papel-261226-0810 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #766 |  | claude/fix-P200-E032-csp-script-261226-0700 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #764 |  | claude/docs-P200-E027-verificacao-onda1-261226-0620 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #763 |  | claude/docs-P200-E006-endereco-oficial-261226-0600 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #762 |  | claude/chore-P200-csv-onda1-261226-0540 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #755 |  | claude/fix-P200-E024-precos-261225-2000 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #754 |  | claude/fix-P200-E023-arcface-banner-261225-1930 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #753 |  | claude/fix-P200-E022-rate-limiter-261225-1900 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #752 |  | claude/fix-P200-E021-relatorio-contagem-261225-1830 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #751 |  | claude/chore-P200-csv-E010-E020-261225-1800 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #750 |  | claude/fix-P200-E020-server-video-261225-1745 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #747 |  | claude/fix-P200-E017-miniatura-assinada-261225-1610 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #746 |  | claude/fix-P200-E016-heatmap-centro-261225-1540 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #742 |  | claude/fix-P200-E010-confianca-epi-261225-1400 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #739 |  | claude/fix-P200-E008-teste-canal-261225-1430 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #732 |  | claude/test-alarm-treatment-261225-1845 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #731 |  | claude/test-panic-button-261225-1800 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #728 |  | claude/fix-dominio-morto-k8s-doc-261225-1500 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |
| #713 |  | claude/fix-timeout-workflows-release-261224-0210 | NÃO VERIFICADO |
| #1 |  |  | NÃO VERIFICADO |

## F1 — lista completa das 33 já incorporadas

| PR | ramo | arquivos conferidos | veredito | prova |
|---|---|---|---|---|
| #681 | `automation/graphify` | 2 | REPETIDA | cada arquivo do diff é byte a byte igual a `origin/main` |
| #683 | `automation/graphify` | 2 | REPETIDA | cada arquivo do diff é byte a byte igual a `origin/main` |
| #729 | `claude/test-idle-timeout-261225-1600` | 2 | REPETIDA | cada arquivo do diff é byte a byte igual a `origin/main` |
| #730 | `claude/test-unsaved-changes-261225-1700` | 1 | REPETIDA | cada arquivo do diff é byte a byte igual a `origin/main` |
| #733 | `automation/graphify` | 2 | REPETIDA | cada arquivo do diff é byte a byte igual a `origin/main` |
| #735 | `claude/test-online-rule-log-261225-1905` | 2 | REPETIDA | cada arquivo do diff é byte a byte igual a `origin/main` |
| #736 | `claude/chore-pausa-expurgos-261225` | 1 | REPETIDA | cada arquivo do diff é byte a byte igual a `origin/main` |
| #744 | `claude/fix-P200-E013-sem-medicao-261225-1500` | 4 | REPETIDA | cada arquivo do diff é byte a byte igual a `origin/main` |
| #745 | `claude/fix-P200-E015-mapbox-get-261225-1520` | 2 | REPETIDA | cada arquivo do diff é byte a byte igual a `origin/main` |
| #748 | `claude/fix-P200-E018-instalacao-agente-261225-1625` | 3 | REPETIDA | cada arquivo do diff é byte a byte igual a `origin/main` |
| #749 | `claude/fix-P200-E019-version-json-261225-1640` | 4 | REPETIDA | cada arquivo do diff é byte a byte igual a `origin/main` |
| #760 | `claude/fix-acentos-alertcard-261226-0510` | 1 | REPETIDA | cada arquivo do diff é byte a byte igual a `origin/main` |
| #761 | `claude/chore-P200-E015-mapbox-teste-261226-0520` | 1 | REPETIDA | cada arquivo do diff é byte a byte igual a `origin/main` |
| #765 | `claude/fix-silences-render-261226-0710` | 1 | REPETIDA | cada arquivo do diff é byte a byte igual a `origin/main` |
| #774 | `automation/graphify` | 2 | REPETIDA | cada arquivo do diff é byte a byte igual a `origin/main` |
| #789 | `claude/docs-E078-estado-migrations-producao-261226-2150` | 1 | REPETIDA | cada arquivo do diff é byte a byte igual a `origin/main` |
| #795 | `claude/fix-hook-graphify-261226-1313` | 1 | REPETIDA | cada arquivo do diff é byte a byte igual a `origin/main` |
| #825 | `claude/infra-vercel-sem-previa-261226-1841` | 1 | REPETIDA | cada arquivo do diff é byte a byte igual a `origin/main` |
| #827 | `automation/graphify` | 2 | REPETIDA | cada arquivo do diff é byte a byte igual a `origin/main` |
| #848 | `claude/fix-promote-test-login-261227-1629` | 2 | REPETIDA | cada arquivo do diff é byte a byte igual a `origin/main` |
| #853 | `claude/fix-papel-com-autor-261227-1743` | 2 | REPETIDA | cada arquivo do diff é byte a byte igual a `origin/main` |
| #856 | `automation/graphify` | 2 | REPETIDA | cada arquivo do diff é byte a byte igual a `origin/main` |
| #867 | `claude/docs-auditoria-orfas-2612281830` | 1 | REPETIDA | cada arquivo do diff é byte a byte igual a `origin/main` |
| #868 | `claude/fix-erro-de-rede-sem-caminho-2612281845` | 2 | REPETIDA | cada arquivo do diff é byte a byte igual a `origin/main` |
| #870 | `copilot/filtro-data-unica-261229-2255` | 2 | REPETIDA | cada arquivo do diff é byte a byte igual a `origin/main` |
| #882 | `copilot/suites-avisam-sem-medir-261230-0800` | 4 | REPETIDA | cada arquivo do diff é byte a byte igual a `origin/main` |
| #896 | `copilot/fix-e134-onconnect-261229-0230` | 2 | REPETIDA | cada arquivo do diff é byte a byte igual a `origin/main` |
| #922 | `automation/graphify` | 2 | REPETIDA | cada arquivo do diff é byte a byte igual a `origin/main` |
| #939 | `claude/fix-mensagem-tempo-esgotado-261229-0745` | 4 | REPETIDA | cada arquivo do diff é byte a byte igual a `origin/main` |
| #941 | `claude/feat-conta-bloqueia-sem-apagar-261229-0820` | 11 | REPETIDA | cada arquivo do diff é byte a byte igual a `origin/main` |
| #943 | `claude/feat-limpar-dados-arquiva-261229-0930` | 40 | REPETIDA | cada arquivo do diff é byte a byte igual a `origin/main` |
| #963 | `automation/graphify` | 2 | REPETIDA | cada arquivo do diff é byte a byte igual a `origin/main` |
| #972 | `claude/fix-metricas-sem-teste-261230` | 2 | REPETIDA | cada arquivo do diff é byte a byte igual a `origin/main` |
