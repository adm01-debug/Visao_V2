# API Quick Start

Todos os exemplos usam colunas que existem hoje (conferidas em
`src/integrations/supabase/types.ts`).

## Autenticação

```typescript
import { supabase } from '@/integrations/supabase/client';

const { data, error } = await supabase.auth.signInWithPassword({
  email: 'user@example.com',
  password: 'password',
});

await supabase.auth.signOut();
```

## Câmeras

```typescript
// Listar
const { data: cameras } = await supabase.from('cameras').select('*').order('name');

// Criar — a URL do stream fica no cofre (`camera_credentials-vault`), nao no client
const { data } = await supabase
  .from('cameras')
  .insert({ name: 'Cam 1', location: 'Portaria', stream_protocol: 'rtsp' })
  .select()
  .single();

// Atualizar
await supabase.from('cameras').update({ status: 'online' }).eq('id', cameraId);
```

## Alertas

```typescript
const { data: alerts } = await supabase
  .from('alerts')
  .select('*, camera:cameras(id, name)')
  .order('created_at', { ascending: false });

// Marcar como lido: a coluna e `is_read`
await supabase.from('alerts').update({ is_read: true }).eq('id', alertId);
```

## Pessoas

```typescript
// Cadastrar pessoa reconhecida (tabela `registered_persons`)
const { data } = await supabase
  .from('registered_persons')
  .insert({
    name: 'Joao Silva',
    face_encoding: faceVector,
    list_type: 'employee',
    is_active: true,
  })
  .select()
  .single();
```

## Zonas

```typescript
// Criar zona: o poligono vai em `points`
const { data } = await supabase
  .from('zones')
  .insert({
    camera_id: cameraId,
    name: 'Entrada',
    points: [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 100 },
      { x: 0, y: 100 },
    ],
    type: 'detection',
    is_active: true,
  })
  .select()
  .single();
```

## Real-time

```typescript
supabase
  .channel('alerts')
  .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'alerts' }, (payload) => {
    console.log('Novo alerta:', payload.new);
  })
  .subscribe();
```

## Edge functions

Índice completo em [EDGE_FUNCTIONS.md](EDGE_FUNCTIONS.md).

```typescript
const { data, error } = await supabase.functions.invoke('detect-faces', {
  body: { imageBase64 },
});
```

---

_Atualizado em 27/12/2026, conferido contra `types.ts`._
