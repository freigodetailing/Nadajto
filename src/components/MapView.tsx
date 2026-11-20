import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as maplibregl from 'maplibre-gl';
import { setWorkerUrl } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { Protocol } from 'pmtiles';
import {
  MapPin,
  Navigation,
  Heart,
  X,
  Info,
} from 'lucide-react';
import { ParcelPoint, CarrierId, CARRIER_CONFIG } from '../types/parcel';
import { formatPointAddress, getGoogleMapsNavigationUrl } from '../services/clipboard';
import { formatDistance } from '../services/geolocation';
import { CarrierBadge } from './CarrierBadge';

setWorkerUrl(workerUrl);

let protocolRegistered = false;
function ensurePmtilesProtocol() {
  if (!protocolRegistered) {
    const protocol = new Protocol();
    maplibregl.addProtocol('pmtiles', protocol.tile);
    protocolRegistered = true;
  }
}

export interface CameraTarget {
  lat: number;
  lng: number;
  zoom?: number;
  timestamp: number;
}

interface MapViewProps {
  points: ParcelPoint[];
  selectedPoint: ParcelPoint | null;
  onSelectPoint: (point: ParcelPoint | null) => void;
  userLocation: { lat: number; lng: number; accuracy?: number } | null;
  cameraTarget?: CameraTarget | null;
  leftPadding?: number;
  bottomPadding?: number;
  isFavorite?: boolean;
  onToggleFavorite?: (pointId: string) => void;
}

const PIN_COLORS: Record<CarrierId, { bg: string; text: string; label: string }> = {
  inpost: { bg: '#FFCB00', text: '#18181b', label: 'InPost' },
  dhl: { bg: '#FFCC00', text: '#D40511', label: 'DHL' },
  orlen: { bg: '#EB001B', text: '#ffffff', label: 'ORLEN' },
  dpd: { bg: '#DC0032', text: '#ffffff', label: 'dpd' },
  gls: { bg: '#002B7F', text: '#ffffff', label: 'GLS.' },
  poczta: { bg: '#D0021B', text: '#FFD100', label: 'Poczta' },
};

