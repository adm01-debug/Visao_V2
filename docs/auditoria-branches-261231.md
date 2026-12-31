# Auditoria de branches — 31/12/2026

Branch padrão: `main`. Inventário medido em `77205aa17` (árvore `82e392c88`): 222 branches além da `main`.

- **135 excluídas**: conteúdo provado na `main`.
- **56 mantidas**: falta algo, ou não deu para provar.
- **31 ativas**: commit nas últimas 24 h na hora da medição; não foram tocadas.

Nenhuma PR aberta era de branch excluída, então nenhuma PR foi fechada.

## Como cada branch foi provada

- **P1**: `git rev-list --count main..B` = 0.
- **P2**: `git merge-tree --write-tree main B` sai com 0 e devolve a árvore da própria `main`.
- **H `C` → `X`**: o mesmo teste P2, feito contra o commit `C` da `main`, devolve a árvore de `C`: ali a branch já estava inteira na `main`. O que difere hoje foi mudado depois por `X` (até 3 commits, os que mais mudaram). Sem `X`, todas as linhas da branch continuam na `main`.

As exclusões usaram `updateRefs` com `beforeOid`: o GitHub recusa se a ponta não for o SHA analisado. Para restaurar uma branch, crie a ref de novo a partir do SHA da lista.

## Trabalho perdido que foi recuperado

- **#1013**: teste do alerta de pessoa bloqueada. O commit `4dacb33a8` subiu 94 s depois do merge da #895 e ficou de fora. Depois do merge, a branch de origem passou em P2 e foi excluída.
- **#1014**: descoberta de câmera e importação de posições PTZ mandavam a senha cifrada para a câmera. O resíduo veio de `claude/fix-dono-da-midia-nas-edges-261228-1655`. Junto foi corrigido `isEnvelopedSecret`, que não reconhecia a senha no formato gravado pelo Postgres (base64 com quebra de linha). O merge não publica as funções.

As duas branches de trabalho (`claude/test-rostos-tempo-real-261231-1155`, ponta `8d9a22790`, e `claude/fix-senha-ptz-onvif-261231-1200`, ponta `b6a0ba237`) foram apagadas após o merge. A deste relatório (`claude/docs-auditoria-branches-261231-1230`) também é apagada após o merge.

## Não verificado

O banco e as funções publicadas em produção não estavam acessíveis nesta sessão (`Invalid access token` na API e sem permissão no conector). Por isso toda branch com resíduo em migration ou edge function ficou mantida, mesmo as que já estiveram inteiras na `main`.

Cinco branches com edge function no resíduo do `merge-tree` (conflito com mudanças posteriores da `main`) tinham sido excluídas e foram restauradas no mesmo SHA: estão nas mantidas, marcadas como "restaurada". Comparadas linha a linha, nenhuma tem conteúdo que falte na `main`, fora 3 vírgulas de formatação em `cors_test.ts`; falta só a conferência no deploy.

## Achados fora do escopo

- `main` com CI vermelho antes desta auditoria: teste de fumaça de `/analytics` (404) e `npm audit` (2 altas).
- `deploy-edges.yml` depende de aprovação do ambiente `production`; a #1001, aberta, relata que o job também falha por falta do token no nome que o CLI lê.

## Excluídas (135)

