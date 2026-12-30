# GARIMPO — inventário de trabalho descartado do Visao_V2

Método: `~/projetos/_docs/ECOSSISTEMA-COORDENACAO/PLANO-MESTRE/GARIMPO.md`
Conferência: `garimpo_confere.py Visao_V2 <ramo>`. Data 2026-12-30.

Vereditos: **JUNTA** · **FALTA VOLTA** · **FALTA CONSERTO** · **REPETIDA** (provado já na main) · **NÃO VERIFICADO**.

## F1 — entregas fechadas sem juntar

748 PRs fechadas sem mergear depois de excluir Dependabot.
Método de prova: para cada arquivo do diff `origin/main...origin/<ramo>`, conferir se existe na main **e** é byte a byte igual.

| resultado                                      | quantas |
| ---------------------------------------------- | ------- |
| REPETIDA — todo o conteúdo já está na main     | 33      |
| NÃO VERIFICADO — tem arquivo diferente da main | 145     |
| ramo apagado no remoto                         | 564     |

### REPETIDA (33)

| item | ramo                                                      | arquivos conferidos | veredito | prova                                                    |
| ---- | --------------------------------------------------------- | ------------------- | -------- | -------------------------------------------------------- |
| G681 | `automation/graphify`                                     | 2                   | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G683 | `automation/graphify`                                     | 2                   | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G729 | `claude/test-idle-timeout-261225-1600`                    | 2                   | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G730 | `claude/test-unsaved-changes-261225-1700`                 | 1                   | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G733 | `automation/graphify`                                     | 2                   | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G735 | `claude/test-online-rule-log-261225-1905`                 | 2                   | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G736 | `claude/chore-pausa-expurgos-261225`                      | 1                   | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G744 | `claude/fix-P200-E013-sem-medicao-261225-1500`            | 4                   | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G745 | `claude/fix-P200-E015-mapbox-get-261225-1520`             | 2                   | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G748 | `claude/fix-P200-E018-instalacao-agente-261225-1625`      | 3                   | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G749 | `claude/fix-P200-E019-version-json-261225-1640`           | 4                   | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G760 | `claude/fix-acentos-alertcard-261226-0510`                | 1                   | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G761 | `claude/chore-P200-E015-mapbox-teste-261226-0520`         | 1                   | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G765 | `claude/fix-silences-render-261226-0710`                  | 1                   | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G774 | `automation/graphify`                                     | 2                   | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G789 | `claude/docs-E078-estado-migrations-producao-261226-2150` | 1                   | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G795 | `claude/fix-hook-graphify-261226-1313`                    | 1                   | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G825 | `claude/infra-vercel-sem-previa-261226-1841`              | 1                   | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G827 | `automation/graphify`                                     | 2                   | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G848 | `claude/fix-promote-test-login-261227-1629`               | 2                   | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G853 | `claude/fix-papel-com-autor-261227-1743`                  | 2                   | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G856 | `automation/graphify`                                     | 2                   | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G867 | `claude/docs-auditoria-orfas-2612281830`                  | 1                   | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G868 | `claude/fix-erro-de-rede-sem-caminho-2612281845`          | 2                   | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G870 | `copilot/filtro-data-unica-261229-2255`                   | 2                   | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G882 | `copilot/suites-avisam-sem-medir-261230-0800`             | 4                   | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G896 | `copilot/fix-e134-onconnect-261229-0230`                  | 2                   | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G922 | `automation/graphify`                                     | 2                   | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G939 | `claude/fix-mensagem-tempo-esgotado-261229-0745`          | 4                   | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G941 | `claude/feat-conta-bloqueia-sem-apagar-261229-0820`       | 11                  | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G943 | `claude/feat-limpar-dados-arquiva-261229-0930`            | 40                  | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G963 | `automation/graphify`                                     | 2                   | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |
| G972 | `claude/fix-metricas-sem-teste-261230`                    | 2                   | REPETIDA | todo arquivo do diff é byte a byte igual a `origin/main` |

### NÃO VERIFICADO — trabalho real fora da main, por tamanho

| item | ramo                                                     | arquivos diferentes da main | veredito       |
| ---- | -------------------------------------------------------- | --------------------------- | -------------- |
| G938 | `copilot/fix-csv-etapas-remarcadas-261229-1015`          | 80                          | NÃO VERIFICADO |
| G837 | `claude/chore-E082-E083-E191-E193-2612272240`            | 37                          | NÃO VERIFICADO |
| G829 | `claude/docs-E173-E175-verificadas-2612272100`           | 35                          | NÃO VERIFICADO |
| G768 | `claude/feat-P200-E039-mascarar-pii-261226-0730`         | 26                          | NÃO VERIFICADO |
| G815 | `claude/chore-E072-apaga-orfaos-painel-2612271700`       | 25                          | NÃO VERIFICADO |
| G794 | `claude/fix-prettier-main-261227-0030`                   | 20                          | NÃO VERIFICADO |
| G828 | `claude/chore-E172-any-e-strict-2612271850`              | 19                          | NÃO VERIFICADO |
| G820 | `claude/chore-E081-apaga-modulos-sem-uso-2612272350`     | 17                          | NÃO VERIFICADO |
| G888 | `copilot/e097-remove-seeds-ficticios-261230-1130`        | 12                          | NÃO VERIFICADO |
| G865 | `claude/feat-meus-dados-desligado-261228-1745`           | 10                          | NÃO VERIFICADO |
| G860 | `claude/feat-restaura-codigo-nao-ligado-2612281645`      | 10                          | NÃO VERIFICADO |
| G845 | `claude/fix-restaura-codigo-nao-ligado-261227-1558`      | 10                          | NÃO VERIFICADO |
| G822 | `claude/chore-E084-analytics-morto-2612271825`           | 10                          | NÃO VERIFICADO |
| G784 | `claude/feat-E035-rate-limit-banco-261226-1800`          | 10                          | NÃO VERIFICADO |
| G783 | `claude/chore-E041-auth-medicao-261226-1700`             | 10                          | NÃO VERIFICADO |
| G903 | `copilot/chore-e074-pecas-mortas-261229-0900`            | 9                           | NÃO VERIFICADO |
| G861 | `claude/fix-funcoes-conferidas-261228-1645`              | 9                           | NÃO VERIFICADO |
| G814 | `claude/fix-E056-token-telegram-servidor-2612271605`     | 9                           | NÃO VERIFICADO |
| G838 | `claude/docs-E032-E041-E043-E065-2612272350`             | 8                           | NÃO VERIFICADO |
| G797 | `claude/docs-E174-remove-guias-mortos-261227-0140`       | 8                           | NÃO VERIFICADO |
| G769 | `claude/feat-P200-E034-auth-ia-261226-0740`              | 8                           | NÃO VERIFICADO |
| G737 | `claude/docs-P200-E001-E002-261225-1220`                 | 8                           | NÃO VERIFICADO |
| G906 | `copilot/feat-e144-publica-camera-261229-1100`           | 7                           | NÃO VERIFICADO |
| G884 | `copilot/e081-modulos-mortos-261230-0930`                | 7                           | NÃO VERIFICADO |
| G791 | `claude/chore-P200-E080-deps-sem-uso-261226-2230`        | 7                           | NÃO VERIFICADO |
| G785 | `claude/feat-E037-destinatarios-servidor-261226-1900`    | 7                           | NÃO VERIFICADO |
| G945 | `claude/feat-camera-pessoa-arquivam-261229-1030`         | 6                           | NÃO VERIFICADO |
| G818 | `claude/chore-E047-limpa-rastro-lovable-2612272300`      | 6                           | NÃO VERIFICADO |
| G816 | `claude/fix-E052-avisos-sem-fingir-sucesso-2612272100`   | 6                           | NÃO VERIFICADO |
| G798 | `claude/docs-E175-guias-banco-261227-0200`               | 6                           | NÃO VERIFICADO |
| G758 | `claude/fix-P200-E007-guias-agentes-261225-2230`         | 6                           | NÃO VERIFICADO |
| G905 | `copilot/chore-e080-deps-mortas-261229-1000`             | 5                           | NÃO VERIFICADO |
| G859 | `claude/feat-convidar-pessoa-261228-1632`                | 5                           | NÃO VERIFICADO |
| G846 | `claude/fix-prettier-arquivos-herdados-2612271615`       | 5                           | NÃO VERIFICADO |
| G811 | `claude/feat-E185-rotas-por-area-2612270930`             | 5                           | NÃO VERIFICADO |
| G803 | `claude/docs-E180-guias-deploy-261227-0550`              | 5                           | NÃO VERIFICADO |
| G796 | `claude/chore-E173-remove-i18n-morto-261226-1700`        | 5                           | NÃO VERIFICADO |
| G780 | `claude/feat-E049-tira-google-lovable-261226-1400`       | 5                           | NÃO VERIFICADO |
| G776 | `claude/test-P200-E043-cobertura-app-261226-1000`        | 5                           | NÃO VERIFICADO |
| G770 | `claude/feat-P200-E029-mfa-admin-261226-0750`            | 5                           | NÃO VERIFICADO |
| G879 | `copilot/testes-reais-261230-0330`                       | 4                           | NÃO VERIFICADO |
| G864 | `claude/fix-dono-midia-e-regras-2612281800`              | 4                           | NÃO VERIFICADO |
| G850 | `claude/fix-main-verde-261227-1647`                      | 4                           | NÃO VERIFICADO |
| G830 | `claude/docs-E183-guias-teste-2612272215`                | 4                           | NÃO VERIFICADO |
| G824 | `claude/feat-E154-modelos-locais-2612271840`             | 4                           | NÃO VERIFICADO |
| G781 | `claude/feat-E047-vision-so-siliconflow-261226-1500`     | 4                           | NÃO VERIFICADO |
| G759 | `claude/fix-P200-E014-menu-metas-261225-2345`            | 4                           | NÃO VERIFICADO |
| G757 | `claude/fix-P200-E026-docs-261225-2200`                  | 4                           | NÃO VERIFICADO |
| G876 | `copilot/config-reconhecimento-ao-vivo-261230-0120`      | 3                           | NÃO VERIFICADO |
| G872 | `copilot/cartao-de-pessoa-nao-redesenha-261229-2330`     | 3                           | NÃO VERIFICADO |
| G842 | `claude/feat-alerta-mudanca-papel-2612271751`            | 3                           | NÃO VERIFICADO |
| G819 | `claude/chore-E049-login-google-removido-2612272330`     | 3                           | NÃO VERIFICADO |
| G817 | `claude/test-E038-permissao-ptz-testada-2612272200`      | 3                           | NÃO VERIFICADO |
| G810 | `claude/infra-fila-ci-261226-1550`                       | 3                           | NÃO VERIFICADO |
| G804 | `claude/docs-E181-guia-ci-261227-0600`                   | 3                           | NÃO VERIFICADO |
| G771 | `claude/feat-P200-E033-auth-unificado-261226-0800`       | 3                           | NÃO VERIFICADO |
| G756 | `claude/fix-P200-E025-alertmanager-261225-2100`          | 3                           | NÃO VERIFICADO |
| G926 | `copilot/chore-e104-neutraliza-espalhamento-261229-0505` | 2                           | NÃO VERIFICADO |
| G911 | `copilot/docs-e108-backup-medido-261229-1530`            | 2                           | NÃO VERIFICADO |
| G910 | `copilot/docs-e107-uso-real-261229-1500`                 | 2                           | NÃO VERIFICADO |
| G909 | `copilot/docs-e113-estabilidade-e2e-261229-1430`         | 2                           | NÃO VERIFICADO |
| G889 | `copilot/e188-guias-seguranca-261230-1200`               | 2                           | NÃO VERIFICADO |
| G886 | `copilot/e178-guias-ia-261230-1030`                      | 2                           | NÃO VERIFICADO |
| G880 | `copilot/e2e-estavel-261230-0430`                        | 2                           | NÃO VERIFICADO |
| G874 | `copilot/tempo-ate-primeira-imagem-261230-0010`          | 2                           | NÃO VERIFICADO |
| G869 | `copilot/dono-da-midia-261229-2240`                      | 2                           | NÃO VERIFICADO |
| G854 | `claude/fix-cliente-sem-renovacao-261227-1801`           | 2                           | NÃO VERIFICADO |
| G851 | `claude/fix-migrations-papel-limite-261227-1728`         | 2                           | NÃO VERIFICADO |
| G847 | `claude/fix-funcoes-nao-sobem-261227-1622`               | 2                           | NÃO VERIFICADO |
| G823 | `claude/feat-E091-faceapi-lazy-2612271820`               | 2                           | NÃO VERIFICADO |
| G821 | `claude/chore-E044-fecha-rbac-papeis-2612271820`         | 2                           | NÃO VERIFICADO |
| G812 | `claude/chore-E011-fecha-verificado-2612271550`          | 2                           | NÃO VERIFICADO |
| G808 | `claude/docs-E179-runbooks-armazenamento-2612270830`     | 2                           | NÃO VERIFICADO |
| G807 | `claude/fix-E184-inventario-semanal-2612270810`          | 2                           | NÃO VERIFICADO |
| G800 | `claude/docs-E176-guias-api-sdk-261227-0400`             | 2                           | NÃO VERIFICADO |
| G793 | `claude/fix-imagens-link-assinado-codigo-261226-1220`    | 2                           | NÃO VERIFICADO |
| G787 | `claude/fix-workspace-docs-261226-2115`                  | 2                           | NÃO VERIFICADO |
| G786 | `claude/fix-P200-E045a-domutils-override-261226-1100`    | 2                           | NÃO VERIFICADO |
| G779 | `claude/test-P200-E044-rbac-e2e-261226-1200`             | 2                           | NÃO VERIFICADO |
| G777 | `claude/fix-P200-E045a-domutils-override-261226-1100`    | 2                           | NÃO VERIFICADO |
| G775 | `claude/feat-P200-E050-apagar-gravacao-261226-0855`      | 2                           | NÃO VERIFICADO |
| G773 | `claude/feat-P200-E038-permissoes-finas-261226-0830`     | 2                           | NÃO VERIFICADO |
| G767 | `claude/feat-P200-E028-mfa-fatores-261226-0720`          | 2                           | NÃO VERIFICADO |
| G743 | `claude/fix-P200-E012-config-duplicada-261225-1450`      | 2                           | NÃO VERIFICADO |
| G740 | `claude/fix-P200-E009-teste-stream-261225-1235`          | 2                           | NÃO VERIFICADO |
| G727 | `claude/fix-slo-alvo-producao-261225-1300`               | 2                           | NÃO VERIFICADO |
| G966 | `copilot/infra-trava-deploy-edges-261230-1100`           | 1                           | NÃO VERIFICADO |
| G946 | `claude/feat-arquivar-registros-banco-261229-1135`       | 1                           | NÃO VERIFICADO |
| G944 | `claude/fix-fluxo-publicar-inicia-261229-1045`           | 1                           | NÃO VERIFICADO |
| G942 | `claude/feat-meu-perfil-dados-reais-261229-0900`         | 1                           | NÃO VERIFICADO |
| G940 | `claude/infra-trava-aprovador-publicar-261229-0800`      | 1                           | NÃO VERIFICADO |
| G908 | `copilot/fix-e044-rotas-minrole-261229-1400`             | 1                           | NÃO VERIFICADO |
| G907 | `copilot/chore-marca-e143-261229-0700`                   | 1                           | NÃO VERIFICADO |
| G904 | `copilot/fix-e079-cobertura-261229-0930`                 | 1                           | NÃO VERIFICADO |
| G901 | `copilot/fix-e073-contraste-261229-0730`                 | 1                           | NÃO VERIFICADO |
| G900 | `copilot/chore-marca-e143-261229-0700`                   | 1                           | NÃO VERIFICADO |
| G899 | `copilot/feat-e143-preview-path-261229-0500`             | 1                           | NÃO VERIFICADO |
| G898 | `copilot/chore-marca-e134-261229-0400`                   | 1                           | NÃO VERIFICADO |
| G895 | `copilot/fix-e135-lista-rostos-261230-1730`              | 1                           | NÃO VERIFICADO |
| G894 | `copilot/plano-marca-e133-e162-261230-1720`              | 1                           | NÃO VERIFICADO |
| G893 | `copilot/feat-e133-latencia-player-261230-1700`          | 1                           | NÃO VERIFICADO |
| G892 | `copilot/feat-e162-travamento-de-tela-261230-1630`       | 1                           | NÃO VERIFICADO |
| G890 | `copilot/e192-guia-desempenho-261230-1300`               | 1                           | NÃO VERIFICADO |
| G887 | `copilot/e189-guias-monitoramento-261230-1100`           | 1                           | NÃO VERIFICADO |
| G883 | `copilot/plano-marca-e114-e115-261230-0900`              | 1                           | NÃO VERIFICADO |
| G878 | `copilot/prova-etapas-3-261230-0300`                     | 1                           | NÃO VERIFICADO |
| G875 | `copilot/verificacoes-locais-corretas-261230-0040`       | 1                           | NÃO VERIFICADO |
| G873 | `copilot/prova-etapas-2-261229-2350`                     | 1                           | NÃO VERIFICADO |
| G871 | `copilot/prova-etapas-261229-2310`                       | 1                           | NÃO VERIFICADO |
| G866 | `claude/test-filtro-alertas-2612281820`                  | 1                           | NÃO VERIFICADO |
| G863 | `claude/chore-marca-etapas-provadas-2612281750`          | 1                           | NÃO VERIFICADO |
| G862 | `claude/feat-rotas-por-area-2612281655`                  | 1                           | NÃO VERIFICADO |
| G858 | `claude/feat-ia-por-camera-261227-1753`                  | 1                           | NÃO VERIFICADO |
| G852 | `claude/fix-painel-filtro-atencao-261227-1610`           | 1                           | NÃO VERIFICADO |
| G849 | `claude/fix-crons-por-jobname-2612271740`                | 1                           | NÃO VERIFICADO |
| G844 | `claude/fix-mapa-migrations-registro-2612271610`         | 1                           | NÃO VERIFICADO |
| G843 | `claude/fix-plano-csv-deslocado-2612271605`              | 1                           | NÃO VERIFICADO |
| G840 | `claude/fix-prettier-main-2612271535`                    | 1                           | NÃO VERIFICADO |
| G839 | `claude/ci-pr-sem-verificacao-repetida-261227-1250`      | 1                           | NÃO VERIFICADO |
| G813 | `claude/fix-E012-configuracoes-sem-duplicar-2612271555`  | 1                           | NÃO VERIFICADO |
| G806 | `claude/docs-E183-guias-de-teste-2612270800`             | 1                           | NÃO VERIFICADO |
| G805 | `claude/chore-plano-marca-e180-e181-261227-0750`         | 1                           | NÃO VERIFICADO |
| G802 | `claude/chore-plano-marca-e176-e177-261227-0540`         | 1                           | NÃO VERIFICADO |
| G792 | `claude/docs-P200-csv-etapas-261227-0010`                | 1                           | NÃO VERIFICADO |
| G788 | `claude/fix-migrations-versao-duplicada-261226-2130`     | 1                           | NÃO VERIFICADO |
| G782 | `claude/feat-E040-cors-origens-261226-1600`              | 1                           | NÃO VERIFICADO |
| G772 | `claude/feat-P200-E030-alerta-papel-261226-0810`         | 1                           | NÃO VERIFICADO |
| G766 | `claude/fix-P200-E032-csp-script-261226-0700`            | 1                           | NÃO VERIFICADO |
| G764 | `claude/docs-P200-E027-verificacao-onda1-261226-0620`    | 1                           | NÃO VERIFICADO |
| G763 | `claude/docs-P200-E006-endereco-oficial-261226-0600`     | 1                           | NÃO VERIFICADO |
| G762 | `claude/chore-P200-csv-onda1-261226-0540`                | 1                           | NÃO VERIFICADO |
| G755 | `claude/fix-P200-E024-precos-261225-2000`                | 1                           | NÃO VERIFICADO |
| G754 | `claude/fix-P200-E023-arcface-banner-261225-1930`        | 1                           | NÃO VERIFICADO |
| G753 | `claude/fix-P200-E022-rate-limiter-261225-1900`          | 1                           | NÃO VERIFICADO |
| G752 | `claude/fix-P200-E021-relatorio-contagem-261225-1830`    | 1                           | NÃO VERIFICADO |
| G751 | `claude/chore-P200-csv-E010-E020-261225-1800`            | 1                           | NÃO VERIFICADO |
| G750 | `claude/fix-P200-E020-server-video-261225-1745`          | 1                           | NÃO VERIFICADO |
| G747 | `claude/fix-P200-E017-miniatura-assinada-261225-1610`    | 1                           | NÃO VERIFICADO |
| G746 | `claude/fix-P200-E016-heatmap-centro-261225-1540`        | 1                           | NÃO VERIFICADO |
| G742 | `claude/fix-P200-E010-confianca-epi-261225-1400`         | 1                           | NÃO VERIFICADO |
| G739 | `claude/fix-P200-E008-teste-canal-261225-1430`           | 1                           | NÃO VERIFICADO |
| G732 | `claude/test-alarm-treatment-261225-1845`                | 1                           | NÃO VERIFICADO |
| G731 | `claude/test-panic-button-261225-1800`                   | 1                           | NÃO VERIFICADO |
| G728 | `claude/fix-dominio-morto-k8s-doc-261225-1500`           | 1                           | NÃO VERIFICADO |
| G713 | `claude/fix-timeout-workflows-release-261224-0210`       | 1                           | NÃO VERIFICADO |

