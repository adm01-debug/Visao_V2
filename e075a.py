p = "src/pages/EventAlertsDashboardPage.tsx"
s = open(p, encoding="utf-8").read()

# 1) importa o componente e remove ScrollArea se ficar sem uso
antes = "import { ScrollArea } from '@/components/ui/scroll-area';\n"
assert s.count(antes) == 1
s = s.replace(antes, "", 1)
anc = "import { AlarmTreatmentDialog } from '@/components/alarms/AlarmTreatmentDialog';\n"
assert s.count(anc) == 1
s = s.replace(anc, anc + "import {\n  EventAlertsVirtualList,\n  type EventAlertListItem,\n} from '@/components/events/EventAlertsVirtualList';\n", 1)

# 2) troca o bloco de lista
inicio = '            <ScrollArea className="h-80 pr-3">\n              <div className="space-y-2">\n'
fim = '              </div>\n            </ScrollArea>\n'
i = s.find(inicio)
assert i != -1, "inicio nao encontrado"
j = s.find(fim, i)
assert j != -1, "fim nao encontrado"
bloco = s[i:j + len(fim)]
assert 'alerts.map((a) => (' in bloco, "bloco inesperado"

# separa esqueletos e vazio, que ficam fora da virtualizacao
novo = '''            {isLoading && (
              <div className="space-y-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-14 w-full" />
                ))}
              </div>
            )}
            {!isLoading && alerts.length === 0 && (
              <p className="text-sm text-muted-foreground">Nenhum alerta encontrado.</p>
            )}
            {!isLoading && alerts.length > 0 && (
              <EventAlertsVirtualList
                alerts={alerts as EventAlertListItem[]}
                onSelect={(a) => setTreating(a as unknown as AlertRow)}
              />
            )}
'''
s = s[:i] + novo + s[j + len(fim):]
open(p, "w", encoding="utf-8").write(s)
print("ok")
PY