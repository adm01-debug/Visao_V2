import { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { useMapboxToken } from '@/hooks/useMapboxToken';
import { useFeatureReadyMark } from '@/hooks/useFeatureReadyMark';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertTriangle, MapPin } from 'lucide-react';
import { CHART_COLORS } from '@/constants/chartColors';

export interface Camera {
  id: string;
  name: string;
  location: string;
  status: 'online' | 'offline' | 'alert' | 'warning';
  latitude?: number | null;
  longitude?: number | null;
}

interface CameraMapProps {
  cameras: Camera[];
  onCameraClick?: (cameraId: string) => void;
  className?: string;
}

// Simulated coordinates based on location names (in production, these would come from the database)
const locationCoordinates: Record<string, [number, number]> = {
  'Entrada Principal': [-46.6333, -23.5505],
  'Estacionamento A': [-46.634, -23.551],
  'Estacionamento B': [-46.6325, -23.5515],
  'Corredor Norte': [-46.6335, -23.55],
  'Corredor Sul': [-46.633, -23.552],
  'Área de Produção': [-46.632, -23.5508],
  Refeitório: [-46.6345, -23.5512],
  Recepção: [-46.6338, -23.5503],
};

const ROTULO_DE_STATUS: Record<Camera['status'], string> = {
  online: 'Online',
  offline: 'Offline',
  alert: 'Alerta',
  warning: 'Atenção',
};

const getStatusColor = (status: Camera['status']) => {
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
  local.style.color = 'hsl(220, 9%, 46%)';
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

export function CameraMap({ cameras, onCameraClick, className = '' }: CameraMapProps) {
  useFeatureReadyMark('CameraMap', { cameras: cameras?.length ?? 0 });
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<mapboxgl.Marker[]>([]);
  const markerCleanupRef = useRef<Array<() => void>>([]);
  const { token, loading, error } = useMapboxToken();
  const [mapLoaded, setMapLoaded] = useState(false);

  useEffect(() => {
    if (!mapContainer.current || !token || map.current) return;

    mapboxgl.accessToken = token;

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/dark-v11',
      center: [-46.6333, -23.5505],
      zoom: 15,
      pitch: 45,
    });

    map.current.addControl(new mapboxgl.NavigationControl({ visualizePitch: true }), 'top-right');

    map.current.on('load', () => {
      setMapLoaded(true);
    });

    return () => {
      map.current?.remove();
      map.current = null;
    };
  }, [token]);

  // Update markers when cameras change
  useEffect(() => {
    if (!map.current || !mapLoaded) return;

    // Remove existing marker listeners and markers
    markerCleanupRef.current.forEach((cleanup) => cleanup());
    markerCleanupRef.current = [];
    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current = [];

    // Add new markers
    cameras.forEach((camera, index) => {
      const coords: [number, number] =
        camera.longitude !== null &&
        camera.longitude !== undefined &&
        camera.latitude !== null &&
        camera.latitude !== undefined
          ? [camera.longitude, camera.latitude]
          : locationCoordinates[camera.location] || [
              -46.6333 + index * 0.001,
              -23.5505 + index * 0.0005,
            ];

      const el = document.createElement('div');
      el.className = 'camera-marker';
      el.innerHTML = `
        <div style="
          width: 32px;
          height: 32px;
          background: ${getStatusColor(camera.status)};
          border-radius: 50%;
          border: 3px solid hsl(var(--background));
          box-shadow: 0 2px 8px hsl(var(--foreground) / 0.3);
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: transform 0.2s;
        ">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="hsl(var(--background))" stroke="hsl(var(--background))" stroke-width="2">
            <path d="M23 7l-7 5 7 5V7z"></path>
            <rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect>
          </svg>
        </div>
      `;

      const markerInner = el.querySelector('div');
      const handleMouseEnter = () => {
        if (markerInner instanceof HTMLDivElement) markerInner.style.transform = 'scale(1.2)';
      };
      const handleMouseLeave = () => {
        if (markerInner instanceof HTMLDivElement) markerInner.style.transform = 'scale(1)';
      };
      const handleClick = () => {
        onCameraClick?.(camera.id);
      };

      el.addEventListener('mouseenter', handleMouseEnter);
      el.addEventListener('mouseleave', handleMouseLeave);
      el.addEventListener('click', handleClick);

      const popup = new mapboxgl.Popup({ offset: 25, closeButton: false }).setDOMContent(
        construirConteudoDoPopup(camera)
      );

      const marker = new mapboxgl.Marker(el).setLngLat(coords).setPopup(popup).addTo(map.current!);

      markerCleanupRef.current.push(() => {
        el.removeEventListener('mouseenter', handleMouseEnter);
        el.removeEventListener('mouseleave', handleMouseLeave);
        el.removeEventListener('click', handleClick);
      });

      markersRef.current.push(marker);
    });

    return () => {
      markerCleanupRef.current.forEach((cleanup) => cleanup());
      markerCleanupRef.current = [];
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];
    };
  }, [cameras, mapLoaded, onCameraClick]);

  if (loading) {
    return <Skeleton className={`h-64 ${className}`} />;
  }

  if (error) {
    return (
      <div
        className={`flex flex-col items-center justify-center h-64 bg-secondary/50 rounded-lg ${className}`}
      >
        <AlertTriangle className="w-8 h-8 text-warning mb-2" />
        <p className="text-sm text-muted-foreground text-center">
          Não foi possível carregar o mapa.
          <br />
          Verifique se o token do Mapbox está configurado.
        </p>
      </div>
    );
  }

  return (
    <div className={`relative rounded-lg overflow-hidden ${className}`}>
      <div ref={mapContainer} className="w-full h-full min-h-[300px]" />

      {/* Legend */}
      <div className="absolute bottom-4 left-4 bg-background/90 backdrop-blur-sm rounded-lg p-3 shadow-lg">
        <p className="text-xs font-medium mb-2 text-foreground">Legenda</p>
        <div className="space-y-1">
          {[
            { status: 'online', label: 'Online' },
            { status: 'warning', label: 'Atenção' },
            { status: 'alert', label: 'Alerta' },
            { status: 'offline', label: 'Offline' },
          ].map(({ status, label }) => (
            <div key={status} className="flex items-center gap-2">
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: getStatusColor(status as Camera['status']) }}
              />
              <span className="text-xs text-muted-foreground">{label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Camera count */}
      <div className="absolute top-4 left-4 bg-background/90 backdrop-blur-sm rounded-lg px-3 py-2 shadow-lg">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-primary" />
          <span className="text-sm font-medium">{cameras.length} câmeras</span>
        </div>
      </div>
    </div>
  );
}