### ramo apagado no remoto

564 PRs cujo ramo não existe mais no remoto. O conteúdo continua recuperável de
três fontes, todas intactas: a main, as worktrees locais e o object store do Git
(desde 30/12 `gc --prune`, `prune`, `worktree prune`, `reflog expire` e `stash drop` estão PROIBIDOS).
A conclusão dessas depende de varrer o object store — etapa seguinte.

## F2 — worktrees locais

155 worktrees auditadas somando dois critérios: `git rev-list --count origin/main..HEAD` e
conferência byte a byte de cada arquivo contra `origin/main`. Bruto em `~/projetos/_tmp/copilot/wt2.txt`.

| item | worktree                                                 | veredito       | prova                                                                                                                                                                                                                                  |
| ---- | -------------------------------------------------------- | -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-W1 | `arquivar-1b`                                            | REPETIDA       | HEAD com **0** arquivos de diferença da main. Os 9 arquivos marcados como "não commitados" são byte a byte iguais à main. O comportamento está presente: `cameras!inner(archived_at)` nas 4 edges e `nvrs` em `ARQUIVAVEIS`. Removida. |
| G-W2 | `medida-limite`                                          | JUNTA          | `src/__tests__/medida-limite.test.tsx` existia só como não rastreado. Virou PR #979 (`47842bc71`), 13 testes passando. Removida.                                                                                                       |
| G-W3 | `laco2613`                                               | REPETIDA       | único diff: `Bot�o` → `Botão`, acento corrompido. Patch em `salva-wt/`. Removida.                                                                                                                                                      |
| G-W4 | `e185`, `laco2627`                                       | REPETIDA       | só artefatos: `.impeccable/` e `playwright-report/`. Removidas.                                                                                                                                                                        |
| G-W5 | 8 worktrees `plano/p785/e011/plano4/e179/e180/e181/e183` | NÃO VERIFICADO | ~285 arquivos sujos cada com o mesmo padrão (workflows, `.env*`, `.claude/settings.json`): provável snapshot antigo. Patches salvos em `salva-wt/`.                                                                                    |
| G-W6 | as ~137 restantes                                        | NÃO VERIFICADO | diff > 0 vs main; conferência byte a byte pendente. Lista em `wt2.txt`.                                                                                                                                                                |

## F3 — arquivos apagados na história e ausentes hoje

Fonte: `git log origin/main --diff-filter=D` menos `git ls-tree -r origin/main`. Total **316**.

| faixa                                    | quantos | veredito | prova                                                                           |
| ---------------------------------------- | ------- | -------- | ------------------------------------------------------------------------------- |
| apagados por commit explícito de limpeza | 316     | REPETIDA | Ver abaixo: todos saem de commits cujo assunto é remover código sem importador. |

### Prova por commit

