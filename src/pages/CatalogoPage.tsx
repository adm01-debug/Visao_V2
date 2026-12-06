// Sincronizacao entre sistemas — catalogo de brindes para as regras de negocio.
//
// A tela e somente-leitura por decisao de arquitetura: Promo_Gifts_V4 e a
// fonte da verdade de produto e de personalizacao. Cadastrar produto aqui
// criaria uma segunda verdade sobre o mesmo item.
//
// O que a tela responde, na ordem em que importa:
//  1. o catalogo esta atualizado? (ultima sincronizacao e o status dela)
//  2. que produto existe, a que preco, e se ele aceita personalizacao?
//  3. com que tecnicas ele pode ser gravado?

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  PackageSearch,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { PageMeta } from '@/components/PageMeta';
import { PageContent } from '@/components/layout/MainLayout';
import { filtrarProdutos, formatarPreco, useCatalogoProdutos } from '@/hooks/useCatalogoProdutos';

const TODAS = '__todas__';

function formatarData(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString('pt-BR');
}

export default function CatalogoPage() {
  const {
    produtos,
    tecnicas,
    categorias,
    sincronizacao,
    carregando,
    erro,
    pagina,
    temMais,
    irParaPagina,
    recarregar,
  } = useCatalogoProdutos();
  const [termo, setTermo] = useState('');
  const [categoria, setCategoria] = useState<string | null>(null);

  const visiveis = filtrarProdutos(produtos, termo, categoria);

  return (
    <PageContent className="space-y-6">
      <PageMeta
        title="Catálogo de Brindes"
        description="Produtos e técnicas de personalização sincronizados da origem"
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Catálogo de Brindes</h1>
          <p className="text-sm text-muted-foreground">
            Espelho somente-leitura do Promo Gifts — o cadastro de produto mora lá.
          </p>
        </div>
        <Button variant="outline" onClick={recarregar} disabled={carregando}>
          <RefreshCw className={`h-4 w-4 mr-2 ${carregando ? 'animate-spin' : ''}`} />
          Atualizar
        </Button>
      </div>

      {sincronizacao && sincronizacao.status !== 'ok' && (
        <Alert variant={sincronizacao.status === 'falhou' ? 'destructive' : 'default'}>
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>
            {sincronizacao.status === 'falhou'
              ? 'A última sincronização falhou'
              : 'A última sincronização foi parcial'}
          </AlertTitle>
          <AlertDescription>
            {sincronizacao.erro ?? 'Alguns produtos podem estar desatualizados.'} ·{' '}
            {formatarData(sincronizacao.iniciadoEm)}
          </AlertDescription>
        </Alert>
      )}

      {sincronizacao && sincronizacao.status === 'ok' && (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
          Sincronizado em {formatarData(sincronizacao.iniciadoEm)} —{' '}
          {sincronizacao.produtosGravados.toLocaleString('pt-BR')} produtos
        </p>
      )}

      {tecnicas.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">Técnicas disponíveis:</span>
          {tecnicas.map((t) => (
            <Badge key={t.codigo} variant="secondary" className="gap-1">
              <Sparkles className="h-3 w-3" />
              {t.nome}
            </Badge>
          ))}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PackageSearch className="h-5 w-5" />
            Produtos
          </CardTitle>
          <CardDescription>
            {carregando ? 'Carregando…' : `${visiveis.length} nesta página · página ${pagina + 1}`}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              placeholder="Buscar por nome, SKU ou categoria"
              value={termo}
              onChange={(e) => setTermo(e.target.value)}
              className="flex-1"
            />
            <Select
              value={categoria ?? TODAS}
              onValueChange={(v) => setCategoria(v === TODAS ? null : v)}
            >
              <SelectTrigger className="sm:w-64">
                <SelectValue placeholder="Categoria" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={TODAS}>Todas as categorias</SelectItem>
                {categorias.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {erro ? (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Não foi possível ler o catálogo</AlertTitle>
              <AlertDescription>{erro}</AlertDescription>
            </Alert>
          ) : carregando ? (
            <div className="flex justify-center py-10">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : visiveis.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              {produtos.length === 0
                ? 'Nenhum produto espelhado ainda. Rode a sincronização do catálogo.'
                : 'Nenhum produto corresponde ao filtro.'}
            </p>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {visiveis.map((p) => (
                <li key={p.id} className="rounded-lg border p-3 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium truncate">{p.nome}</p>
                      <p className="text-xs text-muted-foreground truncate">
                        {p.sku ?? 'sem SKU'}
                        {p.categoriaNome ? ` · ${p.categoriaNome}` : ''}
                      </p>
                    </div>
                    {p.permitePersonalizacao && (
                      <Badge variant="secondary" className="shrink-0 gap-1">
                        <Sparkles className="h-3 w-3" />
                        Personaliza
                      </Badge>
                    )}
                  </div>
                  {p.descricaoCurta && (
                    <p className="text-xs text-muted-foreground line-clamp-2">{p.descricaoCurta}</p>
                  )}
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">{formatarPreco(p.preco)}</span>
                    {p.quantidadeMinima !== null && (
                      <span className="text-xs text-muted-foreground">
                        mín. {p.quantidadeMinima}
                      </span>
                    )}
                  </div>
                  {(p.cores.length > 0 || p.materiais.length > 0) && (
                    <p className="text-xs text-muted-foreground truncate">
                      {[...p.cores, ...p.materiais].slice(0, 4).join(' · ')}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}

          <div className="flex items-center justify-between pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => irParaPagina(pagina - 1)}
              disabled={pagina === 0 || carregando}
            >
              <ChevronLeft className="h-4 w-4 mr-1" />
              Anterior
            </Button>
            <span className="text-xs text-muted-foreground">Página {pagina + 1}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => irParaPagina(pagina + 1)}
              disabled={!temMais || carregando}
            >
              Próxima
              <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </PageContent>
  );
}
