// Sincronizacao entre sistemas — tela de parceiros e colaboradores.
//
// Somente leitura: os cadastros vivem no Singu_V2 (empresas e contatos) e no
// Departamento_Pessoal_V3 (colaboradores). Editar aqui criaria uma segunda
// verdade sobre o mesmo fornecedor.

import { useState } from 'react';
import { Building2, Mail, Phone, Search, Truck, Users2 } from 'lucide-react';
import { PageMeta } from '@/components/PageMeta';
import { PageContent } from '@/components/layout/MainLayout';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  filtrarColaboradores,
  filtrarEmpresas,
  formatarCnpj,
  rotuloDoPapel,
  useParceiros,
  type PapelDoParceiro,
} from '@/hooks/useParceiros';

const PAPEIS: { valor: PapelDoParceiro; rotulo: string }[] = [
  { valor: 'cliente', rotulo: 'Clientes' },
  { valor: 'fornecedor', rotulo: 'Fornecedores' },
  { valor: 'transportadora', rotulo: 'Transportadoras' },
];

function dataCurta(iso: string | null): string {
  if (!iso) return 'nunca';
  return new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

export default function ParceirosPage() {
  const {
    empresas,
    contatosPorEmpresa,
    colaboradores,
    departamentos,
    sincronizadoEm,
    carregando,
    erro,
    recarregar,
  } = useParceiros();

  const [aba, setAba] = useState('empresas');
  const [termo, setTermo] = useState('');
  const [papel, setPapel] = useState<PapelDoParceiro | 'todos'>('todos');
  const [departamento, setDepartamento] = useState<string>('todos');

  const empresasFiltradas = filtrarEmpresas(empresas, termo, papel === 'todos' ? null : papel);
  const colaboradoresFiltrados = filtrarColaboradores(
    colaboradores,
    aba === 'colaboradores' ? termo : '',
    departamento === 'todos' ? null : departamento
  );

  if (erro) {
    return (
      <PageContent className="space-y-4">
        <PageMeta
          title="Parceiros e Colaboradores"
          description="Empresas, contatos e colaboradores sincronizados das fontes"
        />
        <h1 className="text-2xl font-semibold">Parceiros e Colaboradores</h1>
        <Alert variant="destructive">
          <AlertTitle>Não foi possível carregar os parceiros</AlertTitle>
          <AlertDescription className="space-y-2">
            <p>{erro}</p>
            <Button size="sm" variant="outline" onClick={() => void recarregar()}>
              Tentar novamente
            </Button>
          </AlertDescription>
        </Alert>
      </PageContent>
    );
  }

  return (
    <PageContent className="space-y-6">
      <PageMeta
        title="Parceiros e Colaboradores"
        description="Empresas, contatos e colaboradores sincronizados das fontes"
      />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Parceiros e Colaboradores</h1>
          <p className="text-sm text-muted-foreground">
            Clientes, fornecedores e transportadoras vêm do Singu; colaboradores vêm do Departamento
            Pessoal. Última sincronização: {dataCurta(sincronizadoEm)}.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void recarregar()} disabled={carregando}>
          Atualizar
        </Button>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          className="pl-8"
          placeholder={
            aba === 'colaboradores'
              ? 'Buscar por nome, cargo ou matrícula'
              : 'Buscar por nome, CNPJ ou ramo'
          }
          value={termo}
          onChange={(e) => setTermo(e.target.value)}
        />
      </div>

      <Tabs value={aba} onValueChange={setAba}>
        <TabsList>
          <TabsTrigger value="empresas">
            <Building2 className="mr-2 h-4 w-4" />
            Empresas ({empresas.length})
          </TabsTrigger>
          <TabsTrigger value="colaboradores">
            <Users2 className="mr-2 h-4 w-4" />
            Colaboradores ({colaboradores.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="empresas" className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant={papel === 'todos' ? 'default' : 'outline'}
              onClick={() => setPapel('todos')}
            >
              Todos
            </Button>
            {PAPEIS.map((p) => (
              <Button
                key={p.valor}
                size="sm"
                variant={papel === p.valor ? 'default' : 'outline'}
                onClick={() => setPapel(p.valor)}
              >
                {p.rotulo}
              </Button>
            ))}
          </div>

          {carregando ? (
            <p className="text-sm text-muted-foreground">Carregando empresas…</p>
          ) : empresasFiltradas.length === 0 ? (
            <Alert>
              <AlertTitle>Nenhuma empresa encontrada</AlertTitle>
              <AlertDescription>
                {empresas.length === 0
                  ? 'O espelho ainda está vazio: rode a sincronização de parceiros.'
                  : 'Nenhuma empresa combina com a busca e o filtro selecionados.'}
              </AlertDescription>
            </Alert>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {empresasFiltradas.map((empresa) => {
                const contatos = contatosPorEmpresa[empresa.id] ?? [];
                return (
                  <Card key={empresa.id}>
                    <CardHeader className="pb-2">
                      <CardTitle className="flex items-start justify-between gap-2 text-base">
                        <span>
                          {empresa.nome}
                          {empresa.razaoSocial && empresa.razaoSocial !== empresa.nome && (
                            <span className="block text-xs font-normal text-muted-foreground">
                              {empresa.razaoSocial}
                            </span>
                          )}
                        </span>
                        <span className="flex shrink-0 gap-1">
                          {empresa.papeis.map((p) => (
                            <Badge key={p} variant="secondary">
                              {p === 'transportadora' && <Truck className="mr-1 h-3 w-3" />}
                              {rotuloDoPapel(p)}
                            </Badge>
                          ))}
                        </span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                      <p className="text-muted-foreground">
                        CNPJ {formatarCnpj(empresa.cnpj)}
                        {empresa.ramoAtividade ? ` · ${empresa.ramoAtividade}` : ''}
                      </p>
                      {contatos.length === 0 ? (
                        <p className="text-xs text-muted-foreground">
                          Sem contato cadastrado na origem.
                        </p>
                      ) : (
                        <ul className="space-y-2">
                          {contatos.slice(0, 4).map((contato) => (
                            <li key={contato.id} className="rounded-md border p-2">
                              <p className="font-medium">{contato.nome}</p>
                              {(contato.cargo || contato.departamento) && (
                                <p className="text-xs text-muted-foreground">
                                  {[contato.cargo, contato.departamento]
                                    .filter(Boolean)
                                    .join(' · ')}
                                </p>
                              )}
                              <div className="flex flex-wrap gap-3 pt-1 text-xs">
                                {contato.email && (
                                  <a
                                    className="flex items-center gap-1 text-primary hover:underline"
                                    href={`mailto:${contato.email}`}
                                  >
                                    <Mail className="h-3 w-3" />
                                    {contato.email}
                                  </a>
                                )}
                                {contato.telefone && (
                                  <span className="flex items-center gap-1 text-muted-foreground">
                                    <Phone className="h-3 w-3" />
                                    {contato.telefone}
                                  </span>
                                )}
                              </div>
                            </li>
                          ))}
                          {contatos.length > 4 && (
                            <li className="text-xs text-muted-foreground">
                              +{contatos.length - 4} contato(s)
                            </li>
                          )}
                        </ul>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="colaboradores" className="space-y-4">
          <div className="max-w-xs">
            <Select value={departamento} onValueChange={(v) => setDepartamento(v)}>
              <SelectTrigger>
                <SelectValue placeholder="Departamento" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os departamentos</SelectItem>
                {departamentos.map((d) => (
                  <SelectItem key={d} value={d}>
                    {d}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {carregando ? (
            <p className="text-sm text-muted-foreground">Carregando colaboradores…</p>
          ) : colaboradoresFiltrados.length === 0 ? (
            <Alert>
              <AlertTitle>Nenhum colaborador encontrado</AlertTitle>
              <AlertDescription>
                {colaboradores.length === 0
                  ? 'O espelho ainda está vazio: rode a sincronização de parceiros.'
                  : 'Nenhum colaborador combina com a busca e o departamento selecionados.'}
              </AlertDescription>
            </Alert>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nome</TableHead>
                    <TableHead>Cargo</TableHead>
                    <TableHead>Departamento</TableHead>
                    <TableHead>Matrícula</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Contato</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {colaboradoresFiltrados.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell className="font-medium">{c.nome}</TableCell>
                      <TableCell>{c.cargo ?? '—'}</TableCell>
                      <TableCell>{c.departamento ?? '—'}</TableCell>
                      <TableCell>{c.matricula ?? '—'}</TableCell>
                      <TableCell>
                        <Badge variant={c.status === 'desligado' ? 'outline' : 'secondary'}>
                          {c.status ?? '—'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {[c.email, c.celular].filter(Boolean).join(' · ') || '—'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </PageContent>
  );
}
