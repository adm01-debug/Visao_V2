/**
 * VISÃO - useUnsavedChanges Hook
 * Avisa antes de sair com alterações não salvas.
 *
 * O app navega com `<BrowserRouter>`, não com data router: `useBlocker` do
 * react-router só existe dentro de `createBrowserRouter` e lançava
 * "useBlocker must be used within a data router" ao montar a tela. Aqui o
 * bloqueio é feito por listener de clique em link interno + `beforeunload`,
 * que funcionam nos dois modos de router.
 */

import { useEffect } from 'react';

const AVISO = 'Você tem alterações não salvas. Deseja realmente sair?';

export function useUnsavedChanges(isDirty: boolean) {
  // Fechar/recarregar a aba.
  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  // Navegação interna por link — captura antes do router trocar a rota.
  useEffect(() => {
    if (!isDirty) return;
    const handleClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const alvo = event.target as HTMLElement | null;
      const link = alvo?.closest?.('a[href]') as HTMLAnchorElement | null;
      const href = link?.getAttribute('href') ?? '';
      if (!href.startsWith('/') || href.startsWith('//')) return;
      if (!window.confirm(AVISO)) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    document.addEventListener('click', handleClick, true);
    return () => document.removeEventListener('click', handleClick, true);
  }, [isDirty]);
}
