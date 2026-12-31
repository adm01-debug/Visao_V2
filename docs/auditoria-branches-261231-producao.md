# Auditoria de branches — conferência em produção (31/12/2026)

Complemento de `docs/auditoria-branches-261231.md`: das 25 branches que já tinham estado inteiras na `main` e esperavam a conferência em produção, 20 foram excluídas e 5 continuam mantidas. O placar passa a 155 excluídas, 36 mantidas e 31 ativas.

## Como foi conferido

O código das 89 funções no ar foi baixado e comparado linha a linha com cada branch. Uma branch passa quando toda linha dela está no ar ou foi substituída por commit posterior da `main`, e toda migration dela está registrada no banco com o mesmo conteúdo.

## Excluídas (20)

Para restaurar, crie a ref de novo a partir do SHA.

```text
b68226a8c2219d292c3c32383949d90e80134e67 claude/chore-E047-limpa-rastro-lovable-2612272300
6ef6c9470db49e7a32840ed2d97b49afd4ca5b98 claude/feat-E037-destinatarios-servidor-261226-1900
202503bceffe0d47b269a406183440ff17f47b17 claude/feat-E047-vision-so-siliconflow-261226-1500
967a510c6ecaad67f4751843a5efef6635e793a0 claude/feat-P200-E029-mfa-admin-261226-0750
59c835474bd250d01eb31fe8f1eb30ec90c779bd claude/feat-P200-E030-alerta-papel-261226-0810
93c5d5408e763f10c1b5dde8cb34782e763755e8 claude/feat-P200-E033-auth-unificado-261226-0800
5c3abfc46e2a998c647b5521079f24fc81c916ad claude/feat-P200-E034-auth-ia-261226-0740
6c6bb1f4fb139b3c74dea207d744747f096df672 claude/feat-P200-E038-permissoes-finas-261226-0830
546b3bb3ab2c0d105056a5a8ad0c83bf168d20fc claude/feat-P200-E039-mascarar-pii-261226-0730
7ffbd6bb1659aecd3096da029102e8a655300537 claude/feat-restaura-codigo-nao-ligado-2612281645
f6f3ec34f4b79d955b881e72cb4a0074c89e55a3 claude/fix-cliente-sem-renovacao-261227-1801
4b5b01dad0b47cccd8f59ca7f8f23340606c3021 claude/fix-funcoes-conferidas-261228-1645
0ee690f794474d57ca0c5e8cb904b24deb3487a3 claude/fix-prettier-main-261227-0030
1eca81bfa2464c6f9b610c527891077132dfdeb3 claude/test-E038-permissao-ptz-testada-2612272200
0908d980da2f67e3a5aaba2ede734d04deceb1ee claude/test-filtro-alertas-2612281820
a9a138b13e67e546f3ca87dd9d76c51be56ae5e1 claude/feat-E040-cors-origens-261226-1600
3a05cd0206c80c1f0442d476e279e6782da43160 claude/feat-convidar-pessoa-261228-1632
7a3e9d8f777278369d2592321ef7ccabd5e1d5d0 claude/fix-P200-E020-server-video-261225-1745
42c91b11f8f5675cb9a17ba8540999b422f8b343 claude/fix-dono-midia-e-regras-2612281800
056ababb703ed07170fa88c29c6a46b8417c4cec copilot/dono-da-midia-261229-2240
```

## Mantidas (5)

O conteúdo está na `main`, mas ainda não em produção.

```text
87d8f2a4a claude/chore-E041-auth-medicao-261226-1700 | migration 20261226180000 não aplicada
87d8f2a4a claude/feat-E035-rate-limit-banco-261226-1800 | mesma ponta da E041
e2e12b468 claude/feat-arquivar-registros-banco-261229-1135 | conteúdo está na 20261229172000, não aplicada
5679bb151 claude/fix-E056-token-telegram-servidor-2612271605 | telegram-bot no ar sem 1 linha
675b4527e claude/fix-P200-E021-relatorio-contagem-261225-1830 | send-report-email no ar sem 4 linhas
```

## Achados em produção

- O site chama 5 funções de banco que não existem em produção: `arquivar_cadastro`, `limpar_dados`, `listar_arquivados`, `resumo_arquivados` e `desarquivar`. As migrations `20261229172000` e `20261230200000` estão na `main` e não foram aplicadas. Remover pessoa ou placa responde com erro.
- A `main` lê `cameras.archived_at`, coluna que só a #1012, aberta, cria. Publicar as funções antes disso derruba as que dependem dela, inclusive as de PTZ.
- 83 das 89 funções no ar têm algum arquivo diferente da `main`. `scripts/check-edge-version.mjs` aponta 29, porque não conta as mudanças em `_shared`.
- `camera_ptz_config` está vazia: a correção da senha PTZ (#1014) não afeta nenhuma câmera hoje.
