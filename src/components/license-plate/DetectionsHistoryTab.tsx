import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Search, AlertTriangle, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useManagedFilters } from '@/hooks/useManagedFilters';
import type { PlateDetection } from './useLicensePlateData';

interface Props {
  detections: PlateDetection[];
  onSearch: (query: string) => void;
}

interface PlateHistoryFilters {
  search: string;
  [key: string]: unknown;
}

const defaultPlateHistoryFilters: PlateHistoryFilters = { search: '' };

export function DetectionsHistoryTab({ detections, onSearch }: Props) {
  const { filters, setFilters, clearFilters, hasActiveFilters } =
    useManagedFilters<PlateHistoryFilters>({
      scope: 'license-plate-history',
      defaults: defaultPlateHistoryFilters,
      labels: { search: 'busca' },
      onAfterClear: () => onSearch(''),
    });

  return (
    <Card className="border-border/40 bg-card/60">
      <CardHeader>
        <CardTitle>Histórico de Detecções</CardTitle>
        <CardDescription>Últimas 100 placas detectadas pelo sistema</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex gap-4 mb-6">
          <Input
            placeholder="Buscar placa..."
            value={filters.search}
            onChange={(e) => setFilters({ search: e.target.value })}
            className="max-w-sm border-border/40 bg-card/60"
          />
          <Button onClick={() => onSearch(filters.search)}>
            <Search className="h-4 w-4 mr-2" />
            Buscar
          </Button>
          {hasActiveFilters && (
            <Button variant="ghost" onClick={clearFilters}>
              <X className="h-4 w-4 mr-2" />
              Limpar
            </Button>
          )}
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Placa</TableHead>
              <TableHead>Câmera</TableHead>
              <TableHead>Confiança</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Data/Hora</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {detections.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                  Nenhuma detecção encontrada
                </TableCell>
              </TableRow>
            ) : (
              detections.map((d) => (
                <TableRow key={d.id}>
                  <TableCell className="font-mono font-bold">{d.plate}</TableCell>
                  <TableCell>{d.camera_name}</TableCell>
                  <TableCell>
                    <Badge variant={d.confidence > 0.9 ? 'default' : 'secondary'}>
                      {(d.confidence * 100).toFixed(0)}%
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {d.is_blacklisted ? (
                      <Badge variant="destructive" className="gap-1">
                        <AlertTriangle className="h-3 w-3" />
                        Bloqueado
                      </Badge>
                    ) : (
                      <Badge variant="outline">Normal</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    {format(new Date(d.timestamp), 'dd/MM/yyyy HH:mm:ss', { locale: ptBR })}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
