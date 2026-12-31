# Plano de 200 etapas: Visão V2

## 1. Cabeçalho

- **Sistema:** Visão V2, repositório `adm01-debug/Visao_V2`, branch base `main`
- **Auditoria usada:** `docs/estado/10-PLANEJADO-VS-IMPLEMENTADO.md` e os 12 anexos de `docs/estado/auditoria-planejado/`, HEAD auditado `36b1dba` (28/11/2026, com atualizações até 24/12)
- **HEAD atual:** `0c13374` (25/12/2026), 397 commits depois. As etapas foram escritas lendo o código deste HEAD; 🔄 marca as que citam arquivo alterado desde a auditoria
- **Data do plano:** 25/12/2026
- **Itens em aberto:** 343 (266 linhas da tabela e 77 derivados das outras seções e dos documentos 11 a 16)
- **Destino deles:** 280 com etapa, 20 só com decisão do dono, 43 excluídos com motivo
- **Etapas:** 200, sendo 46 com aprovação humana obrigatória (R3) · **Ondas:** 8 · **Decisões pendentes:** 46
- **Não é a mesma numeração** de `docs/auditoria-design/PLANO-150.md`, que também usa E001 em diante. Em branch e PR deste plano, use o prefixo P200 (exemplo: `claude/fix-P200-E047-slug-261226-0900`)

Arquivos lidos por inteiro (bytes): `10-PLANEJADO-VS-IMPLEMENTADO.md` 253134; `A1-produto.md` 43363; `A2-api-integracoes.md` 38507; `A3-frontend-ux.md` 35714; `B1-melhorias-pendentes.md` 51242; `B2a-planos-v16-v19.md` 21711; `B2b-planos-antigos.md` 39632; `B3-planos-v11-v15.md` 78721; `C-relatorios-entrega.md` 54608; `D-inventarios.md` 43399; `E-infra-ops.md` 45485; `F-estrategia-dominio.md` 31351; `G-estado-reverificado.md` 43357; `11-CREDENCIAIS-PRODUCAO.md` 18293; `12-SESSAO-2026-12-02.md` 11249; `13-TRIAGEM-ORFAOS.md` 60459; `14-BRANCHES-E-PRS.md` 34797; `15-ORFAOS-2026-12-17.md` 100434; `16-REPO-VS-PRODUCAO-2026-12-18.md` 10418; `BANCO-ESTADO-REAL.md` 12881; `ESTADO_ATUAL.md` 23420.

Não verificado ao planejar: o banco de produção (sem conector do Visão na sessão) e o site no ar (endereços fechados pelo login da Vercel). O que depende disso está marcado ⚠ e começa em E002 a E005.

## 2. Resumo para o dono

1. O Visão tem muita coisa construída, mas ainda não provou o principal: vigiar uma câmera real. A onda 6 faz isso, do cadastro ao aviso.
2. Antes, a onda 1 tira da tela números, promessas e erros falsos, e corrige os guias que os agentes leem.
3. A onda 2 fecha acesso e privacidade. A onda 3 faz os avisos chegarem e as rotinas rodarem.
4. A onda 4 liga ou apaga peças prontas que ninguém usa. A onda 5 arruma banco, publicação e testes.
5. As ondas 7 e 8 completam o que falta e deixam o sistema mais leve e bem documentado.
6. Depende de você: 46 decisões (seção 3) e o seu sim em 46 etapas que mexem em banco, acesso, testes automáticos ou servidor.
7. Também depende de você ter uma câmera IP e um computador na mesma rede para a onda 6.
8. Sem resposta, cada decisão tem um caminho seguro, e só as etapas dela ficam paradas.

## 3. Decisões pendentes

Opções, custo, risco e caminho seguro de cada uma estão em [decisoes.md](decisoes.md).

<!-- prettier-ignore-start -->

