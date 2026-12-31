/**
 * VISÃO - Goals Settings Panel
 */
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { RotateCcw, Save, Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { motion } from 'framer-motion';
import { type KPIGoal } from './goalsTypes';

interface GoalsSettingsPanelProps {
  goals: KPIGoal[];
  /** As metas gravadas ainda nao chegaram: `goals` e so o padrao. */
  bloqueado: boolean;
  onToggle: (id: string) => void;
  onUpdateTarget: (id: string, value: number) => void;
  /** Ha edicao pendente de gravacao. */
  alterado: boolean;
  salvando: boolean;
  onSalvar: () => void;
  /** So faz sentido oferecer "restaurar" se existe ajuste gravado. */
  podeRestaurar: boolean;
  restaurando: boolean;
  onRestaurar: () => void;
}

export function GoalsSettingsPanel({
  goals,
  bloqueado,
  onToggle,
  onUpdateTarget,
  alterado,
  salvando,
  onSalvar,
  podeRestaurar,
  restaurando,
  onRestaurar,
}: GoalsSettingsPanelProps) {
  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
    >
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Settings className="h-4 w-4" /> Configuração de Metas
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {goals.map((g) => (
              <div
                key={g.id}
                className="p-3 rounded-lg border border-border/50 bg-muted/20 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-medium">{g.name}</Label>
                  <Switch
                    checked={g.enabled}
                    disabled={bloqueado}
                    onCheckedChange={() => onToggle(g.id)}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    value={g.target}
                    onChange={(e) => onUpdateTarget(g.id, Number(e.target.value))}
                    className="h-8 w-20 text-sm"
                    disabled={bloqueado || !g.enabled}
                  />
                  <span className="text-xs text-muted-foreground">{g.unit}</span>
                  <Badge variant="outline" className="text-[9px] ml-auto">
                    {g.direction === 'higher' ? '↑ Maior melhor' : '↓ Menor melhor'}
                  </Badge>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border/50 pt-4">
            <Button size="sm" onClick={onSalvar} disabled={bloqueado || !alterado || salvando}>
              <Save className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
              {salvando ? 'Salvando…' : 'Salvar metas'}
            </Button>
            {podeRestaurar && (
              <Button
                size="sm"
                variant="outline"
                onClick={onRestaurar}
                disabled={salvando || restaurando}
              >
                <RotateCcw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                {restaurando ? 'Restaurando…' : 'Restaurar padrão'}
              </Button>
            )}
            <p className="text-xs text-muted-foreground">
              {bloqueado
                ? 'Edição desativada até as metas gravadas carregarem.'
                : alterado
                  ? 'Há alterações não salvas.'
                  : podeRestaurar
                    ? 'Metas salvas nesta conta.'
                    : 'Usando as metas padrão.'}
            </p>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
