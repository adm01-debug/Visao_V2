import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import {
  botAtivo,
  botIdDoToken,
  donoDoChat,
  tokenServeParaBot,
  type ClienteDeDono,
} from '../telegramDono.ts';

const BOT = '8123456789';
const TOKEN = `${BOT}:AAH-abcdefghijklmnopqrstuvwxyz_1234567890`;
const DONO = '320f72f4-debc-4092-a4cf-bd4b42dbf3e5';

/** Cliente falso: responde o chat cadastrado e a credencial do vault. */
function fakeAdmin(chatCadastrado: string | null, credencial: string | null): ClienteDeDono {
  return {
    from() {
      return {
        select() {
          return {
            eq(_coluna: string, valor: string) {
              return {
                maybeSingle: async () => ({
                  data:
                    chatCadastrado && valor === chatCadastrado
                      ? { user_id: DONO, chat_id: chatCadastrado }
                      : null,
                  error: null,
                }),
              };
            },
          };
        },
      };
    },
    rpc() {
      return Promise.resolve({
        data: credencial ? [{ bot_token: credencial }] : [],
        error: null,
      });
    },
  };
}

Deno.test('E057: botId do token', () => {
  assertEquals(botIdDoToken(TOKEN), BOT);
  assertEquals(botIdDoToken('lixo'), null);
  assertEquals(botIdDoToken(null), null);
});

Deno.test('E057: token so serve ao proprio bot', () => {
  assertEquals(tokenServeParaBot(TOKEN, BOT), true);
  assertEquals(tokenServeParaBot(TOKEN, '9999999999'), false);
  assertEquals(tokenServeParaBot(null, BOT), false);
});

Deno.test('E057: chat cadastrado pela tela acha o dono e o token do vault', async () => {
  const dono = await donoDoChat(fakeAdmin('123456789', TOKEN), 123456789, { botId: BOT });
  assertEquals(dono.userId, DONO);
  assertEquals(dono.token, TOKEN);
  assertEquals(dono.origem, 'casa_telegram_user_settings');
});

Deno.test('E057: chat desconhecido nao vira dono', async () => {
  const dono = await donoDoChat(fakeAdmin('123456789', TOKEN), 987654321, { botId: BOT });
  assertEquals(dono.userId, null);
  assertEquals(dono.token, null);
  assertEquals(dono.origem, 'nenhuma');
});

Deno.test('E057: chat do projeto continua funcionando como alternativa', async () => {
  const dono = await donoDoChat(fakeAdmin(null, null), 555, {
    botId: BOT,
    tokenDoProjeto: TOKEN,
    chatDoProjeto: '555',
  });
  assertEquals(dono.token, TOKEN);
  assertEquals(dono.origem, 'variavel_do_projeto');
});

Deno.test('E057: token de outro bot nao responde pelo dono', async () => {
  const outro = `9999999999:AAH-outro`;
  const dono = await donoDoChat(fakeAdmin('123456789', outro), 123456789, { botId: BOT });
  assertEquals(dono.userId, DONO);
  assertEquals(dono.token, null);
});

Deno.test('E057: diagnostico ativo tambem com credencial salva', () => {
  assertEquals(botAtivo(TOKEN, null, BOT), true);
  assertEquals(botAtivo(null, TOKEN, BOT), true);
  assertEquals(botAtivo(null, null, BOT), false);
});