function generatePinSvg(carrier: CarrierId, isSelected = false): string {
  const conf = PIN_COLORS[carrier] || { bg: '#2563EB', text: '#ffffff', label: 'Punkt' };
  const w = isSelected ? 42 : 32;
  const h = isSelected ? 52 : 40;
  const cx = w / 2;
  const cy = isSelected ? 18 : 14;
  const r = isSelected ? 14 : 11;
  const stroke = isSelected ? '#007AFF' : '#FFFFFF';
  const strokeWidth = isSelected ? 3 : 2;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <defs>
      <filter id="pdrop_${carrier}_${isSelected}" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="2.5" stdDeviation="2.5" flood-color="rgba(0,0,0,0.25)"/>
      </filter>
    </defs>
    <path d="M${cx} ${h - 2} C${cx} ${h - 2} ${w - 2} ${cy + 10} ${w - 2} ${cy} C${w - 2} ${cy - r} ${cx + r} 2 ${cx} 2 C${cx - r} 2 2 ${cy - r} 2 ${cy} C2 ${cy + 10} ${cx} ${h - 2} ${cx} ${h - 2} Z"
      fill="white" stroke="${stroke}" stroke-width="${strokeWidth}" filter="url(#pdrop_${carrier}_${isSelected})"/>
    <circle cx="${cx}" cy="${cy}" r="${r - 1.5}" fill="${conf.bg}"/>
    <text x="${cx}" y="${cy + 3}" fill="${conf.text}" font-family="system-ui, -apple-system, sans-serif" font-size="${isSelected ? 8 : 6.5}" font-weight="900" text-anchor="middle">${conf.label}</text>
  </svg>`;
}

function loadSvgImage(map: maplibregl.Map, id: string, svgStr: string): Promise<void> {
  return new Promise((resolve) => {
    if (map.hasImage(id)) {
      resolve();
      return;
    }
    const img = new Image();
    img.onload = () => {
      if (!map.hasImage(id)) {
        map.addImage(id, img);
      }
      resolve();
    };
    img.onerror = () => resolve();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr);
  });
}

function createGeoJSONCircle(center: [number, number], radiusInMeters: number, points = 48): GeoJSON.Feature<GeoJSON.Polygon> {
  const [lng, lat] = center;
  const coords: [number, number][] = [];
  const km = Math.max(radiusInMeters, 5) / 1000;
  const distanceX = km / (111.32 * Math.cos((lat * Math.PI) / 180));
  const distanceY = km / 110.574;

  for (let i = 0; i < points; i++) {
    const theta = (i / points) * (2 * Math.PI);
    const x = distanceX * Math.cos(theta);
    const y = distanceY * Math.sin(theta);
    coords.push([lng + x, lat + y]);
  }
  coords.push(coords[0]);
  return {
    type: 'Feature',
    properties: {},
    geometry: { type: 'Polygon', coordinates: [coords] },
  };
}

export const MapView: React.FC<MapViewProps> = ({
  points,
  selectedPoint,
  onSelectPoint,
  userLocation,
  cameraTarget,
  leftPadding = 0,
  bottomPadding = 0,
  isFavorite = false,
  onToggleFavorite,
}) => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const userMarkerRef = useRef<maplibregl.Marker | null>(null);
  const selectedHaloMarkerRef = useRef<maplibregl.Marker | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [isSatellite, setIsSatellite] = useState(false);

  // Inicjalizacja mapy MapLibre GL JS v6
  useEffect(() => {
    ensurePmtilesProtocol();
    if (!mapContainer.current) return;

    const baseUrl = import.meta.env.BASE_URL || '/';
    const styleUrl = `${baseUrl}style/positron-pl.json`;

    const map = new maplibregl.Map({
      container: mapContainer.current,
      style: styleUrl,
      center: [19.1451, 51.9194],
      zoom: 6,
      minZoom: 5,
      maxZoom: 19,
      maxBounds: [
        [13.5, 48.5],
        [24.8, 55.2],
      ],
      attributionControl: false,
    });

    const navControl = new maplibregl.NavigationControl({ showCompass: true });
    map.addControl(navControl, 'bottom-right');

    const attribControl = new maplibregl.AttributionControl({ compact: true });
    map.addControl(attribControl, 'bottom-right');

    const scaleControl = new maplibregl.ScaleControl({ maxWidth: 120, unit: 'metric' });
    map.addControl(scaleControl, 'bottom-left');

    const localizeControls = () => {
      if (!mapContainer.current) return;
      const zoomIn = mapContainer.current.querySelector('.maplibregl-ctrl-zoom-in');
      if (zoomIn) {
        zoomIn.setAttribute('aria-label', 'Przybliż mapę');
        zoomIn.setAttribute('title', 'Przybliż mapę');
      }
      const zoomOut = mapContainer.current.querySelector('.maplibregl-ctrl-zoom-out');
      if (zoomOut) {
        zoomOut.setAttribute('aria-label', 'Oddal mapę');
        zoomOut.setAttribute('title', 'Oddal mapę');
      }
      const compass = mapContainer.current.querySelector('.maplibregl-ctrl-compass');
      if (compass) {
        compass.setAttribute('aria-label', 'Zresetuj obrót na północ');
        compass.setAttribute('title', 'Zresetuj obrót na północ');
      }
    };

    map.on('load', async () => {
      localizeControls();

      // Załaduj ikony pinezek dla wszystkich przewoźników
      const carriers: CarrierId[] = ['inpost', 'dhl', 'orlen', 'dpd', 'gls', 'poczta'];
      await Promise.all(
        carriers.map((c) => loadSvgImage(map, `pin-${c}`, generatePinSvg(c, false)))
      );
      await Promise.all(
        carriers.map((c) => loadSvgImage(map, `pin-${c}-selected`, generatePinSvg(c, true)))
      );

      // Dodaj źródło kafelków satelitarnych (ESRI World Imagery)
      map.addSource('esri-satellite-source', {
        type: 'raster',
        tiles: [
          'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        ],
        tileSize: 256,
        maxzoom: 19,
        attribution: 'Tiles &copy; Esri',
      });

      map.addLayer(
        {
          id: 'satellite-layer',
          type: 'raster',
          source: 'esri-satellite-source',
          layout: { visibility: 'none' },
          paint: { 'raster-opacity': 0.95 },
        },
        'label_country_1' // Umieść pod etykietami
      );

      setMapLoaded(true);
      map.resize();
    });

    mapRef.current = map;

    const resizeObserver = new ResizeObserver(() => map.resize());
    resizeObserver.observe(mapContainer.current);

    return () => {
      resizeObserver.disconnect();
      map.remove();
    };
  }, []);

  // Przełączanie warstwy Satelita / Wektorowa
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded) return;
    if (map.getLayer('satellite-layer')) {
      map.setLayoutProperty('satellite-layer', 'visibility', isSatellite ? 'visible' : 'none');
    }
  }, [isSatellite, mapLoaded]);

  const pointsMap = useMemo(() => new Map(points.map((p) => [p.id, p])), [points]);

  // Warstwy punktów, klastrów i pinezek
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded) return;

    const geojsonData: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: points.map((p) => ({
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [p.lng, p.lat],
        },
        properties: {
          id: p.id,
          code: p.code,
          carrier: p.carrier,
          kind: p.kind,
          name: p.name,
          street: p.street,
          city: p.city,
          color: CARRIER_CONFIG[p.carrier].brandColor,
          textColor: CARRIER_CONFIG[p.carrier].textColor,
          isSelected: selectedPoint?.id === p.id,
        },
      })),
    };

    if (map.getSource('parcel-points')) {
      (map.getSource('parcel-points') as maplibregl.GeoJSONSource).setData(geojsonData);
    } else {
      map.addSource('parcel-points', {
        type: 'geojson',
        data: geojsonData,
        cluster: true,
        clusterMaxZoom: 13,
        clusterRadius: 50,
      });

      // Klastry w tonacji błękitu i fioletu (wzorowane na makietach)
      map.addLayer({
        id: 'clusters',
        type: 'circle',
        source: 'parcel-points',
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': [
            'step',
            ['get', 'point_count'],
            '#3B82F6', // 2-9: błękit
            10,
            '#2563EB', // 10-49: kobalt
            50,
            '#4F46E5', // 50-199: indygo
            200,
            '#6366F1', // 200-999: fiolet
            1000,
            '#1D4ED8', // 1000+: głęboki granat
          ],
          'circle-radius': [
            'step',
            ['get', 'point_count'],
            15,
            10,
            19,
            50,
            23,
            200,
            27,
            1000,
            32,
          ],
          'circle-stroke-width': 3,
          'circle-stroke-color': '#ffffff',
          'circle-opacity': 0.95,
        },
      });

      map.addLayer({
        id: 'cluster-count',
        type: 'symbol',
        source: 'parcel-points',
        filter: ['has', 'point_count'],
        layout: {
          'text-field': '{point_count_abbreviated}',
          'text-font': ['Noto Sans Bold'],
          'text-size': [
            'step',
            ['get', 'point_count'],
            11,
            10,
            12,
            200,
            13,
          ],
        },
        paint: {
          'text-color': '#ffffff',
        },
      });

      // Pojedyncze punkty — autorskie pinezki z logo przewoźników (zoom >= 13)
      map.addLayer({
        id: 'unclustered-point-pin',
        type: 'symbol',
        source: 'parcel-points',
        filter: ['!', ['has', 'point_count']],
        layout: {
          'icon-image': ['concat', 'pin-', ['get', 'carrier']],
          'icon-size': [
            'interpolate',
            ['linear'],
            ['zoom'],
            12,
            0.75,
            14,
            0.9,
            16,
            1.05,
          ],
          'icon-anchor': 'bottom',
          'icon-allow-overlap': true,
        },
      });

      // Podpisy kodów punktów przy dużym zbliżeniu (zoom >= 15)
      map.addLayer({
        id: 'unclustered-point-label',
        type: 'symbol',
        source: 'parcel-points',
        filter: ['!', ['has', 'point_count']],
        minzoom: 15,
        layout: {
          'text-field': '{code}',
          'text-font': ['Noto Sans Bold'],
          'text-size': 11,
          'text-offset': [0, 0.4],
          'text-anchor': 'top',
          'text-optional': true,
        },
        paint: {
          'text-color': '#18181b',
          'text-halo-color': '#ffffff',
          'text-halo-width': 2.5,
          'text-halo-blur': 0.5,
        },
      });

      // Kliknięcie w klaster rozbija go do szczegółowych punktów
      map.on('click', 'clusters', (e: maplibregl.MapMouseEvent & { features?: maplibregl.MapGeoJSONFeature[] }) => {
        const features = map.queryRenderedFeatures(e.point, { layers: ['clusters'] });
        const clusterId = features[0]?.properties?.cluster_id;
        const source = map.getSource('parcel-points') as maplibregl.GeoJSONSource;

        source.getClusterExpansionZoom(clusterId).then((zoom: number) => {
          const coordinates = (features[0].geometry as GeoJSON.Point).coordinates;
          map.easeTo({
            center: [coordinates[0], coordinates[1]],
            zoom: zoom || map.getZoom() + 2,
            padding: { left: leftPadding, bottom: bottomPadding },
          });
        });
      });

      // Kliknięcie w pojedynczą pinezkę wybiera punkt
      map.on('click', 'unclustered-point-pin', (e: maplibregl.MapMouseEvent & { features?: maplibregl.MapGeoJSONFeature[] }) => {
        if (!e.features || e.features.length === 0) return;
        const pointId = e.features[0].properties?.id;
        const target = pointsMap.get(pointId);
        if (target) {
          onSelectPoint(target);
        }
      });

      // Kliknięcie w puste tło mapy zamyka szczegóły
      map.on('click', (e) => {
        const features = map.queryRenderedFeatures(e.point, {
          layers: ['clusters', 'unclustered-point-pin', 'unclustered-point-label'],
        });
        if (features.length === 0) {
          onSelectPoint(null);
        }
      });

      map.on('mouseenter', 'clusters', () => (map.getCanvas().style.cursor = 'pointer'));
      map.on('mouseleave', 'clusters', () => (map.getCanvas().style.cursor = ''));
      map.on('mouseenter', 'unclustered-point-pin', () => (map.getCanvas().style.cursor = 'pointer'));
      map.on('mouseleave', 'unclustered-point-pin', () => (map.getCanvas().style.cursor = ''));
    }
  }, [points, mapLoaded, onSelectPoint, leftPadding, bottomPadding, selectedPoint]);

  // Ścieżka dojścia i wyróżnienie wybranego punktu
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded) return;

    // 1. Wyróżnienie niebieską poświatą wybranego punktu na mapie
    if (selectedPoint) {
      if (!selectedHaloMarkerRef.current) {
        const halo = document.createElement('div');
        halo.className = 'w-14 h-14 rounded-full bg-blue-500/25 border-2 border-blue-500 shadow-xl shadow-blue-500/40 animate-ping pointer-events-none';
        selectedHaloMarkerRef.current = new maplibregl.Marker({
          element: halo,
          anchor: 'center',
        });
      }
      selectedHaloMarkerRef.current.setLngLat([selectedPoint.lng, selectedPoint.lat]);
      selectedHaloMarkerRef.current.addTo(map);

      // 2. Linia dojścia pieszego (od pozycji użytkownika do wybranego punktu)
      if (userLocation) {
        const routeGeoJSON: GeoJSON.FeatureCollection = {
          type: 'FeatureCollection',
          features: [
            {
              type: 'Feature',
              properties: {},
              geometry: {
                type: 'LineString',
                coordinates: [
                  [userLocation.lng, userLocation.lat],
                  [selectedPoint.lng, selectedPoint.lat],
                ],
              },
            },
          ],
        };

        if (map.getSource('walking-route-source')) {
          (map.getSource('walking-route-source') as maplibregl.GeoJSONSource).setData(routeGeoJSON);
        } else {
          map.addSource('walking-route-source', {
            type: 'geojson',
            data: routeGeoJSON,
          });
          map.addLayer(
            {
              id: 'walking-route-line',
              type: 'line',
              source: 'walking-route-source',
              paint: {
                'line-color': '#007AFF',
                'line-width': 4,
                'line-dasharray': [2, 1.5],
                'line-opacity': 0.85,
              },
            },
            'clusters'
          );
        }
      }

      // 3. Płynny lot kamery do wybranego punktu
      map.flyTo({
        center: [selectedPoint.lng, selectedPoint.lat],
        zoom: Math.max(map.getZoom(), 15),
        padding: {
          left: leftPadding,
          bottom: bottomPadding,
          top: 80,
          right: 40,
        },
        duration: 900,
      });
    } else {
      if (selectedHaloMarkerRef.current) {
        selectedHaloMarkerRef.current.remove();
        selectedHaloMarkerRef.current = null;
      }
      if (map.getSource('walking-route-source')) {
        (map.getSource('walking-route-source') as maplibregl.GeoJSONSource).setData({
          type: 'FeatureCollection',
          features: [],
        });
      }
    }
  }, [selectedPoint, userLocation, mapLoaded, leftPadding, bottomPadding]);

  // Reagowanie na bezpośrednie polecenie wycentrowania kamery
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded || !cameraTarget) return;

    map.flyTo({
      center: [cameraTarget.lng, cameraTarget.lat],
      zoom: cameraTarget.zoom ?? 16,
      padding: {
        left: leftPadding,
        bottom: bottomPadding,
        top: 60,
        right: 40,
      },
      duration: 1100,
    });
  }, [cameraTarget, mapLoaded, leftPadding, bottomPadding]);

  // Znacznik pozycji GPS użytkownika i okrąg dokładności
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded) return;

    if (
      userLocation &&
      userLocation.lat >= 48 &&
      userLocation.lat <= 56 &&
      userLocation.lng >= 13 &&
      userLocation.lng <= 26
    ) {
      if (!userMarkerRef.current) {
        const root = document.createElement('div');
        root.className = 'user-gps-marker-root relative flex items-center justify-center pointer-events-none';
        root.style.width = '24px';
        root.style.height = '24px';

        const radar = document.createElement('div');
        radar.className = 'absolute w-6 h-6 rounded-full bg-blue-500/40 animate-gps-radar pointer-events-none';

        const aura = document.createElement('div');
        aura.className = 'absolute w-6 h-6 rounded-full bg-blue-500/20 pointer-events-none';

        const dot = document.createElement('div');
        dot.className =
          'relative w-[18px] h-[18px] bg-[#007AFF] rounded-full border-[2.5px] border-white shadow-[0_2px_8px_rgba(0,122,255,0.7)] flex items-center justify-center';

        const pip = document.createElement('div');
        pip.className = 'w-1.5 h-1.5 bg-white rounded-full shadow-sm';
        dot.appendChild(pip);

        root.appendChild(radar);
        root.appendChild(aura);
        root.appendChild(dot);

        userMarkerRef.current = new maplibregl.Marker({
          element: root,
          anchor: 'center',
        });
      }
      userMarkerRef.current.setLngLat([userLocation.lng, userLocation.lat]);
      userMarkerRef.current.addTo(map);

      const accuracyRadius =
        userLocation.accuracy && userLocation.accuracy > 5
          ? Math.min(userLocation.accuracy, 250)
          : 20;
      const circleFeature = createGeoJSONCircle(
        [userLocation.lng, userLocation.lat],
        accuracyRadius
      );

      if (map.getSource('user-accuracy-source')) {
        (map.getSource('user-accuracy-source') as maplibregl.GeoJSONSource).setData(circleFeature);
      } else {
        map.addSource('user-accuracy-source', {
          type: 'geojson',
          data: circleFeature,
        });
        const beforeLayer = map.getLayer('clusters') ? 'clusters' : undefined;
        map.addLayer(
          {
            id: 'user-accuracy-layer-fill',
            type: 'fill',
            source: 'user-accuracy-source',
            paint: {
              'fill-color': '#007AFF',
              'fill-opacity': 0.1,
            },
          },
          beforeLayer
        );
        map.addLayer(
          {
            id: 'user-accuracy-layer-stroke',
            type: 'line',
            source: 'user-accuracy-source',
            paint: {
              'line-color': '#007AFF',
              'line-width': 1.5,
              'line-opacity': 0.35,
            },
          },
          beforeLayer
        );
      }
    } else {
      if (userMarkerRef.current) {
        userMarkerRef.current.remove();
        userMarkerRef.current = null;
      }
      if (map.getSource('user-accuracy-source')) {
        (map.getSource('user-accuracy-source') as maplibregl.GeoJSONSource).setData({
          type: 'FeatureCollection',
          features: [],
        });
      }
    }
  }, [userLocation, mapLoaded]);

  // Obliczenie odległości do wybranego punktu
  const selectedDistanceKm = useMemo(() => {
    if (!selectedPoint || !userLocation) return undefined;
    const lat1 = userLocation.lat;
    const lon1 = userLocation.lng;
    const lat2 = selectedPoint.lat;
    const lon2 = selectedPoint.lng;
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c * 100) / 100;
  }, [selectedPoint, userLocation]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#e5e7eb]">
      <div ref={mapContainer} className="w-full h-full" />

      {/* 1. Przełącznik warstw: Mapa / Satelita (na mobile poniżej pływającej wyszukiwarki) */}
      <div className="absolute top-28 right-3.5 md:top-3.5 md:right-3.5 z-10 flex items-center bg-white/95 backdrop-blur-md rounded-2xl p-1 shadow-lg border border-zinc-200/90 text-xs font-bold pointer-events-auto">
        <button
          type="button"
          onClick={() => setIsSatellite(false)}
          className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
            !isSatellite ? 'bg-blue-600 text-white shadow-xs' : 'text-zinc-700 hover:bg-zinc-100'
          }`}
        >
          <span>🗺️</span>
          <span>Mapa</span>
        </button>
        <button
          type="button"
          onClick={() => setIsSatellite(true)}
          className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
            isSatellite ? 'bg-blue-600 text-white shadow-xs' : 'text-zinc-700 hover:bg-zinc-100'
          }`}
        >
          <span>🛰️</span>
          <span>Satelita</span>
        </button>
      </div>

      {/* 2. Pływający dymek (callout / popup) nad wybranym punktem na mapie */}
      {selectedPoint && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 sm:top-20 z-30 max-w-[92vw] sm:max-w-md w-full bg-white rounded-3xl p-4 shadow-2xl border border-zinc-200/90 animate-in fade-in zoom-in-95 duration-150 pointer-events-auto">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <CarrierBadge carrier={selectedPoint.carrier} size="md" className="shrink-0" />
              <div className="min-w-0">
                <h4 className="font-extrabold text-sm text-zinc-900 truncate">
                  {selectedPoint.name}
                </h4>
                <p className="text-xs text-zinc-500 flex items-center gap-1 mt-0.5 truncate">
                  <MapPin className="w-3 h-3 text-zinc-400 shrink-0" />
                  <span className="truncate">{formatPointAddress(selectedPoint)}</span>
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    {selectedPoint.is247 ? 'Czynny 24/7' : `Czynny ${selectedPoint.openingHours}`}
                  </span>
                  {selectedDistanceKm !== undefined && (
                    <span className="text-[11px] font-bold text-blue-600 bg-blue-50 px-2 py-0.2 rounded-md">
                      {formatDistance(selectedDistanceKm)}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSelectPoint(null)}
              aria-label="Zamknij podgląd"
              className="p-1 text-zinc-400 hover:text-zinc-700 rounded-lg hover:bg-zinc-100 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2 mt-3.5 pt-3 border-t border-zinc-100">
            <a
              href={getGoogleMapsNavigationUrl(selectedPoint.lat, selectedPoint.lng)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-600/25 transition-all"
            >
              <Navigation className="w-3.5 h-3.5 fill-white" />
              <span>Wyznacz trasę</span>
            </a>

            {onToggleFavorite && (
              <button
                type="button"
                onClick={() => onToggleFavorite(selectedPoint.id)}
                aria-label={isFavorite ? 'Usuń z ulubionych' : 'Dodaj do ulubionych'}
                className="p-2 rounded-xl border border-zinc-200/90 hover:bg-zinc-50 text-zinc-500 transition-colors"
              >
                <Heart
                  className={`w-4 h-4 ${
                    isFavorite ? 'fill-rose-500 text-rose-500' : 'text-zinc-400'
                  }`}
                />
              </button>
            )}
          </div>
        </div>
      )}

      {/* 3. Pływająca legenda przewoźników na dole mapy */}
      <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 hidden md:flex items-center gap-4 bg-white/95 backdrop-blur-md px-5 py-2.5 rounded-full shadow-xl border border-zinc-200/90 text-xs font-bold text-zinc-800 pointer-events-auto">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-[#FFD100] border border-black/10" />
          <span>InPost</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-[#FFCC00] border border-black/10" />
          <span>DHL</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-[#EB001B]" />
          <span>ORLEN Paczka</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-[#DC0032]" />
          <span>DPD</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-[#001A9C]" />
          <span>GLS</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-[#D0021B]" />
          <span>Poczta Polska</span>
        </div>
      </div>

      {/* 4. Pływający wskaźnik znalezionych punktów w prawym dolnym rogu */}
      <div className="absolute bottom-5 right-14 z-10 hidden xl:flex items-center gap-1.5 bg-white/95 backdrop-blur-md px-3.5 py-2 rounded-2xl shadow-lg border border-zinc-200/80 text-xs font-semibold text-zinc-700 pointer-events-auto">
        <Info className="w-4 h-4 text-blue-600" />
        <span>Znaleziono {points.length} punktów w Twojej okolicy</span>
      </div>
    </div>
  );
};
