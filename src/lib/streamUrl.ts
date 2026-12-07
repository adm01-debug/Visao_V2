/**
 * VISÃO — URL efetiva do player de stream.
 *
 * O player usava `streamUrl || testStreamUrls.hls.bigBuckBunny`, ou seja: câmera
 * sem URL configurada exibia um vídeo público de demonstração (Mux). Isso dava
 * a impressão de câmera funcionando em painel e em alerta. A regra agora é
 * explícita — sem URL, sem vídeo.
 */
export function urlEfetivaDoStream(streamUrl?: string | null): string {
  return (streamUrl ?? '').trim();
}
