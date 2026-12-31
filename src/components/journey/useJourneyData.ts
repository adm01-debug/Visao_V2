import { useState, useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { format, startOfDay, endOfDay, subDays, differenceInMinutes } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { toast } from 'sonner';
import { logger } from '@/lib/logger';

export interface JourneyEntry {
  personId: string;
  personName: string;
  department: string | null;
  firstSeen: string;
  lastSeen: string;
  totalMinutes: number;
  zoneBreakdown: { zoneName: string; minutes: number; type: string }[];
  /**
   * `null` = nao ha como saber, nao e zero. Minuto produtivo sai de
   * `zone_events.detected_objects[].person_id` + `duration_minutes`, e NENHUM
   * dos dois escritores desse campo grava esses dois campos:
   * `supabase/functions/process-frame/index.ts:292` grava
   * `{label, confidence, bbox, camera_id, event_id}` e
   * `src/hooks/zone-detection/useZoneEventCreator.ts:70` grava
   * `{id, type, position}`. Sem produtor, reportar `0` seria dizer que o
   * colaborador real passou a jornada inteira ocioso.
   */
  productiveMinutes: number | null;
  /** `null` pelo mesmo motivo de `productiveMinutes`. */
  idleMinutes: number | null;
  /**
   * `null` = desconhecido. Era `Math.max(1, Math.floor(totalMin / 120))`:
   * um numero de pausas inventado a partir do tempo total, sem nenhum registro
   * de pausa no banco. Numero inventado sobre pessoa real nao volta.
   */
  breakCount: number | null;
  /** `null` quando nao houve nenhum registro de entrada no periodo. */
  punctuality: 'on_time' | 'late' | 'very_late' | 'absent' | null;
}

export type PeriodFilter = 'today' | 'yesterday' | '7d' | '30d';

export function useJourneyData() {
  const [period, setPeriod] = useState<PeriodFilter>('7d');
  const [selectedPerson, setSelectedPerson] = useState('all');
  const [selectedZone, setSelectedZone] = useState<string>('all');
  const [sending, setSending] = useState(false);

  const getDateRange = useCallback(() => {
    const now = new Date();
    switch (period) {
      case 'today':
        return { start: startOfDay(now), end: endOfDay(now) };
      case 'yesterday':
        return { start: startOfDay(subDays(now, 1)), end: endOfDay(subDays(now, 1)) };
      case '7d':
        return { start: startOfDay(subDays(now, 7)), end: endOfDay(now) };
      case '30d':
        return { start: startOfDay(subDays(now, 30)), end: endOfDay(now) };
    }
  }, [period]);
  const intervalo = useMemo(() => getDateRange(), [getDateRange]);

  const { data: persons = [] } = useQuery({
    queryKey: ['journey-persons'],
    queryFn: async () => {
      const { data } = await supabase
        .from('registered_persons')
        .select('id, name, department')
        .eq('is_active', true)
        .order('name');
      return data || [];
    },
  });

  const { data: zonesList = [] } = useQuery({
    queryKey: ['journey-zones'],
    queryFn: async () => {
      const { data } = await supabase
        .from('zones')
        .select('id, name, type')
        .eq('is_active', true)
        .order('name');
      // Dedup by name to avoid multiple entries per camera
      const seen = new Set<string>();
      return (data || []).filter((z) => (seen.has(z.name) ? false : (seen.add(z.name), true)));
    },
    staleTime: 60_000,
  });

  const {
    data: journeyData = [],
    isLoading,
    refetch,
  } = useQuery<JourneyEntry[]>({
    queryKey: ['journey-reports', period, selectedPerson, selectedZone],
    queryFn: async () => {
      const { start, end } = getDateRange();
      try {
        const { data: zones } = await supabase.from('zones').select('id, name, type');

        const zoneMap = new Map((zones || []).map((z) => [z.id, z]));
        const selectedZoneName =
          selectedZone === 'all'
            ? null
            : (zonesList.find((z) => z.id === selectedZone)?.name ?? null);

        const { data: personsData } = await supabase
          .from('registered_persons')
          .select('id, name, department')
          .eq('is_active', true);

        const personsList = personsData ?? [];
        const personMap = new Map(personsList.map((p) => [p.id, p]));

        const { data: logs } = await supabase
          .from('recognition_logs')
          .select('id, timestamp, person_id')
          .gte('timestamp', start.toISOString())
          .lte('timestamp', end.toISOString())
          .eq('recognized', true)
          .order('timestamp', { ascending: true });

        const { data: events } = await supabase
          .from('zone_events')
          .select('*')
          .gte('timestamp', start.toISOString())
          .lte('timestamp', end.toISOString())
          .order('timestamp', { ascending: true });

        const personJourneys = new Map<
          string,
          {
            name: string;
            department: string | null;
            timestamps: Date[];
            zoneVisits: Map<string, number>;
          }
        >();

        for (const log of logs || []) {
          const personId = (log as { person_id?: string }).person_id;
          if (!personId) continue;
          if (selectedPerson !== 'all' && personId !== selectedPerson) continue;
          const person = personMap.get(personId);
          if (!person) continue;
          if (!personJourneys.has(person.id))
            personJourneys.set(person.id, {
              name: person.name,
              department: person.department,
              timestamps: [],
              zoneVisits: new Map(),
            });
          personJourneys
            .get(person.id)!
            .timestamps.push(new Date((log as { timestamp: string }).timestamp));
        }

        for (const event of events || []) {
          const zone = event.zone_id ? zoneMap.get(event.zone_id) : null;
          if (!zone) continue;
          if (selectedZoneName && zone.name !== selectedZoneName) continue;
          const raw = event.detected_objects;
          if (!Array.isArray(raw)) continue;
          const objects = raw as Array<{ person_id?: string; duration_minutes?: number }>;
          for (const obj of objects) {
            if (!obj?.person_id || (selectedPerson !== 'all' && obj.person_id !== selectedPerson))
              continue;
            const journey = personJourneys.get(obj.person_id);
            if (journey)
              journey.zoneVisits.set(
                zone.name,
                (journey.zoneVisits.get(zone.name) || 0) + (obj.duration_minutes || 5)
              );
          }
        }

        // Aqui havia um bloco que, quando nao existia visita real de zona mas
        // existiam pessoas cadastradas, FABRICAVA a jornada de ate 8 pessoas
        // REAIS: nome e departamento verdadeiros vindos de `registered_persons`,
        // e horario de entrada, horario de saida, minutos produtivos, numero de
        // pausas e — o mais grave — o veredito de pontualidade
        // ('on_time' | 'late' | 'very_late') derivados de `p.name.length` e
        // `p.name.charCodeAt(0)`. Nada no retorno marcava o dado como simulado.
        //
        // Ou seja: a tela podia apontar um funcionario real como "muito
        // atrasado" com base nos codigos das letras do nome dele. Se o dono
        // agisse sobre isso, agiria sobre invencao.
        //
        // E disparava SEMPRE hoje: medido em producao em 2026-12-02, os 148
        // recognition_logs com `recognized` e `person_id` vao de 2026-07-10 a
        // 2026-08-09, entao qualquer periodo recente devolve zero e caia no
        // bloco. JourneyTable.tsx:54-57 ja tem o estado vazio
        // ("Nenhum dado de jornada encontrado"), que e a verdade.

        const realEntries = Array.from(personJourneys.entries()).map(([id, j]): JourneyEntry => {
          const sorted = j.timestamps.sort((a, b) => a.getTime() - b.getTime());
          const first = sorted[0];
          const last = sorted[sorted.length - 1];
          const totalMin = first && last ? differenceInMinutes(last, first) : 0;
          const zoneBreakdown = Array.from(j.zoneVisits.entries()).map(([name, min]) => ({
            zoneName: name,
            minutes: min,
            type:
              name.toLowerCase().includes('produção') || name.toLowerCase().includes('escritório')
                ? 'productive'
                : 'idle',
          }));
          // Sem visita de zona atribuida a esta pessoa nao existe minuto
          // produtivo medido. Devolver 0 faria a tela afirmar que o
          // colaborador real ficou a jornada inteira ocioso.
          const temDadoDeZona = zoneBreakdown.length > 0;
          const productiveMin = temDadoDeZona
            ? zoneBreakdown
                .filter((z) => z.type === 'productive')
                .reduce((s, z) => s + z.minutes, 0)
            : null;
          return {
            personId: id,
            personName: j.name,
            department: j.department,
            firstSeen: first ? format(first, 'HH:mm') : '--:--',
            lastSeen: last ? format(last, 'HH:mm') : '--:--',
            totalMinutes: totalMin,
            zoneBreakdown,
            productiveMinutes: productiveMin,
            idleMinutes: productiveMin === null ? null : Math.max(0, totalMin - productiveMin),
            // Nao existe registro de pausa no banco: desconhecido, nao 1.
            breakCount: null,
            // Regra de pontualidade: entrada ate 08:15 e pontual. Sem nenhum
            // registro de entrada no periodo nao ha veredito a dar.
            punctuality: !first
              ? null
              : first.getHours() < 8 || (first.getHours() === 8 && first.getMinutes() <= 15)
                ? 'on_time'
                : 'late',
          };
        });
        return realEntries;
      } catch (err) {
        logger.error('[journey] FATAL', err);
        return [];
      }
    },
    staleTime: 30000,
  });

  /** `null` = nao medido. Sai como travessao, nunca como "0min". */
  const formatMinutes = (min: number | null) => {
    if (min === null) return '—';
    const h = Math.floor(min / 60);
    const m = min % 60;
    return h > 0 ? `${h}h${m > 0 ? `${String(m).padStart(2, '0')}min` : ''}` : `${m}min`;
  };

  /** Rotulo curto da pontualidade; sem veredito sai como travessao. */
  const rotuloDePontualidade = (p: JourneyEntry['punctuality']) =>
    p === null
      ? '—'
      : p === 'on_time'
        ? 'Pontual'
        : p === 'late'
          ? 'Atraso'
          : p === 'very_late'
            ? 'Muito atrasado'
            : 'Ausente';

  const stats = useMemo(() => {
    // Media e total agregam SO quem tem minuto medido. Antes, pessoa sem dado
    // entrava como 0 e puxava a media para baixo, e `onTimeRate` dividia pelo
    // total de pessoas incluindo quem nao tinha veredito — 0% aparecia como
    // "nenhum pontual" quando o certo e "sem dado".
    const comProd = journeyData.filter(
      (j): j is JourneyEntry & { productiveMinutes: number; idleMinutes: number } =>
        j.productiveMinutes !== null && j.idleMinutes !== null
    );
    const comVeredito = journeyData.filter((j) => j.punctuality !== null);
    const totalProd = comProd.reduce((s, j) => s + j.productiveMinutes, 0);
    const totalIdle = comProd.reduce((s, j) => s + j.idleMinutes, 0);
    const avgProd = comProd.length > 0 ? Math.round(totalProd / comProd.length) : null;
    const onTimeCount = comVeredito.filter((j) => j.punctuality === 'on_time').length;
    const onTimeRate =
      comVeredito.length > 0 ? Math.round((onTimeCount / comVeredito.length) * 100) : null;
    return {
      totalProd: comProd.length > 0 ? totalProd : null,
      totalIdle: comProd.length > 0 ? totalIdle : null,
      avgProd,
      onTimeCount,
      onTimeRate,
      /** Quantas pessoas têm minuto de zona medido — 0 significa "sem dado". */
      pessoasComMinutoMedido: comProd.length,
      /** Quantas pessoas têm registro de entrada no período. */
      pessoasComVeredito: comVeredito.length,
    };
  }, [journeyData]);

  const exportPDF = useCallback(async () => {
    if (journeyData.length === 0) {
      toast.error('Sem dados para exportar');
      return;
    }
    const { default: jsPDF } = await import('jspdf');
    const doc = new jsPDF();
    const { start } = getDateRange();
    const zoneActive = selectedZone !== 'all';
    const zoneName = zoneActive
      ? (zonesList.find((z) => z.id === selectedZone)?.name ?? null)
      : null;
    // Minutos por colaborador na zona filtrada (via zoneBreakdown). Fail-safe: 0.
    const zoneMinutesFor = (j: JourneyEntry) =>
      zoneName ? (j.zoneBreakdown.find((z) => z.zoneName === zoneName)?.minutes ?? 0) : 0;

    doc.setFontSize(18);
    doc.text(`Relatório de Jornada - ${format(start, 'dd/MM/yyyy', { locale: ptBR })}`, 14, 20);
    doc.setFontSize(10);
    doc.text(`Gerado em: ${format(new Date(), 'dd/MM/yyyy HH:mm', { locale: ptBR })}`, 14, 28);
    let y = 40;
    if (zoneActive && zoneName) {
      doc.setFontSize(10);
      doc.text(`Zona filtrada: ${zoneName}`, 14, y);
      y += 8;
    }
    doc.setFontSize(12);
    doc.text('Resumo', 14, y);
    y += 8;
    doc.setFontSize(9);
    doc.text(`Colaboradores: ${journeyData.length}`, 14, y);
    y += 5;
    doc.text(`Tempo Produtivo Total: ${formatMinutes(stats.totalProd)}`, 14, y);
    y += 5;
    doc.text(
      `Pontuais: ${stats.onTimeCount}/${stats.pessoasComVeredito} (${stats.onTimeRate === null ? '—' : `${stats.onTimeRate}%`})`,
      14,
      y
    );
    y += 5;
    if (zoneActive && zoneName) {
      const zoneTotal = journeyData.reduce((s, j) => s + zoneMinutesFor(j), 0);
      doc.text(`Tempo total na zona "${zoneName}": ${formatMinutes(zoneTotal)}`, 14, y);
      y += 5;
    }
    y += 5;
    doc.setFontSize(8);
    doc.setFont(undefined!, 'bold');
    const cols = zoneActive
      ? [
          'Colaborador',
          'Dept.',
          'Entrada',
          'Saída',
          'Total',
          'Produtivo',
          'Ocioso',
          'Pausas',
          'Pontual.',
          'Min. Zona',
        ]
      : [
          'Colaborador',
          'Dept.',
          'Entrada',
          'Saída',
          'Total',
          'Produtivo',
          'Ocioso',
          'Pausas',
          'Pontualidade',
        ];
    const colX = zoneActive
      ? [14, 48, 74, 90, 106, 122, 140, 158, 170, 186]
      : [14, 50, 78, 96, 114, 132, 152, 170, 182];
    cols.forEach((c, i) => doc.text(c, colX[i]!, y));
    y += 2;
    doc.line(14, y, 200, y);
    y += 4;
    doc.setFont(undefined!, 'normal');
    for (const j of journeyData) {
      if (y > 275) {
        doc.addPage();
        y = 20;
      }
      const base = [
        j.personName.substring(0, zoneActive ? 16 : 18),
        (j.department || '-').substring(0, 10),
        j.firstSeen,
        j.lastSeen,
        formatMinutes(j.totalMinutes),
        formatMinutes(j.productiveMinutes),
        formatMinutes(j.idleMinutes),
        j.breakCount === null ? '—' : String(j.breakCount),
        rotuloDePontualidade(j.punctuality),
      ];
      const row = zoneActive ? [...base, formatMinutes(zoneMinutesFor(j))] : base;
      row.forEach((val, i) => doc.text(val, colX[i]!, y));
      y += 5;
    }
    const suffix =
      zoneActive && zoneName ? `-zona-${zoneName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}` : '';
    doc.save(`relatorio-jornada-${format(start, 'yyyy-MM-dd')}${suffix}.pdf`);
    toast.success('PDF exportado com sucesso!');
  }, [journeyData, getDateRange, stats, formatMinutes, selectedZone, zonesList]);

  const sendViaTelegram = useCallback(async () => {
    if (journeyData.length === 0) {
      toast.error('Sem dados para enviar');
      return;
    }
    setSending(true);
    try {
      const { start } = getDateRange();
      let msg = `📊 *Relatório de Jornada*\n📅 ${format(start, 'dd/MM/yyyy')}\n\n👥 Colaboradores: ${journeyData.length}\n✅ Pontuais: ${stats.onTimeCount}/${stats.pessoasComVeredito}\n⏱ Produtivo: ${formatMinutes(stats.totalProd)}\n💤 Ocioso: ${formatMinutes(stats.totalIdle)}\n\n`;
      for (const j of journeyData.slice(0, 10)) {
        msg += `👤 *${j.personName}*\n  🕐 ${j.firstSeen} → ${j.lastSeen} (${formatMinutes(j.totalMinutes)})\n  📈 Prod: ${formatMinutes(j.productiveMinutes)} | Ocioso: ${formatMinutes(j.idleMinutes)}\n  ${j.punctuality === 'on_time' ? '✅ Pontual' : j.punctuality === null ? '— sem registro de entrada' : '⚠️ Atrasado'}\n\n`;
      }
      if (journeyData.length > 10) msg += `... e mais ${journeyData.length - 10} colaboradores`;
      const { error } = await supabase.functions.invoke('send-telegram', {
        // E037: o schema da edge e `parseMode`; `parse_mode` fazia a validacao
        // recusar antes de qualquer envio. Destino vem da config do usuario.
        body: { message: msg, parseMode: 'Markdown' },
      });
      if (error) throw error;
      toast.success('Relatório enviado via Telegram!');
    } catch {
      toast.error('Erro ao enviar via Telegram');
    } finally {
      setSending(false);
    }
  }, [journeyData, getDateRange, stats, formatMinutes]);

  return {
    intervalo,
    period,
    setPeriod,
    selectedPerson,
    setSelectedPerson,
    selectedZone,
    setSelectedZone,
    zonesList,
    persons,
    journeyData,
    isLoading,
    refetch,
    stats,
    formatMinutes,
    rotuloDePontualidade,
    exportPDF,
    sendViaTelegram,
    sending,
  };
}