| Nº | Decisão | Etapas bloqueadas |
| --- | --- | --- |
| D01 | Como você quer ser avisado quando o Visão cair? | E025, E070, E128, E129, E189 |
| D02 | O sistema vai ser publicado só pela Vercel ou você quer manter outras hospedagens preparadas? | E086, E126 |
| D03 | Podemos reorganizar os maiores arquivos do sistema, sem mudar nada na tela, para reduzir erro em mudanças futuras? | E185, E186, E187 |
| D04 | Qual motor de reconhecimento facial fica valendo? | E023, E155 |
| D05 | Onde vai rodar o servidor que recebe o vídeo das câmeras? | E140, E150 |
| D06 | O site do Visão pode abrir para qualquer pessoa, mostrando a tela de login do próprio sistema, sem pedir conta na Vercel? | E006, E127 |
| D07 | As telas Produtividade e Metas por colaborador devem continuar no menu, mesmo sem o sistema medir a equipe hoje? | E014, E123 |
| D08 | O login com Google deve continuar existindo? | E048, E049 |
| D09 | Podemos apagar 108 tabelas vazias que sobraram de uma tentativa antiga de dividir o histórico por mês? | E120, E121 |
| D10 | O teste automático de permissões do banco deve usar um banco temporário ou a senha do banco de produção? | E124, E125 |
| D11 | Onde os testes automáticos de tela devem gravar, em vez do banco de produção? | E105, E106 |
| D12 | Por onde você quer receber os alertas do Visão? | E059 |
| D13 | Quanto o site pode pesar e em quanto tempo deve abrir para barrarmos piora automaticamente? | E092 |
| D14 | Quais regras de senha e sessão valem no servidor? | E042 |
| D15 | Posso exigir mais testes aprovados antes de qualquer mudança ir ao ar? | E130 |
| D16 | Quer manter um catálogo visual de peças de tela (Storybook) para designers e programadores consultarem? | E087 |
| D17 | Você quer gravar as câmeras 24 horas ou só os trechos de alerta? | E159 |
| D18 | Depois de medir, como você quer detectar EPI? | E158 |
| D19 | Qual empresa pode receber as imagens das câmeras para a inteligência artificial analisar? | E047 |
| D20 | Quanto dado o sistema pode perder em um desastre? | E109 |
| D21 | Como numerar as versões do Visão? | E169 |
| D22 | O vetor do rosto deve ter uma cifra própria, além da proteção de acesso que já existe? | E026 |
| D23 | Quando uma câmera está desarmada, o que deve parar? | E069 |
| D24 | Os arquivos do reconhecimento facial no navegador podem passar a sair do próprio site, em vez de um serviço gratuito de terceiros? | E154 |
| D25 | Vale pagar para o sistema ler placas o tempo todo nas câmeras escolhidas, e não só quando alguém clica? | E157 |
| D26 | Administradores devem ser obrigados a usar o código do celular para entrar? | E029 |
| D27 | Qual e-mail recebe avisos de falha de segurança? | E188 |
| D28 | Quem deve ver as câmeras: só quem cadastrou ou toda a equipe da empresa? | E122 |
| D29 | Algum outro sistema ou painel de TV vai consultar a saúde das câmeras? | E085 |
| D30 | As correções de servidor podem ir ao ar sozinhas depois do merge? | E103 |
| D31 | Quando apagar o projeto antigo da Lovable? | E193 |
| D32 | Quer pagar uma ferramenta externa (Sentry) para acompanhar erros da tela? | E084 |
| D33 | Em qual máquina, na mesma rede das câmeras, instalamos o primeiro agente? | E148 |
| D34 | Onde as gravações contínuas devem ficar para aparecer no sistema? | E160 |
| D35 | O VISÃO vai ser vendido para outras empresas agora? A página pública de preços promete planos, SSO e SLA que não existem. | E024 |
| D36 | Quem pode apagar uma gravação pela tela? | E050 |
| D37 | Você tem ou vai ter algum equipamento ou serviço que precise conversar com o VISÃO, como catraca, alarme por MQTT, Slack ou SMS? | nenhuma |
| D38 | Você quer algum destes três recursos de vídeo agora: falar pela câmera, telas com 25 ou 36 câmeras, ou criar usuários dentro do NVR? | nenhuma |
| D39 | Outras empresas vão programar em cima do VISÃO, com pacote público, extensões e endereço próprio de API? | nenhuma |
| D40 | O sistema deve avisar quando um objeto some de uma área e mostrar quem estava por perto? | nenhuma |
| D41 | Quando ligar a trava que compara fotos das telas e reprova mudança visual não prevista? | nenhuma |
| D42 | O código do Visão deve continuar liberado para qualquer empresa usar e vender? | nenhuma |
| D43 | O código do Visão deve continuar aberto para qualquer pessoa na internet? | nenhuma |
| D44 | Quer medir quantas câmeras ao mesmo tempo o sistema aguenta? | nenhuma |
| D45 | Você topa conferir, em linguagem comum, um rascunho das regras do negócio do VISÃO (quem pode o quê, prazos, exceções)? | nenhuma |
| D46 | Por quanto tempo guardar no GitHub as 440 cópias de trabalho antigo que já foram conferidas e não têm nada inédito? | nenhuma |

