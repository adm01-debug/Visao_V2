/**
 * Sino de notificações do cabeçalho.
 *
 * Era um `<Button>` sem `onClick`: mostrava o contador e, ao ser clicado, não
 * fazia nada. O conteúdo e as ações vivem em `NotificationsPanel`, que abre o
 * popover; este arquivo segue existindo porque `Header.tsx:112` o importa e
 * porque o nome descreve o que o usuário vê.
 */
export { NotificationsPanel as NotificationBell } from '@/components/NotificationsPanel';
export { NotificationsPanel as default } from '@/components/NotificationsPanel';
