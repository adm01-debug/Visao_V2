/**
 * Popup e cores do mapa de câmeras.
 *
 * Fica em módulo próprio, fora do componente, por dois motivos: o
 * `react-refresh/only-export-components` reclama de arquivo de componente que
 * exporta função, e a construção do popup é a **fronteira de segurança** desta
 * tela — vale ser um módulo testável sem WebGL, que o `mapbox-gl` exige.
 */
import { CHART_COLORS } from '@/constants/chartColors';

export interface Camera {
  id: string;
  name: string;
  location: string;
  status: 'online' | 'offline' | 'alert' | 'warning';
  latitude?: number | null;
  longitude?: number | null;
}

const ROTULO_DE_STATUS: Record<Camera['status'], string> = {
  online: 'Online',
  offline: 'Offline',
  alert: 'Alerta',
  warning: 'Atenção',
};

export const getStatusColor = (status: Camera['status']) => {
  switch (status) {
    case 'online':
      return CHART_COLORS.cameraOnline;
    case 'offline':
      return CHART_COLORS.cameraOffline;
    case 'alert':
      return CHART_COLORS.cameraAlert;
    case 'warning':
      return CHART_COLORS.cameraWarning;
    default:
      return CHART_COLORS.cameraOffline;
  }
};

/**
 * Conteúdo do popup de uma câmera, como nós DOM.
 *
 * **XSS armazenado corrigido aqui.** Antes o popup era montado com
 * `setHTML()` interpolando `camera.name` e `camera.location` crus. O nome é
 * digitado pelo usuário em `AddCameraDialog` e não tem validação, e o CSP do
 * app traz `'unsafe-inline'` em `script-src`, logo não barraria o payload. Uma
 * câmera chamada `<img src=x onerror=...>` executava no navegador de quem
 * abrisse o mapa, com acesso ao token de sessão no `localStorage`.
 *
 * `textContent` nunca interpreta o valor como marcação. Cor e rótulo vêm de
 * constantes, nunca do dado. Exportada para poder ser testada sem WebGL.
 */
export function construirConteudoDoPopup(camera: Camera): HTMLElement {
  const cor = getStatusColor(camera.status);

  const conteudo = document.createElement('div');
  conteudo.style.padding = '8px';
  conteudo.style.minWidth = '150px';

  const titulo = document.createElement('strong');
  titulo.style.fontSize = '14px';
  titulo.textContent = camera.name;

  const local = document.createElement('p');
  local.style.margin = '4px 0';
  local.style.fontSize = '12px';
  local.style.color = CHART_COLORS.muted;
  local.textContent = camera.location;

  const selo = document.createElement('span');
  selo.style.display = 'inline-block';
  selo.style.padding = '2px 8px';
  selo.style.borderRadius = '12px';
  selo.style.fontSize = '11px';
  selo.style.fontWeight = '500';
  selo.style.background = `${cor}20`;
  selo.style.color = cor;
  selo.textContent = ROTULO_DE_STATUS[camera.status] ?? camera.status;

  conteudo.append(titulo, local, selo);
  return conteudo;
}