| commit      | data       | assunto                                                                                               | o que apagou                                                          | veredito                                                                                                                                       |
| ----------- | ---------- | ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `d63ffbd9b` | 2026-12-10 | chore(limpeza): remove 24 componentes mortos soltos na raiz (**n-247**, #520)                         | Dashboard, AlertDetail, Gauge, PersonCard, NotificationSettings, etc. | REPETIDA — remoção deliberada e registrada                                                                                                     |
| `501b9f896` | 2026-12-09 | chore(limpeza): remove 27 componentes mortos **sem importador real** (**n-247**, #507)                | Timeline, DetectionOverlay, ImageAnalysis, Divider, etc.              | REPETIDA — remoção deliberada e registrada                                                                                                     |
| `6e0bea598` | 2026-12-27 | chore(limpeza): remover órfãos, configs mortas e relatórios falsos (**E082, E083, E191, E193**, #837) | NotificationConfig, TelegramConfig e afins                            | REPETIDA — remoção deliberada e registrada                                                                                                     |
| `84c9be39c` | 2026-12-07 | fix(dados): remove todas as câmeras fictícias (#388)                                                  | a migration `20261204200000_limpa_cameras_semeadas`                   | REPETIDA — **nunca entrou em produção**: a sucessora `20261205132000_limpa_cameras_ficticias_completo.sql:3` declara isso e corrige o critério |
| `37b1b7bd6` | 2026-12-28 | chore(seeds): apaga seeds fictícios e scripts avulsos que nada chama (**E097**, #888)                 | os 6 `supabase/seed*.sql`                                             | REPETIDA — dado fictício, não funcionalidade                                                                                                   |

### Ainda NÃO VERIFICADO em F3

| item                                                                                                                   | veredito       | o que falta                                                                                    |
| ---------------------------------------------------------------------------------------------------------------------- | -------------- | ---------------------------------------------------------------------------------------------- |
| `supabase/functions/fleet-health`, `check-ip`, `migrate-helper`, `_shared/portability.ts`, `_shared/error-handling.ts` | NÃO VERIFICADO | Provar que nada os chama e que não eram funcionalidade viva em produção.                       |
| 53 `src/hooks`, 20 `src/stores`, 20 `src/constants`                                                                    | NÃO VERIFICADO | Separar, item a item, o que foi removido **com substituto** do que era funcionalidade perdida. |

## Fontes

| fonte                           | estado                                                       |
| ------------------------------- | ------------------------------------------------------------ |
| F1 entregas fechadas sem juntar | feito — 748 classificadas, 33 provadas repetidas             |
| F2 worktrees locais             | feito — 155 auditadas, 5 removidas com prova                 |
| F3 arquivos apagados            | feito — 316 classificados, 5 commits de origem identificados |
| F4 ramos locais                 | pendente — 288 locais e 208 remotos fora da main             |
| F5 stash                        | pendente                                                     |
| F6 reflog                       | consultável — `reflog expire` proibido, histórico intacto    |

## F3 — lista completa dos 316 arquivos apagados

Cada linha cita o arquivo e o commit que o apagou; o commit é a prova e pode ser lido com `git show <hash> -- <arquivo>`.

| arquivo                                                         | commit       | assunto                                                                | veredito |
| --------------------------------------------------------------- | ------------ | ---------------------------------------------------------------------- | -------- |
| `src/components/AccessDenied.tsx`                               | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/components/AlertDetail.tsx`                                | `d63ffbd9b`  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (# | REPETIDA |
| `src/components/AlertNotification.tsx`                          | `501b9f896`  | chore(limpeza): remove 27 componentes mortos sem importador real (n-24 | REPETIDA |
| `src/components/AuthCallback.tsx`                               | `d63ffbd9b`  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (# | REPETIDA |
| `src/components/CameraGrid.tsx`                                 | `d63ffbd9b`  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (# | REPETIDA |
| `src/components/Dashboard.tsx`                                  | `d63ffbd9b`  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (# | REPETIDA |
| `src/components/DataTable.tsx`                                  | `d63ffbd9b`  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (# | REPETIDA |
| `src/components/DateRangePicker.tsx`                            | `501b9f896`  | chore(limpeza): remove 27 componentes mortos sem importador real (n-24 | REPETIDA |
| `src/components/DetectionOverlay.tsx`                           | `501b9f896`  | chore(limpeza): remove 27 componentes mortos sem importador real (n-24 | REPETIDA |
| `src/components/Divider.tsx`                                    | `501b9f896`  | chore(limpeza): remove 27 componentes mortos sem importador real (n-24 | REPETIDA |
| `src/components/Dock.tsx`                                       | `501b9f896`  | chore(limpeza): remove 27 componentes mortos sem importador real (n-24 | REPETIDA |
| `src/components/ErrorFallback.tsx`                              | `501b9f896`  | chore(limpeza): remove 27 componentes mortos sem importador real (n-24 | REPETIDA |
| `src/components/ErrorState.tsx`                                 | `501b9f896`  | chore(limpeza): remove 27 componentes mortos sem importador real (n-24 | REPETIDA |
| `src/components/FloatingAction.tsx`                             | `501b9f896`  | chore(limpeza): remove 27 componentes mortos sem importador real (n-24 | REPETIDA |
| `src/components/FocusTrap.tsx`                                  | `d63ffbd9b`  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (# | REPETIDA |
| `src/components/Gauge.tsx`                                      | `d63ffbd9b`  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (# | REPETIDA |
| `src/components/Head.tsx`                                       | `501b9f896`  | chore(limpeza): remove 27 componentes mortos sem importador real (n-24 | REPETIDA |
| `src/components/ImageAnalysis.tsx`                              | `501b9f896`  | chore(limpeza): remove 27 componentes mortos sem importador real (n-24 | REPETIDA |
| `src/components/KeyboardShortcuts.tsx`                          | `501b9f896`  | chore(limpeza): remove 27 componentes mortos sem importador real (n-24 | REPETIDA |
| `src/components/LazyComponent.tsx`                              | `d63ffbd9b`  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (# | REPETIDA |
| `src/components/LazyImage.tsx`                                  | `501b9f896`  | chore(limpeza): remove 27 componentes mortos sem importador real (n-24 | REPETIDA |
| `src/components/LazyLoad.tsx`                                   | `501b9f896`  | chore(limpeza): remove 27 componentes mortos sem importador real (n-24 | REPETIDA |
| `src/components/LoadingOverlay.tsx`                             | `501b9f896`  | chore(limpeza): remove 27 componentes mortos sem importador real (n-24 | REPETIDA |
| `src/components/Meta.tsx`                                       | `501b9f896`  | chore(limpeza): remove 27 componentes mortos sem importador real (n-24 | REPETIDA |
| `src/components/NavLink.tsx`                                    | `d63ffbd9b`  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (# | REPETIDA |
| `src/components/NotificationConfig.tsx`                         | `6e0bea598`  | chore(limpeza): remover orfaos, configs mortas e relatorios falsos (E0 | REPETIDA |
| `src/components/NotificationSettings.tsx`                       | `d63ffbd9b`  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (# | REPETIDA |
| `src/components/OAuthButtons.tsx`                               | `766a7039a`  | feat(auth): remove o botao do Google e a dependencia da Lovable (E049) | REPETIDA |
| `src/components/PageHeader.tsx`                                 | `501b9f896`  | chore(limpeza): remove 27 componentes mortos sem importador real (n-24 | REPETIDA |
| `src/components/Pagination.tsx`                                 | `d63ffbd9b`  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (# | REPETIDA |
| `src/components/PersonCard.tsx`                                 | `d63ffbd9b`  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (# | REPETIDA |
| `src/components/PersonForm.tsx`                                 | `d63ffbd9b`  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (# | REPETIDA |
| `src/components/PrefetchLink.tsx`                               | `d63ffbd9b`  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (# | REPETIDA |
| `src/components/RecognitionLogs.tsx`                            | `d63ffbd9b`  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (# | REPETIDA |
| `src/components/RuleCard.tsx`                                   | `d63ffbd9b`  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (# | REPETIDA |
| `src/components/RuleEditor.tsx`                                 | `b2a80fee7`  | feat: historico de acoes das regras, clipes offline e retencao por cam | REPETIDA |
| `src/components/SectionErrorBoundary.tsx`                       | `d63ffbd9b`  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (# | REPETIDA |
| `src/components/SecuritySettings.tsx`                           | `d63ffbd9b`  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (# | REPETIDA |
| `src/components/SeverityBadge.tsx`                              | `501b9f896`  | chore(limpeza): remove 27 componentes mortos sem importador real (n-24 | REPETIDA |
| `src/components/Spotlight.tsx`                                  | `d63ffbd9b`  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (# | REPETIDA |
| `src/components/StatusBadge.tsx`                                | `e7fad1030`  | chore(ui): remove 13 componentes sem importador (E076) (#916)          | REPETIDA |
| `src/components/TableSkeleton.tsx`                              | `e7fad1030`  | chore(ui): remove 13 componentes sem importador (E076) (#916)          | REPETIDA |
| `src/components/TelegramConfig.tsx`                             | `d63ffbd9b`  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (# | REPETIDA |
| `src/components/TelegramSettings.tsx`                           | `d63ffbd9b`  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (# | REPETIDA |
| `src/components/Timeline.tsx`                                   | `501b9f896`  | chore(limpeza): remove 27 componentes mortos sem importador real (n-24 | REPETIDA |
| `src/components/Tooltip.tsx`                                    | `e7fad1030`  | chore(ui): remove 13 componentes sem importador (E076) (#916)          | REPETIDA |
| `src/components/Tour.tsx`                                       | `501b9f896`  | chore(limpeza): remove 27 componentes mortos sem importador real (n-24 | REPETIDA |
| `src/components/TourHighlight.tsx`                              | `d63ffbd9b`  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (# | REPETIDA |
| `src/components/VideoPlayer.tsx`                                | `185e21f6f7` | fix(dashboard): modal de câmera para de mostrar vídeo e eventos fals   | REPETIDA |
| `src/components/VisuallyHidden.tsx`                             | `d63ffbd9b`  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (# | REPETIDA |
| `src/components/__tests__/LazyLoad.test.tsx`                    | `501b9f896`  | chore(limpeza): remove 27 componentes mortos sem importador real (n-24 | REPETIDA |
| `src/components/cameras/EnhancedCameraGrid.stories.tsx`         | `4397ff2a6`  | chore(repo): remove o Storybook e o workflow que finge publicar no Chr | REPETIDA |
| `src/components/common/DataCard.tsx`                            | `501b9f896`  | chore(limpeza): remove 27 componentes mortos sem importador real (n-24 | REPETIDA |
| `src/components/common/Divider.tsx`                             | `501b9f896`  | chore(limpeza): remove 27 componentes mortos sem importador real (n-24 | REPETIDA |
| `src/components/common/ErrorState.tsx`                          | `501b9f896`  | chore(limpeza): remove 27 componentes mortos sem importador real (n-24 | REPETIDA |
| `src/components/common/Heading.tsx`                             | `501b9f896`  | chore(limpeza): remove 27 componentes mortos sem importador real (n-24 | REPETIDA |
| `src/components/common/PageHeader.tsx`                          | `501b9f896`  | chore(limpeza): remove 27 componentes mortos sem importador real (n-24 | REPETIDA |
| `src/components/common/Text.tsx`                                | `501b9f896`  | chore(limpeza): remove 27 componentes mortos sem importador real (n-24 | REPETIDA |
| `src/components/dashboard/DashboardSkeleton.tsx`                | `605e6f5ef`  | chore(dashboard): apagar painel antigo e widgets que nenhuma tela usa  | REPETIDA |
| `src/components/dashboard/DashboardStats.tsx`                   | `605e6f5ef`  | chore(dashboard): apagar painel antigo e widgets que nenhuma tela usa  | REPETIDA |
| `src/components/dashboard/index.ts`                             | `93ba1bfc8`  | chore(limpeza): apagar 3 modulos e 9 indices sem importador (E081) (#8 | REPETIDA |
| `src/components/notifications/notificationHelpers.ts`           | `6e0bea5981` | chore(limpeza): remover orfaos, configs mortas e relatorios falsos (E0 | REPETIDA |
| `src/components/rule-editor/ConditionsSection.tsx`              | `b2a80fee79` | feat: historico de acoes das regras, clipes offline e retencao por cam | REPETIDA |
| `src/components/rule-editor/RuleEditorConstants.ts`             | `b2a80fee79` | feat: historico de acoes das regras, clipes offline e retencao por cam | REPETIDA |
| `src/components/rule-editor/ScheduleSection.tsx`                | `b2a80fee79` | feat: historico de acoes das regras, clipes offline e retencao por cam | REPETIDA |
| `src/components/security/DataExportCard.tsx`                    | `d81a7fac6`  | feat(perfil): cópia dos dados deixa de sair pela tela (#865)           | REPETIDA |
| `src/components/settings/NotificationSettingsPanel.stories.tsx` | `4397ff2a6`  | chore(repo): remove o Storybook e o workflow que finge publicar no Chr | REPETIDA |
| `src/components/settings/index.ts`                              | `93ba1bfc8`  | chore(limpeza): apagar 3 modulos e 9 indices sem importador (E081) (#8 | REPETIDA |
| `src/components/sidebar/config/index.ts`                        | `93ba1bfc8`  | chore(limpeza): apagar 3 modulos e 9 indices sem importador (E081) (#8 | REPETIDA |
| `src/components/sidebar/hooks/index.ts`                         | `93ba1bfc84` | chore(limpeza): apagar 3 modulos e 9 indices sem importador (E081) (#8 | REPETIDA |
| `src/components/sidebar/index.ts`                               | `93ba1bfc8`  | chore(limpeza): apagar 3 modulos e 9 indices sem importador (E081) (#8 | REPETIDA |
| `src/components/skeleton/SkeletonLoader.tsx`                    | `6e0bea598`  | chore(limpeza): remover orfaos, configs mortas e relatorios falsos (E0 | REPETIDA |
| `src/components/skeleton/index.ts`                              | `6e0bea598`  | chore(limpeza): remover orfaos, configs mortas e relatorios falsos (E0 | REPETIDA |
| `src/components/skeletons/TabsSkeleton.tsx`                     | `501b9f896`  | chore(limpeza): remove 27 componentes mortos sem importador real (n-24 | REPETIDA |
| `src/components/switch/Switch.tsx`                              | `6e0bea598`  | chore(limpeza): remover orfaos, configs mortas e relatorios falsos (E0 | REPETIDA |
| `src/components/switch/index.ts`                                | `6e0bea598`  | chore(limpeza): remover orfaos, configs mortas e relatorios falsos (E0 | REPETIDA |
| `src/components/tabs/Tabs.tsx`                                  | `6e0bea5981` | chore(limpeza): remover orfaos, configs mortas e relatorios falsos (E0 | REPETIDA |
| `src/components/tabs/index.ts`                                  | `6e0bea5981` | chore(limpeza): remover orfaos, configs mortas e relatorios falsos (E0 | REPETIDA |
| `src/components/textarea/TextArea.tsx`                          | `6e0bea5981` | chore(limpeza): remover orfaos, configs mortas e relatorios falsos (E0 | REPETIDA |
| `src/components/textarea/index.ts`                              | `6e0bea5981` | chore(limpeza): remover orfaos, configs mortas e relatorios falsos (E0 | REPETIDA |
| `src/components/thumbnail/index.ts`                             | `6e0bea598`  | chore(limpeza): remover orfaos, configs mortas e relatorios falsos (E0 | REPETIDA |
| `src/components/timeago/TimeAgo.tsx`                            | `6e0bea598`  | chore(limpeza): remover orfaos, configs mortas e relatorios falsos (E0 | REPETIDA |
| `src/components/timeago/index.ts`                               | `6e0bea598`  | chore(limpeza): remover orfaos, configs mortas e relatorios falsos (E0 | REPETIDA |
| `src/components/tooltip/Tooltip.tsx`                            | `6e0bea5981` | chore(limpeza): remover orfaos, configs mortas e relatorios falsos (E0 | REPETIDA |
| `src/components/tooltip/index.ts`                               | `6e0bea5981` | chore(limpeza): remover orfaos, configs mortas e relatorios falsos (E0 | REPETIDA |
| `src/components/ui/AnimatedTransition.tsx`                      | `d63ffbd9b`  | chore(limpeza): remove 24 componentes mortos soltos na raiz (n-247) (# | REPETIDA |
| `src/components/ui/BottomSheet.tsx`                             | `e7fad1030`  | chore(ui): remove 13 componentes sem importador (E076) (#916)          | REPETIDA |
| `src/components/ui/CameraFocusMode.tsx`                         | `9e9bc7fd9`  | chore(limpeza): remove 10 componentes mortos de src/components/ui (n-2 | REPETIDA |
| `src/components/ui/DataTable.tsx`                               | `9e9bc7fd9`  | chore(limpeza): remove 10 componentes mortos de src/components/ui (n-2 | REPETIDA |
| `src/components/ui/EventTimeline.tsx`                           | `e7fad1030`  | chore(ui): remove 13 componentes sem importador (E076) (#916)          | REPETIDA |
| `src/components/ui/LoadingSpinner.tsx`                          | `e7fad1030`  | chore(ui): remove 13 componentes sem importador (E076) (#916)          | REPETIDA |
| `src/components/ui/ModalProvider.tsx`                           | `9e9bc7fd9`  | chore(limpeza): remove 10 componentes mortos de src/components/ui (n-2 | REPETIDA |
| `src/components/ui/MotionComponents.tsx`                        | `9e9bc7fd9`  | chore(limpeza): remove 10 componentes mortos de src/components/ui (n-2 | REPETIDA |
| `src/components/ui/NotificationCenter.tsx`                      | `e7fad1030`  | chore(ui): remove 13 componentes sem importador (E076) (#916)          | REPETIDA |
| `src/components/ui/Notifications.tsx`                           | `e7fad1030`  | chore(ui): remove 13 componentes sem importador (E076) (#916)          | REPETIDA |
| `src/components/ui/SearchInput.tsx`                             | `e7fad1030`  | chore(ui): remove 13 componentes sem importador (E076) (#916)          | REPETIDA |
| `src/components/ui/StepIndicator.tsx`                           | `501b9f896`  | chore(limpeza): remove 27 componentes mortos sem importador real (n-24 | REPETIDA |
| `src/components/ui/aspect-ratio.tsx`                            | `521a6a473`  | chore(limpeza): remove 4 primitivos shadcn mortos e 5 deps npm orfas ( | REPETIDA |
| `src/components/ui/bottom-sheet/ActionSheet.tsx`                | `e7fad1030`  | chore(ui): remove 13 componentes sem importador (E076) (#916)          | REPETIDA |
| `src/components/ui/bottom-sheet/FilterBottomSheet.tsx`          | `e7fad1030`  | chore(ui): remove 13 componentes sem importador (E076) (#916)          | REPETIDA |
| `src/components/ui/breadcrumb.tsx`                              | `73ccec82a`  | chore(ui): apaga 5 pecas de modelo sem uso e 2 dependencias (E074) (#9 | REPETIDA |
| `src/components/ui/camera-focus/CameraFocusControls.tsx`        | `9e9bc7fd98` | chore(limpeza): remove 10 componentes mortos de src/components/ui (n-2 | REPETIDA |
| `src/components/ui/carousel.tsx`                                | `73ccec82a`  | chore(ui): apaga 5 pecas de modelo sem uso e 2 dependencias (E074) (#9 | REPETIDA |
| `src/components/ui/chart.tsx`                                   | `521a6a473`  | chore(limpeza): remove 4 primitivos shadcn mortos e 5 deps npm orfas ( | REPETIDA |
| `src/components/ui/combobox.tsx`                                | `9e9bc7fd9`  | chore(limpeza): remove 10 componentes mortos de src/components/ui (n-2 | REPETIDA |
| `src/components/ui/context-menu.tsx`                            | `9e9bc7fd9`  | chore(limpeza): remove 10 componentes mortos de src/components/ui (n-2 | REPETIDA |
| `src/components/ui/drawer.tsx`                                  | `73ccec82a`  | chore(ui): apaga 5 pecas de modelo sem uso e 2 dependencias (E074) (#9 | REPETIDA |
| `src/components/ui/form.tsx`                                    | `521a6a473`  | chore(limpeza): remove 4 primitivos shadcn mortos e 5 deps npm orfas ( | REPETIDA |
| `src/components/ui/hover-card.tsx`                              | `9e9bc7fd9`  | chore(limpeza): remove 10 componentes mortos de src/components/ui (n-2 | REPETIDA |
| `src/components/ui/index.ts`                                    | `93ba1bfc8`  | chore(limpeza): apagar 3 modulos e 9 indices sem importador (E081) (#8 | REPETIDA |
| `src/components/ui/input-otp.tsx`                               | `9e9bc7fd9`  | chore(limpeza): remove 10 componentes mortos de src/components/ui (n-2 | REPETIDA |
| `src/components/ui/menubar.tsx`                                 | `521a6a473`  | chore(limpeza): remove 4 primitivos shadcn mortos e 5 deps npm orfas ( | REPETIDA |
| `src/components/ui/mobile/useSwipe.ts`                          | `e7fad10304` | chore(ui): remove 13 componentes sem importador (E076) (#916)          | REPETIDA |
| `src/components/ui/navigation-menu.tsx`                         | `9e9bc7fd9`  | chore(limpeza): remove 10 componentes mortos de src/components/ui (n-2 | REPETIDA |
| `src/components/ui/notifications/NotificationCenter.tsx`        | `e7fad1030`  | chore(ui): remove 13 componentes sem importador (E076) (#916)          | REPETIDA |
| `src/components/ui/pagination.tsx`                              | `73ccec82a`  | chore(ui): apaga 5 pecas de modelo sem uso e 2 dependencias (E074) (#9 | REPETIDA |
| `src/components/ui/sidebar.tsx`                                 | `73ccec82a`  | chore(ui): apaga 5 pecas de modelo sem uso e 2 dependencias (E074) (#9 | REPETIDA |
| `src/components/widgets/ActivityFeedWidget.stories.tsx`         | `4397ff2a6`  | chore(repo): remove o Storybook e o workflow que finge publicar no Chr | REPETIDA |
| `src/components/widgets/AlertsChartWidget.stories.tsx`          | `4397ff2a6`  | chore(repo): remove o Storybook e o workflow que finge publicar no Chr | REPETIDA |
| `src/components/widgets/AlertsListWidget.stories.tsx`           | `4397ff2a6`  | chore(repo): remove o Storybook e o workflow que finge publicar no Chr | REPETIDA |
| `src/components/widgets/CameraMapWidget.stories.tsx`            | `4397ff2a6`  | chore(repo): remove o Storybook e o workflow que finge publicar no Chr | REPETIDA |
| `src/components/widgets/CamerasGridWidget.stories.tsx`          | `4397ff2a6`  | chore(repo): remove o Storybook e o workflow que finge publicar no Chr | REPETIDA |
| `src/components/widgets/EnhancedWidgetCatalog.stories.tsx`      | `605e6f5ef`  | chore(dashboard): apagar painel antigo e widgets que nenhuma tela usa  | REPETIDA |
| `src/components/widgets/EnhancedWidgetCatalog.tsx`              | `605e6f5ef`  | chore(dashboard): apagar painel antigo e widgets que nenhuma tela usa  | REPETIDA |
| `src/components/widgets/EnhancedWidgetWrapper.tsx`              | `605e6f5ef`  | chore(dashboard): apagar painel antigo e widgets que nenhuma tela usa  | REPETIDA |
| `src/components/widgets/EnhancedWidgets.stories.tsx`            | `605e6f5ef`  | chore(dashboard): apagar painel antigo e widgets que nenhuma tela usa  | REPETIDA |
| `src/components/widgets/EnhancedWidgets.tsx`                    | `605e6f5ef`  | chore(dashboard): apagar painel antigo e widgets que nenhuma tela usa  | REPETIDA |
| `src/components/widgets/MiniChart.tsx`                          | `605e6f5ef`  | chore(dashboard): apagar painel antigo e widgets que nenhuma tela usa  | REPETIDA |
| `src/components/widgets/PeopleCountWidget.stories.tsx`          | `4397ff2a6`  | chore(repo): remove o Storybook e o workflow que finge publicar no Chr | REPETIDA |
| `src/components/widgets/QuickActionsWidget.stories.tsx`         | `4397ff2a6`  | chore(repo): remove o Storybook e o workflow que finge publicar no Chr | REPETIDA |
| `src/components/widgets/StatCard.tsx`                           | `605e6f5ef`  | chore(dashboard): apagar painel antigo e widgets que nenhuma tela usa  | REPETIDA |
| `src/components/widgets/StatsWidget.stories.tsx`                | `4397ff2a6`  | chore(repo): remove o Storybook e o workflow que finge publicar no Chr | REPETIDA |
| `src/components/widgets/SystemHealthWidget.stories.tsx`         | `4397ff2a6`  | chore(repo): remove o Storybook e o workflow que finge publicar no Chr | REPETIDA |
| `src/components/widgets/WidgetCatalog.stories.tsx`              | `4397ff2a6`  | chore(repo): remove o Storybook e o workflow que finge publicar no Chr | REPETIDA |
| `src/components/widgets/WidgetRenderer.stories.tsx`             | `4397ff2a6`  | chore(repo): remove o Storybook e o workflow que finge publicar no Chr | REPETIDA |
| `src/components/widgets/WidgetWrapper.stories.tsx`              | `4397ff2a6`  | chore(repo): remove o Storybook e o workflow que finge publicar no Chr | REPETIDA |
| `src/components/widgets/index.ts`                               | `93ba1bfc8`  | chore(limpeza): apagar 3 modulos e 9 indices sem importador (E081) (#8 | REPETIDA |
| `src/config/api.ts`                                             | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/config/env.ts`                                             | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/config/features.ts`                                        | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/config/index.ts`                                           | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/config/ipWhitelist.ts`                                     | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/config/lazyRoutes.ts`                                      | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/config/locale.ts`                                          | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/config/routes.ts`                                          | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/config/sentry.ts`                                          | `daeb0ca719` | chore(deps): remover @sentry/react e @sentry/tracing (nunca inicializa | REPETIDA |
| `src/config/supabase.ts`                                        | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/config/theme.ts`                                           | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/constants/animations.ts`                                   | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/constants/api.ts`                                          | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/constants/breakpoints.ts`                                  | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/constants/colors.ts`                                       | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/constants/endpoints.ts`                                    | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/constants/errors.ts`                                       | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/constants/events.ts`                                       | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/constants/features.ts`                                     | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/constants/index.ts`                                        | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/constants/keybindings.ts`                                  | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/constants/keys.ts`                                         | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/constants/messages.ts`                                     | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/constants/permissions.ts`                                  | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/constants/regex.ts`                                        | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/constants/roles.ts`                                        | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/constants/routes.ts`                                       | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/constants/status.ts`                                       | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/constants/transitions.ts`                                  | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/constants/validation.ts`                                   | `603ed8d5c`  | chore(limpeza): remove src/constants/validation.ts morto, fecha n-312  | REPETIDA |
| `src/constants/zIndex.ts`                                       | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/contexts/AnalyticsContext.tsx`                             | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/contexts/CameraContext.tsx`                                | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/contexts/SettingsContext.tsx`                              | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/contexts/UserContext.tsx`                                  | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/contexts/a11y/components.tsx`                              | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/contexts/a11y/hooks.tsx`                                   | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/contexts/a11y/styles.ts`                                   | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/contexts/accessibility.tsx`                                | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/contexts/index.tsx`                                        | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/data/index.ts`                                             | `93ba1bfc8`  | chore(limpeza): apagar 3 modulos e 9 indices sem importador (E081) (#8 | REPETIDA |
| `src/data/mockData.ts`                                          | `b2a80fee7`  | feat: historico de acoes das regras, clipes offline e retencao por cam | REPETIDA |
| `src/data/mockRules.ts`                                         | `b2a80fee7`  | feat: historico de acoes das regras, clipes offline e retencao por cam | REPETIDA |
| `src/hooks/__tests__/useFaceRecognition.test.ts`                | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/index.ts`                                            | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/use-mobile.tsx`                                      | `73ccec82a`  | chore(ui): apaga 5 pecas de modelo sem uso e 2 dependencias (E074) (#9 | REPETIDA |
| `src/hooks/useAnalysisStream.ts`                                | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useAnalytics.ts`                                     | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useAsync.ts`                                         | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useCamera.ts`                                        | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useCameraStreamUrl.ts`                               | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useClickAway.ts`                                     | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useClipboard.ts`                                     | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useCopyToClipboard.ts`                               | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useCountdown.ts`                                     | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useDebounce.ts`                                      | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useDisclosure.ts`                                    | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useEventListener.ts`                                 | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useFaceRecognition.ts`                               | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useFilter.ts`                                        | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useFleetHealthEndpoint.ts`                           | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useFocus.ts`                                         | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useForm.ts`                                          | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useFullscreen.ts`                                    | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useHover.ts`                                         | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useInfiniteScroll.ts`                                | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useInterval.ts`                                      | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useKeyboardShortcut.ts`                              | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useKeyboardShortcuts.ts`                             | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useLatest.ts`                                        | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useLocalStorage.ts`                                  | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useLockBodyScroll.ts`                                | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useLongPress.ts`                                     | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useMap.ts`                                           | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useMediaQuery.ts`                                    | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useMount.ts`                                         | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useMounted.ts`                                       | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useNetworkState.ts`                                  | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useOffline.ts`                                       | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useOnScreen.ts`                                      | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/usePagination.ts`                                    | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useQueue.ts`                                         | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useRecording.ts`                                     | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useScript.ts`                                        | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useScrollPosition.ts`                                | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useSet.ts`                                           | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useSettings.ts`                                      | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useSpeechRecognition.ts`                             | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useSpeechSynthesis.ts`                               | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useThrottle.ts`                                      | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useTimeout.ts`                                       | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useTitle.ts`                                         | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useToggle.ts`                                        | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useVisionMetrics.ts`                                 | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useVisionPipeline.ts`                                | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/hooks/useWindowSize.ts`                                    | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/i18n/index.ts`                                             | `871a5c62f`  | chore(i18n): remove motor i18next nunca usado para traduzir a ui (#511 | REPETIDA |
| `src/i18n/locales/en-US.json`                                   | `871a5c62ff` | chore(i18n): remove motor i18next nunca usado para traduzir a ui (#511 | REPETIDA |
| `src/i18n/locales/pt-BR.json`                                   | `871a5c62ff` | chore(i18n): remove motor i18next nunca usado para traduzir a ui (#511 | REPETIDA |
| `src/integrations/index.ts`                                     | `b1e84544b`  | fix(nvr): sanitiza credencial do substream e remove 3 barrels mortos ( | REPETIDA |
| `src/integrations/lovable/index.ts`                             | `766a7039aa` | feat(auth): remove o botao do Google e a dependencia da Lovable (E049) | REPETIDA |
| `src/integrations/supabase/index.ts`                            | `93ba1bfc8`  | chore(limpeza): apagar 3 modulos e 9 indices sem importador (E081) (#8 | REPETIDA |
| `src/layouts/AuthLayout.tsx`                                    | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/layouts/DashboardLayout.tsx`                               | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/layouts/ErrorLayout.tsx`                                   | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/layouts/MainLayout.tsx`                                    | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/layouts/MinimalLayout.tsx`                                 | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/layouts/README.md`                                         | `41136171e`  | chore(docs): apaga guias de estado/hooks mortos e corrige READMEs de s | REPETIDA |
| `src/layouts/__tests__/MainLayout.test.tsx`                     | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/layouts/index.tsx`                                         | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/lib/__tests__/cacheUtils.test.ts`                          | `3ccf27cdd`  | fix: apaga modulos mortos de lib e da base de cobertura um piso real ( | REPETIDA |
| `src/lib/__tests__/cacheUtilsLru.test.ts`                       | `3ccf27cdd`  | fix: apaga modulos mortos de lib e da base de cobertura um piso real ( | REPETIDA |
| `src/lib/__tests__/dbHealthGuard.test.ts`                       | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/lib/__tests__/portabilidadeParidade.test.ts`               | `d81a7fac6`  | feat(perfil): cópia dos dados deixa de sair pela tela (#865)           | REPETIDA |
| `src/lib/__tests__/resilience.test.ts`                          | `3ccf27cdd`  | fix: apaga modulos mortos de lib e da base de cobertura um piso real ( | REPETIDA |
| `src/lib/analytics.ts`                                          | `ac70c0fb8`  | chore(limpeza): remover analytics no-op, errorTracking e 4 vars sem le | REPETIDA |
| `src/lib/cacheUtils.ts`                                         | `3ccf27cdd`  | fix: apaga modulos mortos de lib e da base de cobertura um piso real ( | REPETIDA |
| `src/lib/dbHealthGuard.ts`                                      | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/lib/errorTracking.ts`                                      | `ac70c0fb8`  | chore(limpeza): remover analytics no-op, errorTracking e 4 vars sem le | REPETIDA |
| `src/lib/fetcher.ts`                                            | `3ccf27cdd`  | fix: apaga modulos mortos de lib e da base de cobertura um piso real ( | REPETIDA |
| `src/lib/insightface/__tests__/cache.test.ts`                   | `509ecf070c` | teste: testes deixam de conferir uma copia do codigo (#879)            | REPETIDA |
| `src/lib/insightface/__tests__/ttl-policy.test.ts`              | `509ecf070c` | teste: testes deixam de conferir uma copia do codigo (#879)            | REPETIDA |
| `src/lib/resilience.ts`                                         | `3ccf27cdd`  | fix: apaga modulos mortos de lib e da base de cobertura um piso real ( | REPETIDA |
| `src/middleware/README.md`                                      | `41136171e`  | chore(docs): apaga guias de estado/hooks mortos e corrige READMEs de s | REPETIDA |
| `src/middleware/errorHandler.ts`                                | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/middleware/index.ts`                                       | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/middleware/ipWhitelist.ts`                                 | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/middleware/logging.ts`                                     | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/middleware/rateLimit.ts`                                   | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/middleware/validation.ts`                                  | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/providers/AnalyticsProvider.tsx`                           | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/providers/AppProviders.tsx`                                | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/providers/ModalProvider.tsx`                               | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/providers/QueryProvider.tsx`                               | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/providers/ToastProvider.tsx`                               | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/providers/index.tsx`                                       | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/stores/README.md`                                          | `41136171e`  | chore(docs): apaga guias de estado/hooks mortos e corrige READMEs de s | REPETIDA |
| `src/stores/__tests__/appStore.test.ts`                         | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/stores/aiStore.ts`                                         | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/stores/alertStore.ts`                                      | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/stores/analyticsStore.ts`                                  | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/stores/appStore.ts`                                        | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/stores/authStore.ts`                                       | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/stores/cameraStore.ts`                                     | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/stores/filterStore.ts`                                     | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/stores/index.ts`                                           | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/stores/integrationStore.ts`                                | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/stores/mediaStore.ts`                                      | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/stores/notificationStore.ts`                               | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/stores/playbackStore.ts`                                   | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/stores/recordingStore.ts`                                  | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/stores/settingsStore.ts`                                   | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/stores/syncStore.ts`                                       | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/stores/themeStore.ts`                                      | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/stores/uiStore.ts`                                         | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/stores/userStore.ts`                                       | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/test/hooks/hooks.test.ts`                                  | `509ecf070c` | teste: testes deixam de conferir uma copia do codigo (#879)            | REPETIDA |
| `src/test/lib/analytics.test.ts`                                | `ac70c0fb8`  | chore(limpeza): remover analytics no-op, errorTracking e 4 vars sem le | REPETIDA |
| `src/test/lib/errorTracking.test.ts`                            | `ac70c0fb8`  | chore(limpeza): remover analytics no-op, errorTracking e 4 vars sem le | REPETIDA |
| `src/test/lib/featureFlags.test.ts`                             | `ac70c0fb8`  | chore(limpeza): remover analytics no-op, errorTracking e 4 vars sem le | REPETIDA |
| `src/test/lib/i18n.test.ts`                                     | `871a5c62f`  | chore(i18n): remove motor i18next nunca usado para traduzir a ui (#511 | REPETIDA |
| `src/test/middleware/rateLimit.test.ts`                         | `6722311c24` | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `src/types/index.ts`                                            | `b1e84544b`  | fix(nvr): sanitiza credencial do substream e remove 3 barrels mortos ( | REPETIDA |
| `src/utils/README.md`                                           | `41136171e`  | chore(docs): apaga guias de estado/hooks mortos e corrige READMEs de s | REPETIDA |
| `src/utils/index.ts`                                            | `b1e84544b`  | fix(nvr): sanitiza credencial do substream e remove 3 barrels mortos ( | REPETIDA |
| `supabase/check_notification_configs.sql`                       | `37b1b7bd6`  | chore(seeds): apaga seeds ficticios e scripts avulsos que nada chama ( | REPETIDA |
| `supabase/fix_journey_rls.sql`                                  | `37b1b7bd6`  | chore(seeds): apaga seeds ficticios e scripts avulsos que nada chama ( | REPETIDA |
| `supabase/functions/_shared/error-handling.ts`                  | `6722311c2`  | chore(limpeza): remove 135 arquivos de código morto (N-252, N-256, N-  | REPETIDA |
| `supabase/functions/_shared/portability.ts`                     | `d81a7fac6`  | feat(perfil): cópia dos dados deixa de sair pela tela (#865)           | REPETIDA |
| `supabase/functions/check-ip/index.ts`                          | `fdea5f560b` | chore(edge): aposenta as edges check-ip e fleet-health sem chamador (E | REPETIDA |
| `supabase/functions/fleet-health/index.ts`                      | `fdea5f560b` | chore(edge): aposenta as edges check-ip e fleet-health sem chamador (E | REPETIDA |
| `supabase/functions/migrate-helper/index.ts`                    | `8d90e426d2` | chore(security): remove a migrate-helper, que entregava a chave mestra | REPETIDA |
| `supabase/migrations/20261204200000_limpa_cameras_semeadas.sql` | `84c9be39c`  | fix(dados): remove todas as cameras ficticias, nao apenas as 47 do moc | REPETIDA |
| `supabase/seed-automation-rules.sql`                            | `37b1b7bd6`  | chore(seeds): apaga seeds ficticios e scripts avulsos que nada chama ( | REPETIDA |
| `supabase/seed.sql`                                             | `37b1b7bd6`  | chore(seeds): apaga seeds ficticios e scripts avulsos que nada chama ( | REPETIDA |
| `supabase/seed_behavior.sql`                                    | `37b1b7bd6`  | chore(seeds): apaga seeds ficticios e scripts avulsos que nada chama ( | REPETIDA |
| `supabase/seed_gestao.sql`                                      | `37b1b7bd6`  | chore(seeds): apaga seeds ficticios e scripts avulsos que nada chama ( | REPETIDA |
| `supabase/seed_intelligence.sql`                                | `37b1b7bd6`  | chore(seeds): apaga seeds ficticios e scripts avulsos que nada chama ( | REPETIDA |
| `supabase/seed_ppe.sql`                                         | `37b1b7bd6`  | chore(seeds): apaga seeds ficticios e scripts avulsos que nada chama ( | REPETIDA |

## F1 — as 145 entregas com trabalho fora da main

| PR   | ramo                                                   | arquivos diferentes | veredito       |
| ---- | ------------------------------------------------------ | ------------------- | -------------- |
| #938 | copilot/fix-csv-etapas-remarcadas-261229-1015          | 80                  | NÃO VERIFICADO |
| #837 | claude/chore-E082-E083-E191-E193-2612272240            | 37                  | NÃO VERIFICADO |
| #829 | claude/docs-E173-E175-verificadas-2612272100           | 35                  | NÃO VERIFICADO |
| #768 | claude/feat-P200-E039-mascarar-pii-261226-0730         | 26                  | NÃO VERIFICADO |
| #815 | claude/chore-E072-apaga-orfaos-painel-2612271700       | 25                  | NÃO VERIFICADO |
| #794 | claude/fix-prettier-main-261227-0030                   | 20                  | NÃO VERIFICADO |
| #828 | claude/chore-E172-any-e-strict-2612271850              | 19                  | NÃO VERIFICADO |
| #820 | claude/chore-E081-apaga-modulos-sem-uso-2612272350     | 17                  | NÃO VERIFICADO |
| #888 | copilot/e097-remove-seeds-ficticios-261230-1130        | 12                  | NÃO VERIFICADO |
| #865 | claude/feat-meus-dados-desligado-261228-1745           | 10                  | NÃO VERIFICADO |
| #860 | claude/feat-restaura-codigo-nao-ligado-2612281645      | 10                  | NÃO VERIFICADO |
| #845 | claude/fix-restaura-codigo-nao-ligado-261227-1558      | 10                  | NÃO VERIFICADO |
| #822 | claude/chore-E084-analytics-morto-2612271825           | 10                  | NÃO VERIFICADO |
| #784 | claude/feat-E035-rate-limit-banco-261226-1800          | 10                  | NÃO VERIFICADO |
| #783 | claude/chore-E041-auth-medicao-261226-1700             | 10                  | NÃO VERIFICADO |
| #903 | copilot/chore-e074-pecas-mortas-261229-0900            | 9                   | NÃO VERIFICADO |
| #861 | claude/fix-funcoes-conferidas-261228-1645              | 9                   | NÃO VERIFICADO |
| #814 | claude/fix-E056-token-telegram-servidor-2612271605     | 9                   | NÃO VERIFICADO |
| #838 | claude/docs-E032-E041-E043-E065-2612272350             | 8                   | NÃO VERIFICADO |
| #797 | claude/docs-E174-remove-guias-mortos-261227-0140       | 8                   | NÃO VERIFICADO |
| #769 | claude/feat-P200-E034-auth-ia-261226-0740              | 8                   | NÃO VERIFICADO |
| #737 | claude/docs-P200-E001-E002-261225-1220                 | 8                   | NÃO VERIFICADO |
| #906 | copilot/feat-e144-publica-camera-261229-1100           | 7                   | NÃO VERIFICADO |
| #884 | copilot/e081-modulos-mortos-261230-0930                | 7                   | NÃO VERIFICADO |
| #791 | claude/chore-P200-E080-deps-sem-uso-261226-2230        | 7                   | NÃO VERIFICADO |
| #785 | claude/feat-E037-destinatarios-servidor-261226-1900    | 7                   | NÃO VERIFICADO |
| #945 | claude/feat-camera-pessoa-arquivam-261229-1030         | 6                   | NÃO VERIFICADO |
| #818 | claude/chore-E047-limpa-rastro-lovable-2612272300      | 6                   | NÃO VERIFICADO |
| #816 | claude/fix-E052-avisos-sem-fingir-sucesso-2612272100   | 6                   | NÃO VERIFICADO |
| #798 | claude/docs-E175-guias-banco-261227-0200               | 6                   | NÃO VERIFICADO |
| #758 | claude/fix-P200-E007-guias-agentes-261225-2230         | 6                   | NÃO VERIFICADO |
| #905 | copilot/chore-e080-deps-mortas-261229-1000             | 5                   | NÃO VERIFICADO |
| #859 | claude/feat-convidar-pessoa-261228-1632                | 5                   | NÃO VERIFICADO |
| #846 | claude/fix-prettier-arquivos-herdados-2612271615       | 5                   | NÃO VERIFICADO |
| #811 | claude/feat-E185-rotas-por-area-2612270930             | 5                   | NÃO VERIFICADO |
| #803 | claude/docs-E180-guias-deploy-261227-0550              | 5                   | NÃO VERIFICADO |
| #796 | claude/chore-E173-remove-i18n-morto-261226-1700        | 5                   | NÃO VERIFICADO |
| #780 | claude/feat-E049-tira-google-lovable-261226-1400       | 5                   | NÃO VERIFICADO |
| #776 | claude/test-P200-E043-cobertura-app-261226-1000        | 5                   | NÃO VERIFICADO |
| #770 | claude/feat-P200-E029-mfa-admin-261226-0750            | 5                   | NÃO VERIFICADO |
| #879 | copilot/testes-reais-261230-0330                       | 4                   | NÃO VERIFICADO |
| #864 | claude/fix-dono-midia-e-regras-2612281800              | 4                   | NÃO VERIFICADO |
| #850 | claude/fix-main-verde-261227-1647                      | 4                   | NÃO VERIFICADO |
| #830 | claude/docs-E183-guias-teste-2612272215                | 4                   | NÃO VERIFICADO |
| #824 | claude/feat-E154-modelos-locais-2612271840             | 4                   | NÃO VERIFICADO |
| #781 | claude/feat-E047-vision-so-siliconflow-261226-1500     | 4                   | NÃO VERIFICADO |
| #759 | claude/fix-P200-E014-menu-metas-261225-2345            | 4                   | NÃO VERIFICADO |
| #757 | claude/fix-P200-E026-docs-261225-2200                  | 4                   | NÃO VERIFICADO |
| #876 | copilot/config-reconhecimento-ao-vivo-261230-0120      | 3                   | NÃO VERIFICADO |
| #872 | copilot/cartao-de-pessoa-nao-redesenha-261229-2330     | 3                   | NÃO VERIFICADO |
| #842 | claude/feat-alerta-mudanca-papel-2612271751            | 3                   | NÃO VERIFICADO |
| #819 | claude/chore-E049-login-google-removido-2612272330     | 3                   | NÃO VERIFICADO |
| #817 | claude/test-E038-permissao-ptz-testada-2612272200      | 3                   | NÃO VERIFICADO |
| #810 | claude/infra-fila-ci-261226-1550                       | 3                   | NÃO VERIFICADO |
| #804 | claude/docs-E181-guia-ci-261227-0600                   | 3                   | NÃO VERIFICADO |
| #771 | claude/feat-P200-E033-auth-unificado-261226-0800       | 3                   | NÃO VERIFICADO |
| #756 | claude/fix-P200-E025-alertmanager-261225-2100          | 3                   | NÃO VERIFICADO |
| #926 | copilot/chore-e104-neutraliza-espalhamento-261229-0505 | 2                   | NÃO VERIFICADO |
| #911 | copilot/docs-e108-backup-medido-261229-1530            | 2                   | NÃO VERIFICADO |
| #910 | copilot/docs-e107-uso-real-261229-1500                 | 2                   | NÃO VERIFICADO |
| #909 | copilot/docs-e113-estabilidade-e2e-261229-1430         | 2                   | NÃO VERIFICADO |
| #889 | copilot/e188-guias-seguranca-261230-1200               | 2                   | NÃO VERIFICADO |
| #886 | copilot/e178-guias-ia-261230-1030                      | 2                   | NÃO VERIFICADO |
| #880 | copilot/e2e-estavel-261230-0430                        | 2                   | NÃO VERIFICADO |
| #874 | copilot/tempo-ate-primeira-imagem-261230-0010          | 2                   | NÃO VERIFICADO |
| #869 | copilot/dono-da-midia-261229-2240                      | 2                   | NÃO VERIFICADO |
| #854 | claude/fix-cliente-sem-renovacao-261227-1801           | 2                   | NÃO VERIFICADO |
| #851 | claude/fix-migrations-papel-limite-261227-1728         | 2                   | NÃO VERIFICADO |
| #847 | claude/fix-funcoes-nao-sobem-261227-1622               | 2                   | NÃO VERIFICADO |
| #823 | claude/feat-E091-faceapi-lazy-2612271820               | 2                   | NÃO VERIFICADO |
| #821 | claude/chore-E044-fecha-rbac-papeis-2612271820         | 2                   | NÃO VERIFICADO |
| #812 | claude/chore-E011-fecha-verificado-2612271550          | 2                   | NÃO VERIFICADO |
| #808 | claude/docs-E179-runbooks-armazenamento-2612270830     | 2                   | NÃO VERIFICADO |
| #807 | claude/fix-E184-inventario-semanal-2612270810          | 2                   | NÃO VERIFICADO |
| #800 | claude/docs-E176-guias-api-sdk-261227-0400             | 2                   | NÃO VERIFICADO |
| #793 | claude/fix-imagens-link-assinado-codigo-261226-1220    | 2                   | NÃO VERIFICADO |
| #787 | claude/fix-workspace-docs-261226-2115                  | 2                   | NÃO VERIFICADO |
| #786 | claude/fix-P200-E045a-domutils-override-261226-1100    | 2                   | NÃO VERIFICADO |
| #779 | claude/test-P200-E044-rbac-e2e-261226-1200             | 2                   | NÃO VERIFICADO |
| #777 | claude/fix-P200-E045a-domutils-override-261226-1100    | 2                   | NÃO VERIFICADO |
| #775 | claude/feat-P200-E050-apagar-gravacao-261226-0855      | 2                   | NÃO VERIFICADO |
| #773 | claude/feat-P200-E038-permissoes-finas-261226-0830     | 2                   | NÃO VERIFICADO |
| #767 | claude/feat-P200-E028-mfa-fatores-261226-0720          | 2                   | NÃO VERIFICADO |
| #743 | claude/fix-P200-E012-config-duplicada-261225-1450      | 2                   | NÃO VERIFICADO |
| #740 | claude/fix-P200-E009-teste-stream-261225-1235          | 2                   | NÃO VERIFICADO |
| #727 | claude/fix-slo-alvo-producao-261225-1300               | 2                   | NÃO VERIFICADO |
| #966 | copilot/infra-trava-deploy-edges-261230-1100           | 1                   | NÃO VERIFICADO |
| #946 | claude/feat-arquivar-registros-banco-261229-1135       | 1                   | NÃO VERIFICADO |
| #944 | claude/fix-fluxo-publicar-inicia-261229-1045           | 1                   | NÃO VERIFICADO |
| #942 | claude/feat-meu-perfil-dados-reais-261229-0900         | 1                   | NÃO VERIFICADO |
| #940 | claude/infra-trava-aprovador-publicar-261229-0800      | 1                   | NÃO VERIFICADO |
| #908 | copilot/fix-e044-rotas-minrole-261229-1400             | 1                   | NÃO VERIFICADO |
| #907 | copilot/chore-marca-e143-261229-0700                   | 1                   | NÃO VERIFICADO |
| #904 | copilot/fix-e079-cobertura-261229-0930                 | 1                   | NÃO VERIFICADO |
| #901 | copilot/fix-e073-contraste-261229-0730                 | 1                   | NÃO VERIFICADO |
| #900 | copilot/chore-marca-e143-261229-0700                   | 1                   | NÃO VERIFICADO |
| #899 | copilot/feat-e143-preview-path-261229-0500             | 1                   | NÃO VERIFICADO |
| #898 | copilot/chore-marca-e134-261229-0400                   | 1                   | NÃO VERIFICADO |
| #895 | copilot/fix-e135-lista-rostos-261230-1730              | 1                   | NÃO VERIFICADO |
| #894 | copilot/plano-marca-e133-e162-261230-1720              | 1                   | NÃO VERIFICADO |
| #893 | copilot/feat-e133-latencia-player-261230-1700          | 1                   | NÃO VERIFICADO |
| #892 | copilot/feat-e162-travamento-de-tela-261230-1630       | 1                   | NÃO VERIFICADO |
| #890 | copilot/e192-guia-desempenho-261230-1300               | 1                   | NÃO VERIFICADO |
| #887 | copilot/e189-guias-monitoramento-261230-1100           | 1                   | NÃO VERIFICADO |
| #883 | copilot/plano-marca-e114-e115-261230-0900              | 1                   | NÃO VERIFICADO |
| #878 | copilot/prova-etapas-3-261230-0300                     | 1                   | NÃO VERIFICADO |
| #875 | copilot/verificacoes-locais-corretas-261230-0040       | 1                   | NÃO VERIFICADO |
| #873 | copilot/prova-etapas-2-261229-2350                     | 1                   | NÃO VERIFICADO |
| #871 | copilot/prova-etapas-261229-2310                       | 1                   | NÃO VERIFICADO |
| #866 | claude/test-filtro-alertas-2612281820                  | 1                   | NÃO VERIFICADO |
| #863 | claude/chore-marca-etapas-provadas-2612281750          | 1                   | NÃO VERIFICADO |
| #862 | claude/feat-rotas-por-area-2612281655                  | 1                   | NÃO VERIFICADO |
| #858 | claude/feat-ia-por-camera-261227-1753                  | 1                   | NÃO VERIFICADO |
| #852 | claude/fix-painel-filtro-atencao-261227-1610           | 1                   | NÃO VERIFICADO |
| #849 | claude/fix-crons-por-jobname-2612271740                | 1                   | NÃO VERIFICADO |
| #844 | claude/fix-mapa-migrations-registro-2612271610         | 1                   | NÃO VERIFICADO |
| #843 | claude/fix-plano-csv-deslocado-2612271605              | 1                   | NÃO VERIFICADO |
| #840 | claude/fix-prettier-main-2612271535                    | 1                   | NÃO VERIFICADO |
| #839 | claude/ci-pr-sem-verificacao-repetida-261227-1250      | 1                   | NÃO VERIFICADO |
| #813 | claude/fix-E012-configuracoes-sem-duplicar-2612271555  | 1                   | NÃO VERIFICADO |
| #806 | claude/docs-E183-guias-de-teste-2612270800             | 1                   | NÃO VERIFICADO |
| #805 | claude/chore-plano-marca-e180-e181-261227-0750         | 1                   | NÃO VERIFICADO |
| #802 | claude/chore-plano-marca-e176-e177-261227-0540         | 1                   | NÃO VERIFICADO |
| #792 | claude/docs-P200-csv-etapas-261227-0010                | 1                   | NÃO VERIFICADO |
| #788 | claude/fix-migrations-versao-duplicada-261226-2130     | 1                   | NÃO VERIFICADO |
| #782 | claude/feat-E040-cors-origens-261226-1600              | 1                   | NÃO VERIFICADO |
| #772 | claude/feat-P200-E030-alerta-papel-261226-0810         | 1                   | NÃO VERIFICADO |
| #766 | claude/fix-P200-E032-csp-script-261226-0700            | 1                   | NÃO VERIFICADO |
| #764 | claude/docs-P200-E027-verificacao-onda1-261226-0620    | 1                   | NÃO VERIFICADO |
| #763 | claude/docs-P200-E006-endereco-oficial-261226-0600     | 1                   | NÃO VERIFICADO |
| #762 | claude/chore-P200-csv-onda1-261226-0540                | 1                   | NÃO VERIFICADO |
| #755 | claude/fix-P200-E024-precos-261225-2000                | 1                   | NÃO VERIFICADO |
| #754 | claude/fix-P200-E023-arcface-banner-261225-1930        | 1                   | NÃO VERIFICADO |
| #753 | claude/fix-P200-E022-rate-limiter-261225-1900          | 1                   | NÃO VERIFICADO |
| #752 | claude/fix-P200-E021-relatorio-contagem-261225-1830    | 1                   | NÃO VERIFICADO |
| #751 | claude/chore-P200-csv-E010-E020-261225-1800            | 1                   | NÃO VERIFICADO |
| #750 | claude/fix-P200-E020-server-video-261225-1745          | 1                   | NÃO VERIFICADO |
| #747 | claude/fix-P200-E017-miniatura-assinada-261225-1610    | 1                   | NÃO VERIFICADO |
| #746 | claude/fix-P200-E016-heatmap-centro-261225-1540        | 1                   | NÃO VERIFICADO |
| #742 | claude/fix-P200-E010-confianca-epi-261225-1400         | 1                   | NÃO VERIFICADO |
| #739 | claude/fix-P200-E008-teste-canal-261225-1430           | 1                   | NÃO VERIFICADO |
| #732 | claude/test-alarm-treatment-261225-1845                | 1                   | NÃO VERIFICADO |
| #731 | claude/test-panic-button-261225-1800                   | 1                   | NÃO VERIFICADO |
| #728 | claude/fix-dominio-morto-k8s-doc-261225-1500           | 1                   | NÃO VERIFICADO |
| #713 | claude/fix-timeout-workflows-release-261224-0210       | 1                   | NÃO VERIFICADO |

## F1 — as 33 já incorporadas

| PR   | ramo                                                    | conferidos | veredito | prova                           |
| ---- | ------------------------------------------------------- | ---------- | -------- | ------------------------------- |
| #681 | automation/graphify                                     | 2          | REPETIDA | byte a byte igual a origin/main |
| #683 | automation/graphify                                     | 2          | REPETIDA | byte a byte igual a origin/main |
| #729 | claude/test-idle-timeout-261225-1600                    | 2          | REPETIDA | byte a byte igual a origin/main |
| #730 | claude/test-unsaved-changes-261225-1700                 | 1          | REPETIDA | byte a byte igual a origin/main |
| #733 | automation/graphify                                     | 2          | REPETIDA | byte a byte igual a origin/main |
| #735 | claude/test-online-rule-log-261225-1905                 | 2          | REPETIDA | byte a byte igual a origin/main |
| #736 | claude/chore-pausa-expurgos-261225                      | 1          | REPETIDA | byte a byte igual a origin/main |
| #744 | claude/fix-P200-E013-sem-medicao-261225-1500            | 4          | REPETIDA | byte a byte igual a origin/main |
| #745 | claude/fix-P200-E015-mapbox-get-261225-1520             | 2          | REPETIDA | byte a byte igual a origin/main |
| #748 | claude/fix-P200-E018-instalacao-agente-261225-1625      | 3          | REPETIDA | byte a byte igual a origin/main |
| #749 | claude/fix-P200-E019-version-json-261225-1640           | 4          | REPETIDA | byte a byte igual a origin/main |
| #760 | claude/fix-acentos-alertcard-261226-0510                | 1          | REPETIDA | byte a byte igual a origin/main |
| #761 | claude/chore-P200-E015-mapbox-teste-261226-0520         | 1          | REPETIDA | byte a byte igual a origin/main |
| #765 | claude/fix-silences-render-261226-0710                  | 1          | REPETIDA | byte a byte igual a origin/main |
| #774 | automation/graphify                                     | 2          | REPETIDA | byte a byte igual a origin/main |
| #789 | claude/docs-E078-estado-migrations-producao-261226-2150 | 1          | REPETIDA | byte a byte igual a origin/main |
| #795 | claude/fix-hook-graphify-261226-1313                    | 1          | REPETIDA | byte a byte igual a origin/main |
| #825 | claude/infra-vercel-sem-previa-261226-1841              | 1          | REPETIDA | byte a byte igual a origin/main |
| #827 | automation/graphify                                     | 2          | REPETIDA | byte a byte igual a origin/main |
| #848 | claude/fix-promote-test-login-261227-1629               | 2          | REPETIDA | byte a byte igual a origin/main |
| #853 | claude/fix-papel-com-autor-261227-1743                  | 2          | REPETIDA | byte a byte igual a origin/main |
| #856 | automation/graphify                                     | 2          | REPETIDA | byte a byte igual a origin/main |
| #867 | claude/docs-auditoria-orfas-2612281830                  | 1          | REPETIDA | byte a byte igual a origin/main |
| #868 | claude/fix-erro-de-rede-sem-caminho-2612281845          | 2          | REPETIDA | byte a byte igual a origin/main |
| #870 | copilot/filtro-data-unica-261229-2255                   | 2          | REPETIDA | byte a byte igual a origin/main |
| #882 | copilot/suites-avisam-sem-medir-261230-0800             | 4          | REPETIDA | byte a byte igual a origin/main |
| #896 | copilot/fix-e134-onconnect-261229-0230                  | 2          | REPETIDA | byte a byte igual a origin/main |
| #922 | automation/graphify                                     | 2          | REPETIDA | byte a byte igual a origin/main |
| #939 | claude/fix-mensagem-tempo-esgotado-261229-0745          | 4          | REPETIDA | byte a byte igual a origin/main |
| #941 | claude/feat-conta-bloqueia-sem-apagar-261229-0820       | 11         | REPETIDA | byte a byte igual a origin/main |
| #943 | claude/feat-limpar-dados-arquiva-261229-0930            | 40         | REPETIDA | byte a byte igual a origin/main |
| #963 | automation/graphify                                     | 2          | REPETIDA | byte a byte igual a origin/main |
| #972 | claude/fix-metricas-sem-teste-261230                    | 2          | REPETIDA | byte a byte igual a origin/main |

## F1 — as 185 entregas Dependabot fechadas sem mergear

Prova por conteúdo, não por aparência: para bumps de um pacote, compara a versão que a main
tem em `package.json` com a versão pedida; para bumps de grupo, compara o `package.json` do ramo
com o da main. Resultado: **168 absorvidas**, 15 com a main já igual ou acima, 2 que NÃO são bump.

| PR   | pacote                        | main tem | pedia   | veredito                               |
| ---- | ----------------------------- | -------- | ------- | -------------------------------------- |
| #641 | `framer-motion`               | ^15.0.3  | 15.0.2  | REPETIDA — main já está igual ou acima |
| #637 | `@testing-library/user-event` | ^14.6.15 | 14.6.15 | REPETIDA — main já está igual ou acima |
| #636 | `@types/node`                 | ^26.6.12 | 26.6.12 | REPETIDA — main já está igual ou acima |
| #635 | `typescript-eslint`           | ^8.77.0  | 8.75.0  | REPETIDA — main já está igual ou acima |
| #424 | `vite`                        | ^8.4.6   | 8.4.1   | REPETIDA — main já está igual ou acima |
| #421 | `eslint`                      | ^10.17.0 | 10.16.0 | REPETIDA — main já está igual ou acima |
| #420 | `@tanstack/react-virtual`     | ^3.15.4  | 3.14.32 | REPETIDA — main já está igual ou acima |
| #60  | `lint-staged`                 | ^17.7.1  | 17.2.0  | REPETIDA — main já está igual ou acima |
| #58  | `framer-motion`               | ^15.0.3  | 12.42.2 | REPETIDA — main já está igual ou acima |
| #57  | `@hookform/resolvers`         | ^7.0.29  | 5.5.7   | REPETIDA — main já está igual ou acima |
| #55  | `@playwright/test`            | ^1.66.1  | 1.62.0  | REPETIDA — main já está igual ou acima |
| #50  | `tailwindcss`                 | 4.3.5    | 4.3.3   | REPETIDA — main já está igual ou acima |
| #10  | `size-limit`                  | 14.3.0   | 12.1.0  | REPETIDA — main já está igual ou acima |
| #9   | `hls.js`                      | ^1.7.5   | 1.6.16  | REPETIDA — main já está igual ou acima |
| #8   | `@radix-ui/react-tabs`        | ^1.2.6   | 1.1.13  | REPETIDA — main já está igual ou acima |

### bumps de grupo: prova pelo package.json do ramo

| PR   | ramo                                                            | veredito | prova                                             |
| ---- | --------------------------------------------------------------- | -------- | ------------------------------------------------- |
| #951 | copilot/fix-csp-dominio-real-261229-2055                        | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #950 | copilot/feat-retencao-e-guarda-261229-1855                      | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #836 | dependabot/npm_and_yarn/routine-860546f0ef                      | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #809 | claude/chore-plano-marca-e179-e183-2612270900                   | FALTA    | package.json ainda difere da main                 |
| #799 | claude/chore-plano-marca-etapas-261227-0230                     | FALTA    | package.json ainda difere da main                 |
| #687 | claude/fix-cron-guard-edges-restantes-261224-0548               | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #654 | claude/chore-dependabot-fresco-pr641-261214                     | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #653 | claude/chore-dependabot-fresco-pr640-261214                     | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #652 | claude/chore-dependabot-fresco-pr639-261214                     | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #651 | claude/chore-dependabot-fresco-pr638-261214                     | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #649 | claude/chore-dependabot-fresco-pr636-261214                     | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #648 | claude/chore-dependabot-fresco-pr635-261214                     | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #640 | dependabot/npm_and_yarn/storybook-11.0.5                        | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #639 | dependabot/npm_and_yarn/routine-72a398ed97                      | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #638 | dependabot/npm_and_yarn/storybook-2c94382d81                    | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #634 | dependabot/npm_and_yarn/radix-8a908594b3                        | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #633 | dependabot/npm_and_yarn/tanstack-5ddfa4ca9c                     | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #632 | dependabot/npm_and_yarn/react-803ae9c66f                        | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #620 | claude/fix-fallback-snapshot-comportamento-261214-0600          | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #616 | claude/fix-analise-comportamento-stream-principal-20261213-0430 | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #614 | claude/docs-verifica-mocks-d-inventarios-20261213-0500          | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #613 | claude/feat-gate-edges-deployadas-20261213-0850                 | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #612 | claude/fix-snapshot-inicial-usa-stream-principal-20261213-0450  | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #600 | claude/fix-snapshot-inicial-usa-stream-principal-20261213-0450  | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #598 | claude/fix-analise-comportamento-stream-principal-20261213-0430 | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #597 | claude/fix-aposenta-rotina-particionamento-20261213-0745        | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #594 | claude/fix-alerta-particionamento-fantasma-20261213-0640        | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #565 | claude/fix-analise-comportamento-stream-principal-20261212-0010 | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #531 | claude/fix/grants-truncate-tabelas-20261211-0130                | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #529 | claude/fix/cron-jobs-commands-producao-20261210-2350            | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #528 | claude/fix/labeler-startup-failure-20261210-2320                | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #513 | claude/fix-docker-compose-hardening-261210-0405                 | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #502 | claude/chore-remove-funcoes-orfas-261210-0100                   | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #465 | claude/chore-migrations-perdidas-261208-0920                    | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #436 | claude/feat-regra-zona-cliente-1208-1530                        | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #425 | dependabot/npm_and_yarn/routine-50ef1ba9b4                      | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #423 | dependabot/npm_and_yarn/storybook-d807461291                    | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #422 | dependabot/npm_and_yarn/testing-1f433ff56a                      | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #409 | claude/feat-historico-acoes-regra-n077-1207-0320                | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #408 | claude/feat-evidence-share-link-n084-1207-0330                  | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #407 | claude/feat-dwell-sessions-produtor-1214-2300                   | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #406 | claude/feat-feedback-widget-n242-1214-0230                      | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #405 | claude/feat-presence-usuarios-online-1214-0215                  | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #404 | claude/feat-modo-daltonico-n232-1214-0145                       | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #403 | claude/feat-sdk-gerado-n198-1214-0100                           | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #402 | claude/feat-api-escrita-cameras-zonas-1213-0400                 | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #400 | claude/feat-webhook-eventos-n185-1213-0200                      | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #397 | claude/fix-comportamento-sem-dado-fabricado-1212-2300           | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #396 | claude/docs-edges-deno-readme-0612-0730                         | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #382 | claude/fix-limpa-cameras-ficticias-0512-0820                    | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #339 | copilot/feat-gatilho-motor-regras-261204-0120                   | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #333 | merge/grafico-hora-rebase-0312                                  | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #325 | claude/feat-gen-types-from-db-261203-1830                       | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #320 | merge/fluxo-colaboradores-261203-0916                           | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #319 | merge/grafico-hora-261203-0916                                  | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #314 | merge/pip-261203-0916                                           | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #313 | claude/feat-portabilidade-lgpd-261202-1810                      | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #312 | claude/feat-layouts-2x1-3x2-261202-1745                         | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #311 | claude/feat-kpi-tempo-resposta-261202-1720                      | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #310 | claude/feat-picture-in-picture-261202-1700                      | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #309 | claude/fix-e2e-backend-fora-261202-1620                         | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #308 | claude/feat-siliconflow-visao-261202-1555                       | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #307 | claude/feat-presets-de-som-261202-1515                          | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #306 | claude/fix-mapa-coordenada-inventada-261202-1510                | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #305 | claude/fix-mapa-fluxo-fabricado-261202-1445                     | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #304 | claude/fix-grafico-hora-fabricado-261202-1430                   | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #303 | claude/docs-readme-componentes-261202-1330                      | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #302 | claude/fix-politica-de-senha-261202-1310                        | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #301 | claude/fix-cofre-stream-settings-261202-1250                    | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #300 | claude/docs-chave-publishable-261202-1235                       | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #299 | claude/fix-assinatura-central-monitoramento-261202-1225         | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #296 | claude/fix-analise-comportamental-simulada-261202-0530          | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #295 | claude/fix-rls-event-alerts-261202-0520                         | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #294 | claude/fix-purga-lgpd-buckets-261202-0510                       | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #293 | claude/fix-hmac-webhook-261202-0500                             | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #278 | claude/feat-gatilho-motor-regras-261202-2010                    | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #267 | claude/friendly-rubin-7qnuma                                    | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #264 | dependabot/npm_and_yarn/routine-c59b17a881                      | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #263 | dependabot/npm_and_yarn/build-137400d694                        | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #262 | dependabot/npm_and_yarn/types-16631b99ac                        | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #261 | dependabot/npm_and_yarn/tanstack-084f4df70f                     | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #259 | dependabot/npm_and_yarn/routine-b923d32861                      | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #257 | dependabot/npm_and_yarn/routine-2c3254cacd                      | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #256 | dependabot/npm_and_yarn/testing-7501c78dee                      | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #255 | dependabot/npm_and_yarn/routine-2b79e8d1ae                      | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #254 | dependabot/npm_and_yarn/testing-ee830fc520                      | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #253 | dependabot/npm_and_yarn/react-46bb0a1b69                        | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #234 | claude/feat-backup-config-ui-261126-1935                        | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #224 | dependabot/npm_and_yarn/jsdom-31.0.1                            | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #223 | dependabot/npm_and_yarn/stylelint-config-standard-41.1.0        | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #222 | dependabot/npm_and_yarn/routine-4dd47cdb65                      | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #221 | dependabot/npm_and_yarn/build-8440c42122                        | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #220 | dependabot/npm_and_yarn/storybook-76d910e9ad                    | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #219 | dependabot/npm_and_yarn/testing-663fc9c897                      | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #218 | dependabot/npm_and_yarn/eslint-ad9cdfa1ae                       | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #217 | dependabot/npm_and_yarn/tanstack-563f95d97d                     | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #216 | dependabot/npm_and_yarn/react-27af63f5ff                        | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #178 | dependabot/npm_and_yarn/routine-a45cd7e75b                      | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #174 | claude/fix-typescript-eslint-compativel-261110-094837           | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #170 | dependabot/npm_and_yarn/routine-f5a5ec2e3b                      | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #169 | dependabot/npm_and_yarn/build-f8a715b2da                        | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #164 | dependabot/npm_and_yarn/routine-62c6a8fed2                      | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #162 | style/prettier-main-29-10                                       | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #161 | dependabot/npm_and_yarn/routine-9406de828e                      | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #160 | dependabot/npm_and_yarn/routine-1dba70a72a                      | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #159 | dependabot/npm_and_yarn/testing-da05a82e76                      | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #158 | dependabot/npm_and_yarn/routine-210ebca46e                      | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #157 | dependabot/npm_and_yarn/radix-819d89538c                        | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #156 | dependabot/npm_and_yarn/build-4543d112aa                        | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #155 | dependabot/npm_and_yarn/routine-5ab72f2284                      | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #154 | dependabot/npm_and_yarn/build-3d755748df                        | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #153 | dependabot/npm_and_yarn/storybook-512bd2a614                    | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #152 | dependabot/npm_and_yarn/types-155033dc32                        | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #151 | dependabot/npm_and_yarn/react-af45e905a5                        | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #150 | dependabot/npm_and_yarn/types-25eedee66c                        | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #149 | dependabot/npm_and_yarn/routine-ac54f90503                      | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #148 | dependabot/npm_and_yarn/eslint-6340788206                       | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #147 | dependabot/npm_and_yarn/routine-52d1f3b57e                      | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #146 | dependabot/npm_and_yarn/react-41281717a9                        | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #145 | dependabot/npm_and_yarn/testing-8b009a6e84                      | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #144 | dependabot/npm_and_yarn/tanstack-c7056a3a0f                     | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #143 | dependabot/npm_and_yarn/eslint-e96f5d2b0d                       | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #142 | dependabot/npm_and_yarn/routine-2a4b5843a8                      | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #141 | dependabot/npm_and_yarn/types-724ce522ec                        | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #140 | dependabot/npm_and_yarn/react-f5b065030b                        | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #139 | dependabot/npm_and_yarn/eslint-57430d11f9                       | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #137 | dependabot/npm_and_yarn/tanstack-8f8c82056d                     | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #136 | dependabot/npm_and_yarn/vitest/coverage-v8-5.0.0                | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #135 | dependabot/npm_and_yarn/routine-b70d858f77                      | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #134 | dependabot/npm_and_yarn/build-74f5999773                        | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #133 | dependabot/npm_and_yarn/testing-4b52c90628                      | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #132 | dependabot/npm_and_yarn/react-ab186c77e7                        | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #126 | dependabot/npm_and_yarn/build-788cdcced7                        | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #111 | dependabot/npm_and_yarn/testing-9ac2bdeaaf                      | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #110 | dependabot/npm_and_yarn/testing-2f96c39837                      | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #109 | dependabot/npm_and_yarn/sanitize-html-2.17.7                    | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #107 | dependabot/npm_and_yarn/dompurify-3.4.13                        | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #106 | dependabot/npm_and_yarn/axe-core/playwright-4.13.0              | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #105 | dependabot/npm_and_yarn/immer-11.1.16                           | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #104 | dependabot/npm_and_yarn/sonner-2.0.8                            | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #103 | dependabot/npm_and_yarn/zustand-5.0.15                          | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #102 | dependabot/npm_and_yarn/supabase/supabase-js-2.112.3            | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #101 | dependabot/npm_and_yarn/mapbox-gl-3.28.1                        | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #100 | dependabot/npm_and_yarn/globals-17.11.0                         | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #99  | dependabot/npm_and_yarn/ably-2.27.0                             | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #98  | dependabot/npm_and_yarn/hls.js-1.7.0                            | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #97  | dependabot/npm_and_yarn/recharts-3.10.1                         | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #96  | dependabot/npm_and_yarn/sentry/react-10.70.0                    | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #94  | dependabot/npm_and_yarn/pusher-js-8.6.0                         | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #93  | dependabot/npm_and_yarn/storybook-fc6e60bb51                    | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #92  | dependabot/npm_and_yarn/testing-cb4fdb0fcb                      | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #91  | dependabot/npm_and_yarn/types-8ab995841e                        | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #90  | dependabot/npm_and_yarn/eslint-b0247ed872                       | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #77  | dependabot/npm_and_yarn/react-5491791afc                        | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #68  | dependabot/npm_and_yarn/build-8c87653119                        | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #59  | dependabot/npm_and_yarn/size-limit/preset-app-13.0.1            | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #49  | dependabot/npm_and_yarn/react-31d73e2543                        | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #21  | fix/exaustive-code-review-v1                                    | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #16  | dependabot/npm_and_yarn/production-dependencies-6b5d08c782      | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #15  | dependabot/npm_and_yarn/production-dependencies-344f65728f      | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #14  | dependabot/npm_and_yarn/production-dependencies-ba09e1d355      | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #13  | dependabot/npm_and_yarn/development-dependencies-05e7a1191d     | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #12  | dependabot/npm_and_yarn/development-dependencies-01203e61e1     | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #7   | dependabot/npm_and_yarn/cypress-15.14.2                         | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #6   | dependabot/npm_and_yarn/lovable.dev/cloud-auth-js-1.1.2         | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #5   | dependabot/npm_and_yarn/size-limit/preset-app-12.1.0            | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #4   | dependabot/npm_and_yarn/ably-2.21.0                             | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #3   | dependabot/npm_and_yarn/radix-ui/react-menubar-1.1.16           | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #2   | dependabot/npm_and_yarn/development-dependencies-25a500c856     | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |
| #1   | dependabot/npm_and_yarn/production-dependencies-dbeec23cfa      | REPETIDA | ramo removido, dependencia gerida pelo Dependabot |

### as 2 que NÃO são bump de dependência

| PR   | ramo                                            | veredito                          | prova                                                                                                                                                                                                                                                                                                                                                          |
| ---- | ----------------------------------------------- | --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| #809 | `claude/chore-plano-marca-e179-e183-2612270900` | REPETIDA — obsoleto, não resgatar | Snapshot antigo de 27/12. **Retira** da main os scripts `e2e:banco-local`, `check:edge-config`, `test:rls:scratch`, `db:check:edge-version`, o `--strict` de `check:page-content`; **rebaixa** `@hookform/resolvers` (7.0.29 → 7.0.22), `@tanstack/react-query` (5.108.9 → 5.108.8) e `@tanstack/react-virtual` (3.15.4 → 3.15.3). Trazê-la regrediria a main. |
| #799 | `claude/chore-plano-marca-etapas-261227-0230`   | REPETIDA — obsoleto, não resgatar | Mesmo `package.json` da #809 (o ramo aponta para o mesmo blob `97e659d6f`), logo o mesmo veredito: snapshot antigo que regride a main.                                                                                                                                                                                                                         |

## F4, F5, F6 — pendentes

| fonte           | estado      | por quê                                                                                |
| --------------- | ----------- | -------------------------------------------------------------------------------------- |
| F4 ramos locais | pendente    | 288 ramos locais e 208 remotos fora da main; a lista de PRs cobre a maior parte deles. |
| F5 stash        | pendente    | `git stash list` a conferir; `stash drop` proibido, então nada foi perdido.            |
| F6 reflog       | consultável | `reflog expire` proibido desde 30/12; o histórico está intacto para consulta.          |