```text
SHA da ponta                             branch | prova | PR
4fa165198fd4c865b237c9bd254bdba11337126d claude/chore-E011-fecha-verificado-2612271550 | P2 | #812
ea7dcf36d423e78a7632e5a2e1bd8948cc9e26dc claude/chore-E044-fecha-rbac-papeis-2612271820 | H 7a331cf82 → b4eeb521c | #821
5ddba9fc37938458f34de6ff076408c4a800eba9 claude/chore-E049-login-google-removido-2612272330 | H 9f5b51880 → b4eeb521c | #819
033eb5355796f6f09f201fb8c47a2f3077e5451c claude/chore-E072-apaga-orfaos-painel-2612271700 | H 605e6f5ef → fed1e570c 5d52b2e1c b4eeb521c | #815
55ce732f9a5d10d7082672a70274e38009a6b85b claude/chore-E081-apaga-modulos-sem-uso-2612272350 | H 93ba1bfc8 → 5d52b2e1c | #820
d7cd118ca17286502cfa7ff9aee8fe2fa52c931d claude/chore-E082-E083-E191-E193-2612272240 | H 6e0bea598 → fed1e570c 5d52b2e1c ac70c0fb8 | #837
005fe2b2b5e82c9cbe9b0d5567854a842fbd5dc5 claude/chore-E084-analytics-morto-2612271825 | H ac70c0fb8 → e39ab7d4e 93ba1bfc8 | #822
50b42e76283b78dc350a95769ee0d4e8cb5b74fc claude/chore-E172-any-e-strict-2612271850 | H e87a3c306 → 6e0bea598 4a10bed2c e7fad1030 | #828
26d31d7039bd346e02a211cdd55fe0aeaf22eda1 claude/chore-E173-remove-i18n-morto-261226-1700 | P2 | #796
4dde852a675f7b4e2e1ac8ddae098ef7f4660940 claude/chore-P200-E015-mapbox-teste-261226-0520 | P2 | #761
92fb3e07549323cb8d65c082103a8d109d80c195 claude/chore-P200-E080-deps-sem-uso-261226-2230 | H b97915927 → e4cb32556 e87a3c306 bb161637f | #791
780d01039ac954d367d03fff11d88062a75e70ec claude/chore-P200-csv-E010-E020-261225-1800 | H cf506d03b | #751
51d8e08676f91809d1c3afcae81885dfc1e5d183 claude/chore-P200-csv-onda1-261226-0540 | H 133beede1 | #762
528c1151d82d2347a6d3d4c03a3408472b7c6bb0 claude/chore-marca-etapas-provadas-2612281750 | H 51b8838e5 | #863
f3d32e9da4e3d6475c3a28654ef2eda927475ed6 claude/chore-pausa-expurgos-261225 | P2 | #736
9c996a95afffcd475e2e97dc73f0a322e75dffe1 claude/chore-plano-marca-e176-e177-261227-0540 | H 7cf73d630 | #802
ddab21b04aee389e6f1955d00b8373144313e48d claude/chore-plano-marca-e179-e183-2612270900 | P1 | #809 fechada
74cbdc5ef98555cb1ed9cbc68975b50f0fed85bb claude/chore-plano-marca-e180-e181-261227-0750 | H 9581bfc1c | #805
ddab21b04aee389e6f1955d00b8373144313e48d claude/chore-plano-marca-etapas-261227-0230 | P1 | #799 fechada
0320d135f32622744809a121fdb30f840e2fc647 claude/ci-pr-sem-verificacao-repetida-261227-1250 | H 55c771b82 → bc60f62ba | #839
b6c8bbef58e73213a47a27bace771d18beca0b92 claude/docs-E078-estado-migrations-producao-261226-2150 | P2 | #789
db08449018f4232c29f653c10e4c3a78e6bcde7e claude/docs-E173-E175-verificadas-2612272100 | H bb161637f → 489426ca3 638d9a219 e4cb32556 | #829
91d4319e4cc60eb30088ad7812908d322c2ed838 claude/docs-E174-remove-guias-mortos-261227-0140 | P2 | #797
3e85450d480fb09a699f16e3d4d998d791bcf32b claude/docs-E175-guias-banco-261227-0200 | H e848bd2e4 → fdea5f560 c8349e475 9a1809789 | #798
c3657ffe5a3183203110ea803355789888352697 claude/docs-E176-guias-api-sdk-261227-0400 | H 09a4f288f | #800
39ea0543abdac8ddf4264ac7c609f4e22daa75a3 claude/docs-E179-runbooks-armazenamento-2612270830 | H 55382346c → bc60f62ba 48f740ef7 | #808
a96e6dc42e8319fa1cfd5185b22192a3c1b84621 claude/docs-E180-guias-deploy-261227-0550 | H 9c5f8796f → bc60f62ba 4397ff2a6 448d08f51 | #803
8a8ae84629a952cde9b4a9d0dab8b96ba6280120 claude/docs-E181-guia-ci-261227-0600 | H bc60f62ba → 79e4d1ec4 | #804
d026a0f652ae161006d644f52a9d55debe3cd7d6 claude/docs-E183-guias-de-teste-2612270800 | H 5b985413c → bc60f62ba | #806
70e7fc51108550b3e123f3a477950737bc161a45 claude/docs-E183-guias-teste-2612272215 | H c8349e475 → 638d9a219 5b985413c | #830
dcddce2bc301740366890cb5205fc46f27d7807f claude/docs-P200-E001-E002-261225-1220 | H 319940228 → 502752597 2ba26bcf4 | #737
740eb508b59f928e9aa704a710fdd857292f7eaa claude/docs-P200-E006-endereco-oficial-261226-0600 | P2 | #763
a69be9b681e75bdfd62bc8bb975866f558ef5b0b claude/docs-P200-E027-verificacao-onda1-261226-0620 | H c8015b1d3 → 3955db9bc | #764
710901c5488d7ed2245586c9dadd6534582a593d claude/docs-P200-csv-etapas-261227-0010 | H 6c2a13278 → b55621016 | #792
7df7dc4eb9fd563fcff0981702af17970c034504 claude/docs-auditoria-orfas-2612281830 | P2 | #867
89f7669982b8acd14aee51ca03938c9a164f984b claude/feat-E049-tira-google-lovable-261226-1400 | H 766a7039a → 8c227419b | #780
80f333699a6485469874db29dd12210364c40b8a claude/feat-E091-faceapi-lazy-2612271820 | H c4fe63987 → b4eeb521c 35d864603 | #823
1cce730d778c16476bbfab97d92028ef8d9b8523 claude/feat-E154-modelos-locais-2612271840 | H 829ca4deb → 5d52b2e1c b4eeb521c | #824
87f0593dd52dfcfd22723fab9cb5448d279bfba3 claude/feat-P200-E028-mfa-fatores-261226-0720 | H 19217938a → 3955db9bc | #767
6b9b266d6d815edc676b6ec7198a93345e618516 claude/feat-P200-E050-apagar-gravacao-261226-0855 | H 6cb477130 → 0c4b22b4d | #775
e162000191450867b845e74818648628781948ea claude/feat-conta-bloqueia-sem-apagar-261229-0820 | P2 | #941
f68fcee8fc03ac224873772a752517d783a4b708 claude/feat-ia-por-camera-261227-1753 | P2 | #858
1ce81fb625a6a66a4b513619cc8f83981c531be5 claude/feat-meu-perfil-dados-reais-261229-0900 | H 32ae867c7 → 3d244412e | #942
24ecb2054647ed53bde9542065f5fd09f1fc98fc claude/feat-meus-dados-desligado-261228-1745 | H d81a7fac6 → 48f740ef7 32ae867c7 | #865
39fbce07c5c5c03b10fcd32d95875a2f5e7c6ed7 claude/feat-rotas-por-area-2612281655 | H cf38c1199 → 6fa121857 | #862
d65bb7e46a1c3dfc44c1841d05008b2b2a99c3fd claude/fix-E012-configuracoes-sem-duplicar-2612271555 | P2 | #813
40faa9944d9ed88b98318baa8b630b7044360e2a claude/fix-E052-avisos-sem-fingir-sucesso-2612272100 | H a3e1d6e94 → 35d864603 e87a3c306 b4eeb521c | #816
c4abb4591a8002aab9a4ac0124bec280fe27cc26 claude/fix-E184-inventario-semanal-2612270810 | H ba4aabb1a | #807
d5b1816777d5bd62227160794db0505d6d312900 claude/fix-P200-E007-guias-agentes-261225-2230 | H 502752597 → db9069668 | #758
1f1066b5173a5bf65c8ea121c22e7adf65bf941c claude/fix-P200-E008-teste-canal-261225-1430 | H 0ced4b48e | #739
9c75ef87be4f34bc946c10359e18f907d27eba7c claude/fix-P200-E009-teste-stream-261225-1235 | H d292c8a03 → b97915927 | #740
7c53d15cbc698256034748f59665cc14292c1cb8 claude/fix-P200-E010-confianca-epi-261225-1400 | H 6e040b9b7 → b97915927 | #742
844af44083738a6fa064aeecebf49b05c3dc074c claude/fix-P200-E012-config-duplicada-261225-1450 | H 4fabfefa4 → 088ea6afe | #743
966a6815b8aa4d9d4294f208ec5cb26fff7ba237 claude/fix-P200-E013-sem-medicao-261225-1500 | P2 | #744
5f7883e4bf275ec6ad2263ec06350c01c229bec3 claude/fix-P200-E014-menu-metas-261225-2345 | H b81cff720 → cf38c1199 | #759
bd9d4a64e5a6a2ccac4e2032516c2892ec762e09 claude/fix-P200-E015-mapbox-get-261225-1520 | P2 | #745
1450f2c7f53636d53d148d59a7d0612bc25f15fa claude/fix-P200-E016-heatmap-centro-261225-1540 | H 117e542bf → b97915927 | #746
1a5db3aa03d039fef4ba23e26c4d4ab73526c5b7 claude/fix-P200-E017-miniatura-assinada-261225-1610 | P2 | #747
1fb53c34d45bfbca71fa85b043c82436221e0016 claude/fix-P200-E018-instalacao-agente-261225-1625 | P2 | #748
98e0c3230eeb2eea8016aced118f0b502e66be9d claude/fix-P200-E019-version-json-261225-1640 | P2 | #749
bc907b9a488c6d461651d607ccbdd88820117e9f claude/fix-P200-E022-rate-limiter-261225-1900 | P2 | #753
70e58d1c99a34ac35d9eeca3da9af215f4ac5e78 claude/fix-P200-E023-arcface-banner-261225-1930 | P2 | #754
10c5b5d3d6e54879d853309f9c1d9a9ff28df1f2 claude/fix-P200-E024-precos-261225-2000 | P2 | #755
738b93b2e947272e0b67fd12640ce544b34170a7 claude/fix-P200-E025-alertmanager-261225-2100 | H 79110b2bb | #756
797f065598226bbe7c5a7cd7cd925ff08bd9d633 claude/fix-P200-E026-docs-261225-2200 | H 2165b0833 → 48f740ef7 | #757
f07869f83b9fd5540d9bae6d93d00e61b4f49387 claude/fix-P200-E032-csp-script-261226-0700 | P2 | #766
e22a245e0edfeb4683df6c8f2dda7ce04d2b69ca claude/fix-P200-E045a-domutils-override-261226-1100 | H f55a06512 → 489426ca3 bb161637f | #786 #777
4177c6139e6e807c068687c7778485141c317691 claude/fix-acentos-alertcard-261226-0510 | P2 | #760
bc71e83ea50308fda438ea7a9d6492197afef2e0 claude/fix-dominio-morto-k8s-doc-261225-1500 | P2 | #728
e1b7af2f0ce6e994507f5f114a366420bea022c2 claude/fix-erro-de-rede-sem-caminho-2612281845 | P2 | #868
3723e97569d7e3967fb46a7e6ae297efc23bc754 claude/fix-fluxo-publicar-inicia-261229-1045 | P2 | #944
8c37e4ccb6044987c1581da4ab5643c9b7cbe935 claude/fix-funcoes-nao-sobem-261227-1622 | P2 | #847
859508299d389d52e78fb8cfaecfc00b95f17047 claude/fix-hook-graphify-261226-1313 | P2 | #795
a22872ba3799b163f73c7f864c8c2c666e8ee009 claude/fix-imagens-link-assinado-codigo-261226-1220 | P2 | #793
b9e92fced43bb0de217c94f8dddd420891107125 claude/fix-main-verde-261227-1647 | H e4cb32556 → 489426ca3 73ccec82a | #850
3d41c8039dfb5569a467262002f1730b76ef6ae6 claude/fix-mapa-migrations-registro-2612271610 | P2 | #844
1a338b4d5ca022b4ba5ebf619d45878e7f31dc6d claude/fix-mensagem-tempo-esgotado-261229-0745 | P2 | #939
c0fdde22b5e5c8209cf40decaabbeede970ef680 claude/fix-migrations-papel-limite-261227-1728 | P2 | #851
c042026bb5ee317a934a8d3cfbb3d882015d8000 claude/fix-migrations-versao-duplicada-261226-2130 | H d814f3fc7 → 51b8838e5 | #788
50362020f77460dcbd4ead2ea8fec1cca9b74fa9 claude/fix-painel-filtro-atencao-261227-1610 | H e39ab7d4e | #852
465ca407e3ffb60f957da9932e43d5f4adec9155 claude/fix-papel-com-autor-261227-1743 | P2 | #853
400636483597ba7f5dca3878464523b36a061d20 claude/fix-plano-csv-deslocado-2612271605 | H b4eeb521c → 8b4b1cc0d 10ff3c4f7 | #843
e4d670d8384f529691ff950964135a66ae6245ce claude/fix-prettier-main-2612271535 | P2 | #840
ed03921d2be5a3fa07ef0ec479b79ae7d540fcc0 claude/fix-promote-test-login-261227-1629 | P2 | #848
216ca8bf126c1d112ffb4d645e9a1e205b9c807a claude/fix-restaura-codigo-nao-ligado-261227-1558 | H fed1e570c → 3ccf27cdd c667dcb3b 0c4b22b4d | #845
a32735e8f7f423b921fcfe7d05eea7c827123c7f claude/fix-silences-render-261226-0710 | P2 | #765
136d5d52d7877d48f7b7d864228d164d8b9b6acf claude/fix-slo-alvo-producao-261225-1300 | P2 | #727
fbc0c7ed393576e86cf7d492ce418f4cf9663ad9 claude/fix-timeout-workflows-release-261224-0210 | P2 | #713
d62d88ba72ddcbf0e6674767b267ce08ae33129b claude/fix-workspace-docs-261226-2115 | H 8c227419b → bb161637f | #787
8c1d418cbfdd5a21cb0c5dc83906ef0faad9593d claude/infra-fila-ci-261226-1550 | H db9069668 → 4397ff2a6 | #810
1da43b3095edbfd26a92d92c0f81831ced613cc9 claude/infra-trava-aprovador-publicar-261229-0800 | P2 | #940
84b46d53e26bc8cc94abc9b3b04a3ad68a03df4b claude/infra-vercel-sem-previa-261226-1841 | P2 | #825
f7880a24eb4ab2352cf8ca31969f214997c36e07 claude/test-P200-E043-cobertura-app-261226-1000 | H f81d65d77 | #776
f61766be7d3b57337a2121d88f73c3e5a26ac8e8 claude/test-P200-E044-rbac-e2e-261226-1200 | H c92f124d2 → e4cb32556 3de281c24 3955db9bc | #779
552e404ce5b645110bb97ded32426f3648bb3fc2 claude/test-alarm-treatment-261225-1845 | H f0b64cf59 → b97915927 e87a3c306 | #732
c6034bc5c1a1b21234306ed52e90d53a308b8c60 claude/test-arm-disarm-261224-2030 | P1 | #704
fc92d623c012148763f0f99a3dbcb84b9b989d15 claude/test-idle-timeout-261225-1600 | P2 | #729
09e62efa659866b93fe08b8cdf69053bdb3f58e7 claude/test-online-rule-log-261225-1905 | P2 | #735
e988e004dec951ca14c4ad768a97b33f82f76f8e claude/test-panic-button-261225-1800 | H 6ce9beb8e → b97915927 e87a3c306 | #731
47e455a49836800a87e4d5244fde015a1414b66b claude/test-unsaved-changes-261225-1700 | P2 | #730
38e80f147237623b66118d982f0be25d330e6e33 computador_local | P1 | —
6e1cee053b793616f3a24758d3c0ff1fd18e99eb copilot/cartao-de-pessoa-nao-redesenha-261229-2330 | H bbfbc2eb1 → 25fa46bee | #872
74e06010a915ef15e30eeb9278c256a247704055 copilot/chore-e074-pecas-mortas-261229-0900 | H 73ccec82a → 489426ca3 4397ff2a6 be0077317 | #903
49b6b50a81f4486b39b3783a5b23335e283f057f copilot/chore-e080-deps-mortas-261229-1000 | H 489426ca3 → 4397ff2a6 be0077317 25fa46bee | #905
56106bf61485f72a837e755b4c50b98218f87434 copilot/chore-marca-e134-261229-0400 | H 96ad75a9e | #898
bf2e2c94ab2ff18807706be537c6a4bbbf6ea4e6 copilot/chore-marca-e143-261229-0700 | H b55621016 → 3c55ee95d | #907 #900
2fb3214b44b742a798d16f9a518ecb0f73341d93 copilot/config-reconhecimento-ao-vivo-261230-0120 | H 43e45e18b | #876
5f9a7e208ba827100cbbc1c5a032995d7e75c9ba copilot/docs-e107-uso-real-261229-1500 | H 57dcc9f8c → 25fa46bee | #910
8266b4b3346b1abebf70ceaf7ef718a47db28870 copilot/docs-e108-backup-medido-261229-1530 | H ea9d8ae94 → 25fa46bee | #911
5b5d23ac99701206d1ca69b7e85f35c28e941f35 copilot/docs-e113-estabilidade-e2e-261229-1430 | H 08334af39 → 25fa46bee | #909
a6fd6a04a101ca8e085a9dd9785732e431ebe465 copilot/e081-modulos-mortos-261230-0930 | P2 | #884
4419d715082fc577452c5d7ee1e357c0c7063b51 copilot/e097-remove-seeds-ficticios-261230-1130 | P2 | #888
84767edec8a9ceb0b92983e8c2a6623a19722fd9 copilot/e178-guias-ia-261230-1030 | H 6af595825 → 25fa46bee | #886
0d658abd58e924de0b93bef6e0d3655f935132e2 copilot/e188-guias-seguranca-261230-1200 | P2 | #889
30202f7903b29e59c64b27af9e434858f8086d96 copilot/e189-guias-monitoramento-261230-1100 | P2 | #887
1fd31dfba5467723a509cdd4392ab60c4fdc3806 copilot/e192-guia-desempenho-261230-1300 | P2 | #890
8aa28871a3c1bcecb79a9d75b15160293f039b9c copilot/e2e-estavel-261230-0430 | H 1e1152617 → 25fa46bee | #880
12cd3d6c84d132686c48e66bf33edb3be4ad12fd copilot/feat-e133-latencia-player-261230-1700 | P2 | #893
a0971d8695ae910fc4f5340c8307411af570a694 copilot/feat-e143-preview-path-261229-0500 | P2 | #899
f77548747b2f3fdba21c5d163d5f9b1cc23b6242 copilot/feat-e144-publica-camera-261229-1100 | H fa567898d → 4397ff2a6 be0077317 25fa46bee | #906
02265712ee45c372c794e38d8ccea37868f2d3c6 copilot/feat-e162-travamento-de-tela-261230-1630 | P2 | #892
773905de927977954b667c17508a751c666ea532 copilot/filtro-data-unica-261229-2255 | P2 | #870
15e6d4b35476b05576248f0e2a651561be01d817 copilot/fix-e044-rotas-minrole-261229-1400 | H 3de281c24 | #908
1fa429a733aca99b5d860700c7172a6ea85b8efc copilot/fix-e079-cobertura-261229-0930 | H 6fa121857 → 25fa46bee | #904
e58bd35513184007be14443df495638898b5f44c copilot/fix-e134-onconnect-261229-0230 | P2 | #896
4dacb33a80836b92dcd0270a176ad0d04da69bff copilot/fix-e135-lista-rostos-261230-1730 | P2 após #1013 | #895
fd6f62330eb57e5440df134aace6c1b71b8dfac7 copilot/plano-marca-e114-e115-261230-0900 | H 638d9a219 → 3eacf44c2 3c55ee95d | #883
f49db03b8253ad374fd436aef46ef377a87146e1 copilot/plano-marca-e133-e162-261230-1720 | H 3eacf44c2 → 3c55ee95d | #894
ac0269635d31b8f13d70d79efd65100dcdb551cc copilot/prova-etapas-2-261229-2350 | H 10ff3c4f7 → 638d9a219 | #873
1c955c86276194613fc452e3ae75dfba68320be9 copilot/prova-etapas-261229-2310 | H 70c6c4c8f | #871
10fe3af3f0e11e89bc1f59e0baa0afdb4698d24e copilot/prova-etapas-3-261230-0300 | H 6f871c7bc → 638d9a219 | #878
82fc5dfb821e18cd46ec0fe47f62ba3446e07108 copilot/suites-avisam-sem-medir-261230-0800 | P2 | #882
53007048d87dace2af0deac7a1f27070833095b1 copilot/tempo-ate-primeira-imagem-261230-0010 | H 6272c421f → 4a10bed2c 25fa46bee | #874
06425f79fe3f2b4e37d245d5546bf7dc1ee17f1b copilot/testes-reais-261230-0330 | P2 | #879
1ed7596ac5b9965d59c24f3c903c6f2f32aa1fa0 copilot/verificacoes-locais-corretas-261230-0040 | P2 | #875
```