<!-- prettier-ignore-end -->

## 4. Regras globais de execução

1. Uma etapa por vez por agente. Antes de começar, marque no CSV "em andamento — agente — data/hora"; não pegue etapa já marcada por outro.
2. Liste as PRs abertas. Se alguma toca os mesmos arquivos, **pare e reporte**: não trabalhe em cima dela nem abra outra.
3. Branch nova a partir da `main` atualizada: `<prefixo>/<tipo>-P200-E<NNN>-<slug>-<AAMMDD-HHMM>` (tipo: fix, feat, chore, infra, docs). Nunca commit na `main` nem em branch de outro agente. Antes de cada push, confirme que o último commit da branch é seu.
4. Diff mínimo: só o que a etapa pede. Outro problema vai para "Achados fora de escopo" (seção 9), sem correção.
5. Commits curtos com o prefixo do tipo aceito pelo commitlint do repositório, assunto em minúscula e sem ponto final. A PR traz etapa, IDs da auditoria, o que mudou e o que foi verificado de verdade.
6. R3 (banco, dado, permissão, segredo, CI, infra, custo, arquitetura): abra a PR e **não mergeie** sem aprovação humana registrada (quem e quando).
7. Nunca afirme que testou o que não rodou. Sem como verificar, escreva `não verificado — motivo`.
8. Ao concluir, marque os checkboxes, anexe a evidência, atualize inventário, matriz e status: ✅ concluída, ⛔ bloqueada com motivo, ↩️ revertida.
9. As restrições do dono prevalecem sobre este plano: nada direto na `main`, PR sempre, merge é produção, migration e DDL em produção só com aprovação, segredo nunca em código, commit, PR ou resposta.

Próprias deste repositório:

- Checks obrigatórios da `main`: "Unit (ubuntu-latest)" e "Guardrails de banco (SECURITY DEFINER + RLS)". Eles não rodam em PR rascunho.
- Merge publica o site na Vercel, mas **não** aplica migration nem publica edge. Etapa de banco ou de edge só fecha com a aplicação feita e provada. PR só de documentos não gera publicação.
- O repositório é público: nada de imagem, IP, dado de pessoa, valor de segredo ou detalhe de falha aberta em PR, issue ou documento. Cite o ID do item e trate o detalhe com o dono.
- Projeto Supabase: `pmzxbffnbenkmzpnbehb`. Projeto Vercel: `visao-v2`, time `promo-brindes-2027`.
- Leia `AGENTS.md` e, conforme a etapa, `docs/agentes/`. Rode `npm run format:check` antes do push.
- 🔄 no checklist: o arquivo mudou depois da auditoria. Reconfirme a evidência antes de mexer.
- "(novo)" é arquivo que a etapa cria. ⚠ confirmar é fato não provado ao planejar: prove antes de depender dele.

## 5. Mapa de ondas

<!-- prettier-ignore-start -->

| Onda | Objetivo | Etapas | Depende de | Paralelismo |
| --- | --- | --- | --- | --- |
| Preparação | Confirmar a base, os acessos e o que está no ar | E001 a E005 | nada | sequencial |
| 1. Promessas e dados falsos na tela, e guias dos agentes | O que a tela, a página pública e os guias dizem passa a ser verdade | E006 a E027 | Preparação | 21 de 22 podem andar em paralelo |

Verificacao em producao desta onda: [VERIFICACAO-ONDA-1.md](VERIFICACAO-ONDA-1.md) (19 etapas medidas, 2026-12-25).
| 2. Acesso, segurança e privacidade | Só entra e só vê quem deve, com regra escrita e prova | E028 a E051 | Onda 1 | 21 de 24 podem andar em paralelo |
| 3. Avisos e rotinas que deveriam rodar | O alerta certo chega na hora, e a rotina que falha deixa rastro | E052 a E071 | Onda 2 | 15 de 20 podem andar em paralelo |
| 4. Peças prontas e soltas | Cada peça construída e não usada é ligada ou removida | E072 a E088 | Onda 3 | 16 de 17 podem andar em paralelo |
| 5. Base: banco, publicação, testes | Mudança passa a ser testada e publicada de um jeito que dá para confiar | E089 a E131 | Onda 4 | 38 de 43 podem andar em paralelo |
| 6. Câmera real de ponta a ponta | A primeira câmera de verdade entra, grava, analisa e avisa | E132 a E161 | Onda 5 | 28 de 30 podem andar em paralelo |
| 7. Funcionalidades que faltam | O que foi prometido, tem uso e foi aprovado passa a existir | E162 a E170 | Onda 6 | 7 de 9 podem andar em paralelo |
| 8. Desempenho, limpeza e documentos | O sistema fica mais leve e mais simples de manter | E171 a E190 | Onda 7 | 19 de 20 podem andar em paralelo |
| Fechamento | Documentos verdadeiros, inventário fechado e prova final | E191 a E200 | Onda 8 | 4 de 10 podem andar em paralelo |

