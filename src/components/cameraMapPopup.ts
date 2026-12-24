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

/**
 * Longitude e latitude válidas, ou `null` quando a câmera não tem posição.
 *
 * `CameraMap.tsx` tinha uma tabela de coordenadas inventadas por nome de local
 * e, quando o nome não casava, um fallback `[-46.6333 + index * 0.001,
 * -23.5505 + index * 0.0005]`: as câmeras eram espalhadas em fila a partir de um
 * ponto no centro de São Paulo. Num mapa de operação de segurança, pino em
 * lugar errado é pior que pino nenhum.
 */
export function coordenadaReal(camera: Camera): [number, number] | null {
  const { longitude: lng, latitude: lat } = camera;
  if (typeof lng !== 'number' || typeof lat !== 'number') return null;
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) return null;
  if (lng < -180 || lng > 180 || lat < -90 || lat > 90) return null;
  return [lng, lat];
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