## Mantidas (56)

"Já esteve na main em `C`" = passou no teste H; falta só confirmar em produção os arquivos citados (caminhos relativos a `supabase/`).

```text
ponta     branch | o que falta | PR
87d8f2a4a claude/chore-E041-auth-medicao-261226-1700 | já esteve na main em 8b255f44d; conferir functions/_shared/rateLimiter.ts +10 | #783
b68226a8c claude/chore-E047-limpa-rastro-lovable-2612272300 | já esteve na main em c611c9e51; conferir functions/camera-ptz-control/index.ts | #818
147bc245d claude/chore-E177-remove-simulacoes-mortas-261227-0500 | apaga 87 arquivos que a main ainda tem e usa (package.json:141-142); nenhum commit da main substitui | #801 fechada
e903bf1e9 claude/docs-E032-E041-E043-E065-2612272350 | versão própria de scripts/mapa-migrations.mjs e docs/estado/17-MAPA-MIGRATIONS.md nunca entrou; a main tem outra (d814f3fc7) | #838
87d8f2a4a claude/feat-E035-rate-limit-banco-261226-1800 | mesma ponta da E041 | #784 fechada
6ef6c9470 claude/feat-E037-destinatarios-servidor-261226-1900 | já esteve na main em 311337bac; conferir functions/send-alert-notification e send-telegram | #785
a9a138b13 claude/feat-E040-cors-origens-261226-1600 | restaurada; já esteve na main em 20cdd5510; functions/ _shared/__tests__/cors_test.ts (3 vírgulas de formatação) | #782
202503bce claude/feat-E047-vision-so-siliconflow-261226-1500 | já esteve na main em 66919c328; conferir functions/_shared/visionProvider.ts | #781
c3990a946 claude/feat-E185-rotas-por-area-2612270930 | resposta da D03 em docs/plano-execucao-2026-12-25/decisoes.md (docs fora do escopo) | #811 fechada
967a510c6 claude/feat-P200-E029-mfa-admin-261226-0750 | já esteve na main em 4b00c9169; conferir functions/admin-users/index.ts | #770
59c835474 claude/feat-P200-E030-alerta-papel-261226-0810 | já esteve na main em 872c9b9df; conferir migrations/20261226120000_alerta_mudanca_de_papel.sql | #772
93c5d5408 claude/feat-P200-E033-auth-unificado-261226-0800 | já esteve na main em e7b337ee2; conferir functions/_shared/auth.ts +2 | #771
5c3abfc46 claude/feat-P200-E034-auth-ia-261226-0740 | já esteve na main em 0ab0c91f2; conferir functions/_shared/auth.ts, analyze-image +5 | #769
6c6bb1f4f claude/feat-P200-E038-permissoes-finas-261226-0830 | já esteve na main em 23799a672; conferir functions/camera-ptz-control/index.ts | #773
546b3bb3a claude/feat-P200-E039-mascarar-pii-261226-0730 | já esteve na main em 17c041e8a; conferir functions/_shared/maskSecrets.ts, camera-credentials-vault +16 | #768
ba4987b7a claude/feat-alerta-mudanca-papel-2612271751 | DDL 20261227170000_alerta_mudanca_de_papel.sql | #842 fechada
b4c64e334 claude/feat-arquivar-cameras-banco-261229-1140 | DDL 20261229190000_cameras_e_pessoas_arquivam.sql | #947 aberta
e2e12b468 claude/feat-arquivar-registros-banco-261229-1135 | já esteve na main em 470bde2e6; conferir migrations/20261229170000_limpar_dados_arquiva.sql | #946
789265c79 claude/feat-arquivar-regras-banco-261229-1330 | DDL 20261229200000_regras_placas_e_esquemas_arquivam.sql | —
1163daa94 claude/feat-arquivar-regras-telas-261229-1330 | telas de arquivar regras e placas (src/hooks/useRules.ts, src/lib/arquivados.ts +9); dependem da DDL da linha acima | —
24f65106b claude/feat-camera-pessoa-arquivam-261229-1030 | DDL 20261229180000_cameras_e_pessoas_arquivam.sql; ArquivadosCard.tsx, donoDoRecurso.ts | #945
3a05cd020 claude/feat-convidar-pessoa-261228-1632 | restaurada; já esteve na main em bb908711f; functions/ admin-users, _shared/validation.ts | #859
b2f405b5b claude/feat-filtros-alerta-painel-261227-1734 | filtros de alerta em src/pages/DashboardV2.tsx + teste; #994 e #998 abertas mexem no mesmo arquivo | —
3e7c06705 claude/feat-limpar-dados-arquiva-261229-0930 | resíduo em edge function e em src/pages/NvrDetailPage.tsx | #943
d7ab709f8 claude/feat-meus-dados-proprios-261228-1745 | functions/_shared/portability.ts, DataExportCard.tsx, AccountDeletionCard.tsx | —
7ffbd6bb1 claude/feat-restaura-codigo-nao-ligado-2612281645 | já esteve na main em 60bb034d7; conferir functions/send-alert-notification/index.ts | #860
5679bb151 claude/fix-E056-token-telegram-servidor-2612271605 | já esteve na main em 1202dab0c; conferir functions/_shared/validation.ts, send-alert-notification +1 | #814
7a3e9d8f7 claude/fix-P200-E020-server-video-261225-1745 | restaurada; já esteve na main em f83ddae5a; functions/ rtsp-preview | #750
675b4527e claude/fix-P200-E021-relatorio-contagem-261225-1830 | já esteve na main em 5918291b8; conferir functions/send-report-email/index.ts | #752
f6f3ec34f claude/fix-cliente-sem-renovacao-261227-1801 | já esteve na main em a7e8f0aa9; conferir functions/_shared/auth.ts | #854
307604f58 claude/fix-crons-por-jobname-2612271740 | DDL 20261203210000_espalha_crons_startup_timeout.sql | #849 fechada
47873d5b5 claude/fix-dono-da-midia-nas-edges-261228-1655 | as 2 funções PTZ foram portadas na #1014; os outros 12 arquivos já estiveram na main; conferir o deploy | —
42c91b11f claude/fix-dono-midia-e-regras-2612281800 | restaurada; já esteve na main em fd413b6a2; functions/ nvr-recording-download, rtsp-preview, _shared/donoDoRecurso.ts | #864
10bf4e3d5 claude/fix-e2e-volta-a-iniciar-261229-1345 | CI: e2e-playwright.yml, scripts/e2e-banco-local.mjs; #999 aberta trata do mesmo | #949 fechada
57188fb02 claude/fix-erro-de-rede-sem-endereco-261228-1800 | os 12 arquivos já estiveram iguais na main; conferir o deploy das funções | —
4b5b01dad claude/fix-funcoes-conferidas-261228-1645 | já esteve na main em b0adc7d88; conferir config.toml +4 | #861
baaa0973a claude/fix-imagens-link-assinado-banco-261226-1220 | DDL 20261226151500_imagens_por_link_assinado.sql | #790 aberta
74368d881 claude/fix-prettier-arquivos-herdados-2612271615 | DDL 20261203210000_espalha_crons_startup_timeout.sql | #846
0ee690f79 claude/fix-prettier-main-261227-0030 | já esteve na main em 3955db9bc; conferir functions/camera-credentials-vault/index.ts +2 | #794
d5cf9c336 claude/infra-P200-E045b-bloqueio-ci-261226-1115 | CI: workflows de segurança | #778 aberta
644bcb208 claude/infra-deploy-edge-drift-2612271640 | CI: deploy-functions.yml | #841 aberta
1eca81bfa claude/test-E038-permissao-ptz-testada-2612272200 | já esteve na main em 810ec5174; conferir functions/camera-ptz-control/index.ts | #817
0908d980d claude/test-filtro-alertas-2612281820 | já esteve na main em 66d2a802b; conferir functions/send-alert-notification/index.ts | #866
f2d797baf copilot/apagar-workflows-vazios-261230-0630 | CI: workflows | #881 aberta
7dad5ac23 copilot/chore-e104-neutraliza-espalhamento-261229-0505 | DDL 20261203210000_espalha_crons_startup_timeout.sql | #926 fechada
8c2238576 copilot/docs-e110-avisos-supabase-261229-1600 | DDL 20261229160000_cofre_pgcrypto_no_search_path.sql | #912 fechada
056ababb7 copilot/dono-da-midia-261229-2240 | restaurada; já esteve na main em fd413b6a2; functions/ nvr-recording-download, rtsp-preview | #869
9736af22e copilot/feat-e122-lint-separacao-dados-261229-0705 | grande: 49 arquivos, migrations e scripts/lint-migrations.mjs | #919 aberta
7b5b0cdcb copilot/feat-e142-playback-auth-261229-0300 | autenticação do vídeo: src/lib/leituraVideo.ts, useHLSConnection.ts, webhook | #897 aberta
c2ef4a689 copilot/fila-210-261226-1739 | 33 arquivos da E116; colide com #994 e #995 | —
78dc868a1 copilot/fix-csv-etapas-remarcadas-261229-1015 | grande: 83 arquivos, inclui CI e .env de exemplo e produção | #938 fechada
6382c41cf copilot/fix-e073-contraste-261229-0730 | DDL 20261229120000_alerta_mudanca_de_papel_e030.sql | #902 aberta, #901
3068f4d5c copilot/infra-registro-migrations-261229-2125 | DDL 20261229190000_registro_de_migrations_conciliado.sql | #955 fechada
ad2c4f548 copilot/remover-tabelas-mensais-vazias-261230-0210 | DDL que apaga tabelas: 20261230021000_remove_particoes_soltas.sql | #877 fechada
d829d8537 dependabot/npm_and_yarn/storybook-88d4a7f356 | branch de bot | #834
605d6aafd fix-mig788 | 8 arquivos nunca estiveram na main, incluindo resolve-camera-url, stream-health-probe e validate-rtsp-stream | —
```

