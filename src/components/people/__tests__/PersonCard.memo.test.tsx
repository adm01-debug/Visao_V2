import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { PersonCard } from '../PersonCard';
import type { DbPerson } from '../types';

const pessoa = {
  id: 'p1',
  name: 'Ana Souza',
  department: 'Comercial',
  position: 'Analista',
  is_active: true,
  created_at: '2026-01-01T00:00:00Z',
} as unknown as DbPerson;

/**
 * E171: a lista de pessoas redesenha todos os cartoes a cada refresh do feed.
 * O cartao precisa ser `memo`: com as mesmas props (mesmo objeto de pessoa e
 * as mesmas funcoes) ele nao pode renderizar de novo. E, quando o chamador
 * usa callback estavel, ele precisa receber a propria pessoa.
 */
describe('PersonCard (E171)', () => {
  it('nao redesenha quando as props sao as mesmas', () => {
    const onView = vi.fn();
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    const props = { person: pessoa, onView, onEdit, onDelete };

    const { rerender } = render(<PersonCard {...props} />);
    const antes = screen.getByText('Ana Souza');
    rerender(<PersonCard {...props} />);
    const depois = screen.getByText('Ana Souza');

    // memo mantem o mesmo no de DOM; sem memo e remontado
    expect(depois).toBe(antes);
  });

  it('entrega a propria pessoa ao chamador', () => {
    const onView = vi.fn();
    render(
      <PersonCard person={pessoa} onView={onView} onEdit={vi.fn()} onDelete={vi.fn()} />,
    );

    fireEvent.click(screen.getByText('Ana Souza'));

    expect(onView).toHaveBeenCalledTimes(1);
    expect(onView).toHaveBeenCalledWith(pessoa);
  });
});