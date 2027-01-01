import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { supabase } from '@/integrations/supabase/client';

export type TabelaArquivavel =
  | 'alerts'
  | 'analysis_history'
  | 'recognition_logs'
  | 'zones'
  | 'zone_events'
  | 'cameras'
  | 'nvrs'
  | 'registered_persons'
  | 'face_embeddings'
  | 'rules'
  | 'rule_executions'
  | 'alarm_schemes'
  | 'registered_plates'
  | 'plate_detections';

export interface LoteArquivado {
  tabela: TabelaArquivavel;
  quantidade: number;
  arquivado_em: string;
  arquivado_por: string;
  motivo: string | null;
}

/** [um, mais de um] */
const NOMES: Record<TabelaArquivavel, readonly [string, string]> = {
  alerts: ['alerta', 'alertas'],
  analysis_history: ['análise', 'análises'],
  recognition_logs: ['reconhecimento', 'reconhecimentos'],
  zones: ['zona', 'zonas'],
  zone_events: ['evento de zona', 'eventos de zona'],
  cameras: ['câmera', 'câmeras'],
  nvrs: ['gravador', 'gravadores'],
  registered_persons: ['pessoa', 'pessoas'],
  face_embeddings: ['rosto', 'rostos'],
  rules: ['regra', 'regras'],
  rule_executions: ['execução de regra', 'execuções de regra'],
  alarm_schemes: ['esquema de alarme', 'esquemas de alarme'],
  registered_plates: ['placa cadastrada', 'placas cadastradas'],
  plate_detections: ['leitura de placa', 'leituras de placa'],
};

export const contarRegistros = (tabela: TabelaArquivavel, quantidade: number) =>
  `${quantidade} ${NOMES[tabela][quantidade === 1 ? 0 : 1]}`;

/** Quantos lotes aparecem com data, autor e motivo antes de resumir o resto. */
const LOTES_NO_TEXTO = 3;

export const quandoEPorQuem = (lote: LoteArquivado) =>
  `em ${format(new Date(lote.arquivado_em), 'dd/MM/yyyy HH:mm', { locale: ptBR })} por ${lote.arquivado_por}` +
  (lote.motivo ? ` (${lote.motivo})` : '');

/** Frase que explica a diferença nos números, ou `null` quando não há nada arquivado. */
export function explicarArquivados(lotes: readonly LoteArquivado[]): string | null {
  if (lotes.length === 0) return null;
  const totais = new Map<TabelaArquivavel, number>();
  for (const { tabela, quantidade } of lotes) {
    totais.set(tabela, (totais.get(tabela) ?? 0) + quantidade);
  }
  const quantos = [...totais].map(([tabela, n]) => contarRegistros(tabela, n)).join(', ');
  const detalhes = lotes
    .slice(0, LOTES_NO_TEXTO)
    .map((lote) => `${contarRegistros(lote.tabela, lote.quantidade)} ${quandoEPorQuem(lote)}`);
  const resto = lotes.length - detalhes.length;
  if (resto > 0) detalhes.push(`e mais ${resto} ${resto === 1 ? 'vez' : 'vezes'}`);
  return `Fora destes números, por estarem arquivados: ${quantos}. ${detalhes.join('; ')}.`;
}

/**
 * A RPC `resumo_arquivados` só existe onde a migration que a cria já foi aplicada.
 * Onde falta, o navegador registra um 404 no console antes de o erro chegar aqui, e isso
 * não dá para desfazer pelo código. Por isso a falta fica anotada na sessão: a tela mostra
 * "indisponível" e não há uma requisição por aviso.
 */
const SEM_RPC = 'arquivados:rpc-ausente';

/**
 * Avisa quando a RPC aparece ou some. Sem isso, um aviso que montou antes de a falta ser
 * descoberta ficaria com a pergunta ligada e voltaria a bater no servidor a cada tela.
 */
const ouvintes = new Set<() => void>();

const contarOuvinte = (avisar: () => void) => {
  ouvintes.add(avisar);
  return () => {
    ouvintes.delete(avisar);
  };
};

const anunciar = () => ouvintes.forEach((avisar) => avisar());

/** Para `useSyncExternalStore`: `true`/`false` enquanto a RPC existe ou falta; `null` antes de saber. */
export const situacaoDaRpc = () =>
  globalThis.sessionStorage?.getItem(SEM_RPC) === '1' ? true : null;

export const assinarSituacaoDaRpc = contarOuvinte;

/** `true` quando já se sabe, nesta sessão, que a RPC não existe. */
export const resumoIndisponivel = () => globalThis.sessionStorage?.getItem(SEM_RPC) === '1';

/** Só os registros da própria pessoa com data no período. */
export async function buscarArquivados(
  tabelas: readonly TabelaArquivavel[],
  desde?: Date,
  ate?: Date
): Promise<LoteArquivado[]> {
  if (resumoIndisponivel()) return [];
  const { data, error } = await supabase.rpc('resumo_arquivados', {
    _tabelas: [...tabelas],
    _desde: desde?.toISOString(),
    _ate: ate?.toISOString(),
  });
  if (error) {
    if (error.code === 'PGRST202' || /does not exist|not find/i.test(error.message)) {
      if (!resumoIndisponivel()) {
        globalThis.sessionStorage?.setItem(SEM_RPC, '1');
        anunciar();
      }
      return [];
    }
    throw error;
  }
  return (data ?? []) as LoteArquivado[];
}