## Ativas (31)

```text
ponta     branch | último commit (UTC) | PR
e2dac9ab3 automation/graphify | 12-31 06:30 | #1003 #963
51d73f287 claude/fix-metricas-sem-teste-261230 | 12-30 14:49 | #972
dee35f8fb claude/infra-fluxo-de-migration-261229-1245 | 12-31 00:54 | #948 aberta
cdd5e5a1d copilot/chore-desfazer-3-migrations-301230-2300 | 12-30 17:46 | #982
d8d13d959 copilot/chore-gates-particao-311231-2310 | 12-30 23:31 | #991
f92a6a695 copilot/chore-lint-herdado-301230-1945 | 12-30 15:59 | #977
e07a81041 copilot/chore-resgata-912-doc-301231-0230 | 12-30 19:49 | #985
7da74e3b8 copilot/chore-volta-976-975-971-301230-2358 | 12-30 17:59 | #983
60ee89106 copilot/docs-inventario-garimpo-301230-2150 | 12-30 18:15 | #980
3a478b97f copilot/feat-e116-completa-964-301226-2053 | 12-30 21:10 | #986 fechada
fa4c0c92a copilot/feat-e116-completa-964-311231-2215 | 12-30 21:56 | #988 fechada
275aa4bdd copilot/feat-e116-completa-988-311231-2355 | 12-31 00:21 | #995 aberta
53f1325c0 copilot/feat-e116-trava-sem-exportar-260101-0420 | 12-31 01:18 | #998 aberta
b9f456324 copilot/feat-e128-lacuna-de-migrations-261230-1135 | 12-30 12:06 | #967 aberta
f6de4d217 copilot/feat-e128-registro-de-migrations-260101-0600 | 12-31 01:57 | #1000
e67df6648 copilot/feat-e185-email-por-visao-261230-1240 | 12-31 06:37 | #969 aberta
b88feb9ce copilot/feat-e484-camera-desarmada-nao-avisa-301230-1740 | 12-30 18:35 | #971 aberta
8d1e6b422 copilot/feat-rate-limit-degradacao-260101-1100 | 12-31 02:57 | #1002
e4ce74483 copilot/feat-resgata-938-301230-2215 | 12-30 19:24 | #981
2a5e17572 copilot/fix-arquivados-indisponivel-301230-2225 | 12-30 22:27 | #989 fechada
f5321599c copilot/fix-camera-setup-auditoria-301230-1900 | 12-30 18:35 | #976 aberta
061856cb6 copilot/fix-crons-jobname-261230-1508 | 12-30 18:35 | #975 aberta
d1aadf3d6 copilot/fix-deploy-edges-token-260101-0930 | 12-31 02:44 | #1001 aberta
00e20e5b7 copilot/fix-e116-completa-merge-311231-2345 | 12-31 00:21 | #994 aberta
a8560f6d0 copilot/fix-e116-tira-exportacao-311231-2245 | 12-31 00:12 | #990
e6e59328d copilot/fix-e185-desfazer-e-mascara-311231-2325 | 12-30 23:06 | #992
428c906cf copilot/fix-e2e-banco-local-260101-0500 | 12-31 03:18 | #999 aberta
2bdeffc28 copilot/fix-e2e-storage-key-260101-1500 | 12-31 04:22 | #1006
d75884fbc copilot/fix-excluir-arquiva-947-260131 | 12-31 06:38 | #1012 aberta
7479fbaa7 copilot/fix-smoke-analytics-311231-2105 | 12-30 21:42 | #987
2512d5a4a copilot/infra-trava-deploy-edges-261230-1100 | 12-30 11:11 | #966
```