<!-- prettier-ignore-end -->

O campo "paralelizável com" de cada etapa traz até 4 vizinhas que não tocam os mesmos arquivos nem têm dependência entre si. Aplicação em banco nunca é paralela.

## 6. As 200 etapas

Cada arquivo abre com o diagrama de dependências da onda.

- [Preparação, E001 a E005](etapas/0-preparacao.md)
- [Onda 1, E006 a E016](etapas/onda-1-a.md)
- [Onda 1, E017 a E027](etapas/onda-1-b.md)
- [Onda 2, E028 a E035](etapas/onda-2-a.md)
- [Onda 2, E036 a E043](etapas/onda-2-b.md)
- [Onda 2, E044 a E051](etapas/onda-2-c.md)
- [Onda 3, E052 a E061](etapas/onda-3-a.md)
- [Onda 3, E062 a E071](etapas/onda-3-b.md)
- [Onda 4, E072 a E080](etapas/onda-4-a.md)
- [Onda 4, E081 a E088](etapas/onda-4-b.md)
- [Onda 5, E089 a E099](etapas/onda-5-a.md)
- [Onda 5, E100 a E110](etapas/onda-5-b.md)
- [Onda 5, E111 a E121](etapas/onda-5-c.md)
- [Onda 5, E122 a E131](etapas/onda-5-d.md)
- [Onda 6, E132 a E141](etapas/onda-6-a.md)
- [Onda 6, E142 a E151](etapas/onda-6-b.md)
- [Onda 6, E152 a E161](etapas/onda-6-c.md)
- [Onda 7, E162 a E170](etapas/onda-7.md)
- [Onda 8, E171 a E179](etapas/onda-8-a.md)
- [Onda 8, E180 a E190](etapas/onda-8-b.md)
- [Fechamento, E191 a E200](etapas/9-fechamento.md)

O rastreador está em [plano_200_etapas.csv](plano_200_etapas.csv).

## 7. Matriz de rastreabilidade

[matriz_rastreabilidade.md](matriz_rastreabilidade.md): os 343 itens, cada um com a etapa, a decisão ou o motivo.

## 8. Excluídos

[excluidos.md](excluidos.md): 43 itens abertos sem etapa e 185 linhas que a auditoria já dava como concluídas.

## 9. Achados fora de escopo

Executores: anotem aqui data, etapa, arquivo:linha e uma frase. Falha de segurança aberta não entra: vai direto ao dono.

Vistos ao planejar, sem linha na auditoria:

- Números fixos em Configurações, aba Sistema: `src/components/settings/useSettingsData.ts:140-143`.
- `supabase/functions/public-api/index.ts:676-679` grava `is_armed` e `disarmed_at`, ausentes de `src/integrations/supabase/types.ts`.
- `useHeatmap` ignora o erro da consulta.
- N-262 está ✅, mas a lista virtualizada que a sustenta não é usada por nenhuma tela.
- `docs/auditoria-design/PLANO-150.md` cita `ui/Notifications` e `ui/SearchInput`, que as etapas de órfãos deste plano apagam. Quem chegar depois ajusta o outro plano.

## 10. Autoverificação

- Arquivos da auditoria lidos: 13 de 13, mais 8 complementares (tamanhos na seção 1).
- Etapas: 200, numeradas sem salto. IDs em aberto sem destino: 0 de 343. Etapas sem ID de origem: 0.
- Dependências: sem ciclo e nenhuma aponta para etapa posterior. Pares paralelos com arquivo em comum: 0.
- R3 com aprovação no checklist e rollback descrito: 46 de 46. Decisões com recomendação e lista de etapas: 46 de 46.
- Arquivos citados em "Arquivos/objetos" que não existem no HEAD e não estão como "(novo)": 0, fora 2 telas de painel (Vercel e GitHub) marcadas ⚠.
- Abandonados: nenhum volta sem decisão aprovada.
