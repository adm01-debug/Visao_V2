/**
 * Faixas e marcadores da timeline de gravacoes (N-067).
 *
 * Regras puras, sem I/O: recebem os clips que a pagina ja carregou e devolvem
 * o que desenhar (percentuais de 0 a 100) e o que o clique deve fazer.
 */

export interface ClipParaFaixa {
  id: string;
  camera_id: string | null;
  start_time: string;
  duration: number | null;
  end_time?: string | null;
}

export interface FaixaTimeline<T extends ClipParaFaixa> {
  clip: T;
  /** Inicio em % da largura da timeline (0-100). */
  esquerda: number;
  /** Largura em % (minimo de 0,4% para o clip nao desaparecer). */
  largura: number;
}

export interface GrupoFaixa<T extends ClipParaFaixa> {
  cameraId: string;
  cameraName: string;
  faixas: FaixaTimeline<T>[];
  totalClips: number;
  duracaoSegundos: number;
}

/** Fim do clip: `end_time` quando existe, senao `start_time + duration`. */
export function fimDoClip(clip: ClipParaFaixa): Date {
  if (clip.end_time) return new Date(clip.end_time);
  const inicio = new Date(clip.start_time).getTime();
  return new Date(inicio + (clip.duration ?? 0) * 1000);
}

/** Janela mais antiga/mais recente coberta pelos clips. `null` se vazio. */
export function janelaDosClips(clips: ClipParaFaixa[]): { inicio: Date; fim: Date } | null {
  if (clips.length === 0) return null;
  const primeiro = clips[0] as ClipParaFaixa;
  let inicio = new Date(primeiro.start_time).getTime();
  let fim = fimDoClip(primeiro).getTime();
  for (const clip of clips) {
    inicio = Math.min(inicio, new Date(clip.start_time).getTime());
    fim = Math.max(fim, fimDoClip(clip).getTime());
  }
  // Janela de duracao zero (clip sem duracao) vira 1 minuto para o desenho.
  if (fim <= inicio) fim = inicio + 60_000;
  return { inicio: new Date(inicio), fim: new Date(fim) };
}

/**
 * Agrupa por camera e converte cada clip em faixa percentual. Clips fora da
 * janela (filtros de periodo, URL antiga) sao recortados para caber.
 */
export function montarFaixas<T extends ClipParaFaixa>(
  clips: T[],
  nomeDaCamera: (id: string | null) => string
): GrupoFaixa<T>[] {
  const janela = janelaDosClips(clips);
  if (!janela) return [];
  const total = janela.fim.getTime() - janela.inicio.getTime();

  const grupos = new Map<string, GrupoFaixa<T>>();
  for (const clip of clips) {
    const cameraId = clip.camera_id ?? 'sem-camera';
    const grupo = grupos.get(cameraId) ?? {
      cameraId,
      cameraName: nomeDaCamera(clip.camera_id),
      faixas: [],
      totalClips: 0,
      duracaoSegundos: 0,
    };

    const inicioClip = new Date(clip.start_time).getTime();
    const fimClip = fimDoClip(clip).getTime();
    const inicioVisivel = Math.max(inicioClip, janela.inicio.getTime());
    const fimVisivel = Math.min(fimClip, janela.fim.getTime());
    if (fimVisivel >= inicioVisivel) {
      const esquerda = ((inicioVisivel - janela.inicio.getTime()) / total) * 100;
      const largura = ((fimVisivel - inicioVisivel) / total) * 100;
      grupo.faixas.push({ clip, esquerda, largura: Math.max(largura, 0.4) });
    }

    grupo.totalClips += 1;
    grupo.duracaoSegundos += clip.duration ?? 0;
    grupos.set(cameraId, grupo);
  }

  return [...grupos.values()]
    .map((grupo) => ({ ...grupo, faixas: grupo.faixas.sort((a, b) => a.esquerda - b.esquerda) }))
    .sort((a, b) => a.cameraName.localeCompare(b.cameraName, 'pt-BR'));
}

/** Posicao (0-100) de um instante dentro da janela. */
export function posicaoDoInstante(
  instante: string | Date,
  janela: { inicio: Date; fim: Date }
): number {
  const total = janela.fim.getTime() - janela.inicio.getTime();
  if (total <= 0) return 0;
  const ms = new Date(instante).getTime() - janela.inicio.getTime();
  return Math.min(100, Math.max(0, (ms / total) * 100));
}

/**
 * Clip que cobre o instante clicado na timeline, na camera informada (ou em
 * qualquer camera quando `cameraId` e `null`). `null` = buraco na gravacao.
 */
export function clipNoInstante<T extends ClipParaFaixa>(
  clips: T[],
  instante: Date,
  cameraId: string | null
): T | null {
  const ms = instante.getTime();
  const candidatos = clips.filter((clip) => cameraId === null || clip.camera_id === cameraId);
  return (
    candidatos.find((clip) => {
      const inicio = new Date(clip.start_time).getTime();
      const fim = fimDoClip(clip).getTime();
      return ms >= inicio && ms <= fim;
    }) ?? null
  );
}

/** Instante correspondente a um clique em `percentual` da largura. */
export function instanteNoPercentual(
  percentual: number,
  janela: { inicio: Date; fim: Date }
): Date {
  const total = janela.fim.getTime() - janela.inicio.getTime();
  const pct = Math.min(100, Math.max(0, percentual));
  return new Date(janela.inicio.getTime() + (pct / 100) * total);
}