Criada por outro agente depois do inventário, também ativa e não tocada: `claude/fix-nvr-detalhe-nao-abre-261231-1325` (ponta `95b33d25a`).

## Segunda revisão, 2026-12-31: o que se perdeu e o que faltava terminar

Pergunta: alguma das 155 branches excluídas tinha trabalho de outro agente, mesmo parcial, que não está na `main`?

**Nas branches excluídas, não.** Cada linha que não está na `main` de hoje já esteve nela e saiu depois, por um commit da própria `main`. As 155 pontas seguem recuperáveis pelo SHA das listas daqui (135) e de `auditoria-branches-261231-producao.md` (20).

**Na `main`, sim.** Três buscas em todo o histórico desde 1º de dezembro (arquivo que voltou a uma versão antiga, linha nova apagada por outra PR, função exportada que sumiu) acharam perda causada por outras PRs, não pelas exclusões:

| O que se perdeu ou ficou pela metade                                                                 | Origem                                                          | Situação         |
| ---------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- | ---------------- |
| Arquivar com motivo e desfazer, nas Configurações; aviso de arquivados; API que lê antes de arquivar | a #1008 partiu de base antiga e desfez partes da #943 e da #993 | #1022            |
| Botões de remover patrulha e regra de detecção                                                       | #1008                                                           | #1023            |
| Arquivar alerta, um ou vários                                                                        | a #1008 tirou o excluir sem pôr o arquivar                      | #1024            |
| Filtros de alerta no painel                                                                          | branch parcial `claude/feat-filtros-alerta-painel-261227-1734`  | #1025            |
| Número que liga o registro da tela ao do servidor                                                    | devolvido pela #845, apagado pela #884                          | #1026            |
| Busca destacada, ver status e botão Remover no cartão da câmera                                      | tabela de `15-ORFAOS`; o Remover nunca teve ação                | #1027            |
| Aviso de arquivados em seis telas                                                                    | limite escrito na #943                                          | #1028            |
| Ver e trazer de volta veículo arquivado                                                              | a função existia no banco e nenhuma tela chamava                | #1029, com banco |
| Alerta da análise contínua sem vínculo com a câmera                                                  | achado na revisão                                               | #1030            |
| Modo de teste não segurava o Telegram de veículo bloqueado                                           | achado na revisão                                               | #1031            |
| Cadastro de veículo visitante sempre recusado                                                        | achado na revisão                                               | #1032, com banco |
| Favoritar gravação e marcar como vista                                                               | tabela de `15-ORFAOS`                                           | #1033, com banco |

