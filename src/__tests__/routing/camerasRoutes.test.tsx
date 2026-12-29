/**
 * Rotas de /cameras — a dinâmica :id não pode engolir as estáticas.
 *
 * 5 pontos da UI linkam `/cameras/:id` (NvrDetailPage "Abrir canal", GlobalSearch,
 * CamerasGridWidget) e não havia rota: caíam no 404. A rota nova redireciona para
 * `/cameras/:id/status`.
 *
 * O risco da correção não é o redirect, é o ranqueamento: `/cameras/novo` e
 * `/cameras/frota` também casam com `/cameras/:id`. Este teste fixa a garantia de
 * que o segmento estático vence o dinâmico, que é o que torna a rota segura.
 *
 * As rotas vêm de `publicasBRoutes` (`src/routes/publicas-b.tsx`), o mesmo JSX que o
 * `App.tsx` renderiza. Antes, este arquivo reaproveitava uma cópia à mão das rotas:
 * renomear `/cameras/:id` no código real deixava o teste verde.
 */
import { describe, it, expect, vi } from 'vitest';

vi.mock('@/pages/NotFound', () => ({ default: () => <p>404</p> }));
vi.mock('@/pages/AcessoNegado', () => ({ default: () => <p>acesso negado</p> }));
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { publicasBRoutes } from '@/routes/publicas-b';

function renderizar(entrada: string) {
  return render(
    <MemoryRouter initialEntries={[entrada]}>
      <Routes>
        <Route path="/cameras" element={<p>lista</p>} />
        <Route path="/cameras/frota" element={<p>frota</p>} />
        <Route path="/cameras/:id/status" element={<p>status</p>} />
        {publicasBRoutes}
      </Routes>
    </MemoryRouter>
  );
}

const UUID = '9f1c4a2e-5b7d-4e3a-8c91-2d6f0b4a7e15';

describe('rotas de /cameras', () => {
  it('/cameras/:id redireciona para o status da câmera, em vez de 404', () => {
    renderizar(`/cameras/${UUID}`);
    expect(screen.getByText('status')).toBeTruthy();
  });

  it('/cameras/frota continua caindo no painel da frota, não na rota dinâmica', () => {
    renderizar('/cameras/frota');
    expect(screen.getByText('frota')).toBeTruthy();
  });

  it('/cameras/novo continua indo para a lista com o modal aberto', () => {
    renderizar('/cameras/novo');
    expect(screen.getByText('lista')).toBeTruthy();
  });

  it('/cameras/:id/status segue servido diretamente', () => {
    renderizar(`/cameras/${UUID}/status`);
    expect(screen.getByText('status')).toBeTruthy();
  });

  it('caminho desconhecido ainda cai no 404', async () => {
    renderizar('/cameras/frota/inexistente');
    // NotFound de produção é `lazy` + `motion`: o texto aparece após a suspensão resolver.
    expect(await screen.findByText('404')).toBeTruthy();
  });
});
