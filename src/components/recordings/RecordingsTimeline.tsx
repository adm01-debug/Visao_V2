/**
 * Timeline de gravacoes (N-067).
 *
 * Uma faixa por camera, com os clips posicionados no tempo real. Clicar numa
 * faixa abre o clip daquele instante; clicar num buraco avisa que nao ha
 * gravacao ali, em vez de abrir o clip mais proximo (que seria mentira).
 */

import { useMemo, useRef, useState } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Camera, Clock, ZoomIn, ZoomOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import {
  clipNoInstante,
  instanteNoPercentual,
  janelaDosClips,
  montarFaixas,
  posicaoDoInstante,
} from '@/lib/recordingsTimeline';
import type { ClipParaFaixa } from '@/lib/recordingsTimeline';

export interface ClipTimeline extends ClipParaFaixa {
  camera_name: string;
}

const ZOOMS = [1, 2, 4, 8] as const;

export function RecordingsTimeline<T extends ClipTimeline>({
  clips,
  onPlayClip,
}: {
  clips: T[];
  onPlayClip: (clip: T) => void;
}) {
  const [zoomIndex, setZoomIndex] = useState(0);
  const [horaClicada, setHoraClicada] = useState<string | null>(null);
  const [semGravacao, setSemGravacao] = useState(false);
  const barraRef = useRef<HTMLDivElement>(null);

  const janela = useMemo(() => janelaDosClips(clips), [clips]);
  const grupos = useMemo(
    () =>
      montarFaixas(clips, (id) => clips.find((c) => c.camera_id === id)?.camera_name ?? 'Câmera'),
    [clips]
  );

  const marcadores = useMemo(() => {
    if (!janela) return [];
    const total = janela.fim.getTime() - janela.inicio.getTime();
    const dias = Math.min(7, Math.max(1, Math.ceil(total / 86_400_000)));
    return Array.from({ length: dias + 1 }, (_, i) => {
      const instante = new Date(janela.inicio.getTime() + (total * i) / dias);
      return {
        instante,
        posicao: posicaoDoInstante(instante, janela),
        rotulo: format(instante, dias <= 1 ? 'HH:mm' : 'dd/MM HH:mm', { locale: ptBR }),
      };
    });
  }, [janela]);

  if (!janela || clips.length === 0) {
    return (
      <Card className="border-border/40">
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          Sem gravações no período para montar a timeline.
        </CardContent>
      </Card>
    );
  }

  const aoClicar = (event: React.MouseEvent<HTMLDivElement>, cameraId: string | null) => {
    const barra = barraRef.current;
    if (!barra) return;
    const retangulo = barra.getBoundingClientRect();
    const percentual = ((event.clientX - retangulo.left) / retangulo.width) * 100;
    const instante = instanteNoPercentual(percentual, janela);
    const clip = clipNoInstante(clips, instante, cameraId);
    setHoraClicada(instante.toISOString());
    setSemGravacao(!clip);
    if (clip) onPlayClip(clip);
  };

  return (
    <Card className="border-border/40" style={{ boxShadow: 'var(--shadow-card)' }}>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <Clock className="h-4 w-4 text-primary" />
              Timeline de gravações
            </CardTitle>
            <CardDescription>
              {clips.length} clip(s) de {format(janela.inicio, 'dd/MM HH:mm', { locale: ptBR })} a{' '}
              {format(janela.fim, 'dd/MM HH:mm', { locale: ptBR })} - clique numa barra para abrir o
              clip daquele instante
            </CardDescription>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8 border-border/40"
              onClick={() => setZoomIndex((i) => Math.max(0, i - 1))}
              disabled={zoomIndex === 0}
              aria-label="Diminuir zoom da timeline"
            >
              <ZoomOut className="h-4 w-4" />
            </Button>
            <span className="text-xs tabular-nums text-muted-foreground w-8 text-center">
              {ZOOMS[zoomIndex]}x
            </span>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8 border-border/40"
              onClick={() => setZoomIndex((i) => Math.min(ZOOMS.length - 1, i + 1))}
              disabled={zoomIndex === ZOOMS.length - 1}
              aria-label="Aumentar zoom da timeline"
            >
              <ZoomIn className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="overflow-x-auto">
          <div style={{ width: `${(ZOOMS[zoomIndex] ?? 1) * 100}%`, minWidth: '100%' }}>
            <div className="relative h-4 mb-1">
              {marcadores.map((marcador) => (
                <span
                  key={marcador.instante.toISOString()}
                  className="absolute -translate-x-1/2 text-[10px] tabular-nums text-muted-foreground"
                  style={{ left: `${marcador.posicao}%` }}
                >
                  {marcador.rotulo}
                </span>
              ))}
            </div>

            <div ref={barraRef} className="space-y-2">
              {grupos.map((grupo) => (
                <div key={grupo.cameraId} className="flex items-center gap-2">
                  <div className="w-32 shrink-0 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Camera className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{grupo.cameraName}</span>
                  </div>
                  <div
                    className="relative h-7 flex-1 rounded-md bg-muted/40 border border-border/30"
                    onClick={(event) => aoClicar(event, grupo.cameraId)}
                  >
                    {grupo.faixas.map((faixa) => (
                      <button
                        key={faixa.clip.id}
                        type="button"
                        className={cn(
                          'absolute top-1 bottom-1 rounded-sm bg-primary/70 hover:bg-primary',
                          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
                        )}
                        style={{ left: `${faixa.esquerda}%`, width: `${faixa.largura}%` }}
                        onClick={(event) => {
                          event.stopPropagation();
                          setHoraClicada(faixa.clip.start_time);
                          setSemGravacao(false);
                          onPlayClip(faixa.clip);
                        }}
                        title={`${format(new Date(faixa.clip.start_time), 'dd/MM HH:mm:ss', {
                          locale: ptBR,
                        })} - ${faixa.clip.duration ?? 0}s`}
                        aria-label={`Abrir clip de ${format(new Date(faixa.clip.start_time), 'dd/MM HH:mm', { locale: ptBR })}`}
                      />
                    ))}
                    {horaClicada && (
                      <span
                        className="absolute top-0 bottom-0 w-px bg-foreground/70 pointer-events-none"
                        style={{ left: `${posicaoDoInstante(horaClicada, janela)}%` }}
                        aria-hidden
                      />
                    )}
                  </div>
                  <span className="w-20 shrink-0 text-right text-[11px] tabular-nums text-muted-foreground">
                    {grupo.totalClips} clip(s)
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <span className="h-2.5 w-4 rounded-sm bg-primary/70" /> gravado
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2.5 w-4 rounded-sm bg-muted/60 border border-border/40" /> sem
              gravação
            </span>
          </div>
          {semGravacao && horaClicada && (
            <span className="text-destructive">
              Sem gravação em {format(new Date(horaClicada), 'dd/MM HH:mm:ss', { locale: ptBR })}{' '}
              nessa câmera
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