O Remover câmera só age onde o banco arquiva câmera. Até a migration da #1012 rodar em produção, ele recusa e explica.

### Fora de propósito

- **Exportar em massa e baixar ou excluir gravação:** retirados por várias PRs que citam a mesma regra do dono ("guardar tudo, nada de exportar em massa"). Ficam fora até ele dizer o contrário.
- **`lib/testMode/isTestModeActive` do navegador:** o servidor já decide o modo de teste. Marcar o alerta no navegador faria a fila de regras pular o alerta e esvaziaria o relatório do teste.
- **Motivo da gravação:** toda gravação é manual hoje; o selo diria sempre a mesma coisa.
- **`cacheUtils`, `resilience`, `Thumbnail`, `motionVariants`:** há equivalente em uso, ou só mudaria a aparência. Continuam no histórico.
- **`EnhancedCameraGrid` (N-011), `hooks/settings/types` e `streamingTypes`:** só desenho ou tipos, sem função que tenha existido para o usuário. São pedidos novos, não trabalho perdido.

### Verificado

As 12 PRs juntas, numa cópia local sobre `de9366639`: sem conflito, 3121 testes de 3121, tipos, formatação, `check:migrations` e build. As três migrations rodaram duas vezes cada uma numa cópia descartável da estrutura de produção, e a volta foi testada em duas delas (#1029 e #1033). Nenhuma foi aplicada em produção. As telas não foram abertas com login real.
