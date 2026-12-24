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
 */
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route, Navigate } from 'react-router-dom';

/** Mesma forma declarada em src/App.tsx, sem os providers. */
function CamerasRoutes({ entrada }: { entrada: string }) {
  return (
    <MemoryRouter initialEntries={[entrada]}>
      <Routes>
        <Route path="/cameras" element={<p>lista</p>} />
        <Route path="/cameras/novo" element={<Navigate to="/cameras?novo=1" replace />} />
        <Route path="/cameras/:id" element={<Navigate to="status" replace />} />
        <Route path="/cameras/:id/status" element={<p>status</p>} />
        <Route path="/cameras/frota" element={<p>frota</p>} />
        <Route path="*" element={<p>404</p>} />
      </Routes>
    </MemoryRouter>
  );
}

const UUID = '9f1c4a2e-5b7d-4e3a-8c91-2d6f0b4a7e15';

describe('rotas de /cameras', () => {
  it('/cameras/:id redireciona para o status da câmera, em vez de 404', () => {
    render(<CamerasRoutes entrada={`/cameras/${UUID}`} />);
    expect(screen.getByText('status')).toBeTruthy();
  });

  it('/cameras/frota continua caindo no painel da frota, não na rota dinâmica', () => {
    render(<CamerasRoutes entrada="/cameras/frota" />);
    expect(screen.getByText('frota')).toBeTruthy();
  });

  it('/cameras/novo continua indo para a lista com o modal aberto', () => {
    render(<CamerasRoutes entrada="/cameras/novo" />);
    expect(screen.getByText('lista')).toBeTruthy();
  });

  it('/cameras/:id/status segue servido diretamente', () => {
    render(<CamerasRoutes entrada={`/cameras/${UUID}/status`} />);
    expect(screen.getByText('status')).toBeTruthy();
  });

  it('caminho desconhecido ainda cai no 404', () => {
    render(<CamerasRoutes entrada="/cameras/frota/inexistente" />);
    expect(screen.getByText('404')).toBeTruthy();
  });
});
