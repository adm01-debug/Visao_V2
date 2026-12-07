import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import {
  type AssinaturaDoBanco,
  assinaturaUtilizavel,
  atualizacaoDaAssinatura,
  classificarRespostaPush,
  deveRemoverAssinatura,
  montarPedidosPush,
  payloadDoAlerta,
  severidadeNotificavel,
} from "../webPushPayload.ts";

const assinatura: AssinaturaDoBanco = {
  id: "sub-1",
  endpoint: "https://fcm.googleapis.com/wp/abc",
  p256dh: "chave",
  auth: "segredo",
  user_id: "user-1",
};

const alerta = {
  id: "alerta-1",
  message: "Movimento detectado no portão",
  severity: "critical",
  camera_name: "Portão frontal",
  camera_id: "cam-1",
};

Deno.test("só alerta alto e crítico vai para o push", () => {
  assertEquals(severidadeNotificavel("critical"), true);
  assertEquals(severidadeNotificavel("high"), true);
  assertEquals(severidadeNotificavel("medium"), false);
  assertEquals(severidadeNotificavel("low"), false);
  assertEquals(severidadeNotificavel(null), false);
});

Deno.test("assinatura sem chaves ou http é descartada", () => {
  assertEquals(assinaturaUtilizavel(assinatura), true);
  assertEquals(assinaturaUtilizavel(null), false);
  assertEquals(assinaturaUtilizavel({ ...assinatura, auth: "" }), false);
  assertEquals(
    assinaturaUtilizavel({ ...assinatura, endpoint: "http://x/y" }),
    false,
  );
});

Deno.test("payload carrega título, corpo, tag e destino", () => {
  const p = JSON.parse(payloadDoAlerta(alerta));
  assertEquals(p.tag, "alerta-1");
  assertEquals(p.severity, "critical");
  assertEquals(p.data.url, "/alertas");
  assertEquals(p.data.cameraId, "cam-1");
  assertEquals(p.title.includes("Portão frontal"), true);
  assertEquals(p.body, "Movimento detectado no portão");
});

Deno.test("alerta médio não gera pedido nenhum", () => {
  assertEquals(
    montarPedidosPush({ ...alerta, severity: "medium" }, [assinatura]).length,
    0,
  );
});

Deno.test("crítico gera pedido com urgência alta e TTL de 1h", () => {
  const [pedido] = montarPedidosPush(alerta, [assinatura, {
    ...assinatura,
    endpoint: "http://x",
  }]);
  assertEquals(
    montarPedidosPush(alerta, [assinatura, {
      ...assinatura,
      endpoint: "http://x",
    }]).length,
    1,
  );
  assertEquals(pedido.headers.Urgency, "high");
  assertEquals(pedido.headers.TTL, "3600");
  assertEquals(pedido.assinaturaId, "sub-1");
});

Deno.test("alto usa urgência normal e TTL de 10min", () => {
  const [pedido] = montarPedidosPush({ ...alerta, severity: "high" }, [
    assinatura,
  ]);
  assertEquals(pedido.headers.Urgency, "normal");
  assertEquals(pedido.headers.TTL, "600");
});

Deno.test("410 e 404 marcam assinatura expirada; 5xx não", () => {
  assertEquals(classificarRespostaPush(201, "").ok, true);
  const morta = classificarRespostaPush(410, "gone");
  assertEquals(morta.ok, false);
  assertEquals(deveRemoverAssinatura(morta), true);
  assertEquals(
    deveRemoverAssinatura(classificarRespostaPush(404, "not found")),
    true,
  );
  assertEquals(
    deveRemoverAssinatura(classificarRespostaPush(503, "indisponível")),
    false,
  );
});

Deno.test("sucesso zera falhas; erro guarda mensagem curta", () => {
  const agora = new Date("2026-12-08T12:00:00Z");
  const sucesso = atualizacaoDaAssinatura({ ok: true, status: 201 }, agora);
  assertEquals(sucesso.falhas_consecutivas, 0);
  assertEquals(sucesso.ultimo_erro, null);

  const falha = atualizacaoDaAssinatura(
    {
      ok: false,
      status: 500,
      erro: "x".repeat(600),
      assinaturaExpirada: false,
    },
    agora,
  );
  assertEquals((falha.ultimo_erro as string).length, 500);
});
