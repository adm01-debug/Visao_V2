import { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { useMapboxToken } from '@/hooks/useMapboxToken';
import { useFeatureReadyMark } from '@/hooks/useFeatureReadyMark';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertTriangle, MapPin } from 'lucide-react';
import {
  construirConteudoDoPopup,
  coordenadaReal,
  getStatusColor,
  type Camera,
} from '@/components/cameraMapPopup';

interface CameraMapProps {
  cameras: Camera[];
  onCameraClick?: (cameraId: string) => void;
  className?: string;
}

/**
 * Aqui havia uma tabela de coordenadas INVENTADAS por nome de local
 * ("Entrada Principal" -> -46.6333, -23.5505) e, quando o nome não casava, um
 * fallback `[-46.6333 + index * 0.001, -23.5505 + index * 0.0005]`: as câmeras
 * eram espalhadas em fila a partir de um ponto no centro de São Paulo.
 *
 * O comentário original admitia: "Simulated coordinates based on location names
 * (in production, these would come from the database)". Num mapa de operação de
 * segurança, pino em lugar errado é pior que pino nenhum — quem despacha
 * atendimento acredita na posição.
 *
 * A tabela `public.cameras` TEM `latitude` e `longitude`. Agora só entra no
 * mapa a câmera que tem as duas, e as demais aparecem contadas, com o nome, em
 * um aviso.
 */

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

    // Add new markers — somente para câmera com coordenada de verdade.
    cameras.forEach((camera) => {
      const coords = coordenadaReal(camera);
      if (!coords) return;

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

  const comCoordenada = cameras.filter((c) => coordenadaReal(c) !== null);
  const semCoordenada = cameras.filter((c) => coordenadaReal(c) === null);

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

      {semCoordenada.length > 0 && (
        <div
          role="status"
          className="absolute top-4 right-4 max-w-xs rounded-lg border border-warning/40 bg-background/95 px-3 py-2 shadow-lg backdrop-blur-sm"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
            <div>
              <p className="text-xs font-medium text-foreground">
                {semCoordenada.length} câmera(s) sem coordenada
              </p>
              <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                Não aparecem no mapa porque não têm latitude e longitude cadastradas. Antes eram
                desenhadas em posição inventada.
              </p>
              <p
                className="mt-1 truncate text-[11px] text-muted-foreground"
                title={semCoordenada.map((c) => c.name).join(', ')}
              >
                {semCoordenada
                  .slice(0, 3)
                  .map((c) => c.name)
                  .join(', ')}
                {semCoordenada.length > 3 ? ` e mais ${semCoordenada.length - 3}` : ''}
              </p>
            </div>
          </div>
        </div>
      )}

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
          <span className="text-sm font-medium">
            {comCoordenada.length} de {cameras.length} câmeras no mapa
          </span>
        </div>
      </div>
    </div>
  );
}
