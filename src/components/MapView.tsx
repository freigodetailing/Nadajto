import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as maplibregl from 'maplibre-gl';
import { setWorkerUrl } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { Protocol } from 'pmtiles';
import { ParcelPoint, CARRIER_CONFIG } from '../types/parcel';

// Konfiguracja workera MapLibre v6 dla bundlera Vite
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
}) => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const userMarkerRef = useRef<maplibregl.Marker | null>(null);
  const selectedMarkerRef = useRef<maplibregl.Marker | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);

  useEffect(() => {
    ensurePmtilesProtocol();
    if (!mapContainer.current) return;

    // W 100% polskojęzyczny styl OpenFreeMap Positron (wszystkie napisy w języku polskim)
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

    const attribControl = new maplibregl.AttributionControl({
      compact: true,
    });
    map.addControl(attribControl, 'bottom-right');

    // Podziałka liniowa skali mapy w jednostkach metrycznych (m / km)
    const scaleControl = new maplibregl.ScaleControl({
      maxWidth: 120,
      unit: 'metric',
    });
    map.addControl(scaleControl, 'bottom-left');

    // Spolszczenie etykiet dostępności i podpowiedzi przycisków kontrolnych MapLibre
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
      const attribBtn = mapContainer.current.querySelector('.maplibregl-ctrl-attrib-button');
      if (attribBtn) {
        attribBtn.setAttribute('aria-label', 'Pokaż licencje i autorów');
        attribBtn.setAttribute('title', 'Prawa autorskie');
      }
    };

    map.on('load', () => {
      localizeControls();
      setMapLoaded(true);
      map.resize();
    });

    mapRef.current = map;

    const resizeObserver = new ResizeObserver(() => {
      map.resize();
    });
    resizeObserver.observe(mapContainer.current);

    return () => {
      resizeObserver.disconnect();
      map.remove();
    };
  }, []);

  const pointsMap = useMemo(() => new Map(points.map((p) => [p.id, p])), [points]);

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
        clusterRadius: 45,
      });

      // Skalowane klastry o zbalansowanych proporcjach i kolorach gęstości
      map.addLayer({
        id: 'clusters',
        type: 'circle',
        source: 'parcel-points',
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': [
            'step',
            ['get', 'point_count'],
            '#0284C7', // 2-9 punktów: jasny błękit
            10,
            '#2563EB', // 10-49 punktów: kobalt
            50,
            '#4F46E5', // 50-199 punktów: indygo
            200,
            '#7C3AED', // 200-999 punktów: fiolet
            1000,
            '#EA580C', // 1000+ punktów: pomarańcz/bursztyn
          ],
          'circle-radius': [
            'step',
            ['get', 'point_count'],
            13, // 2-9 punktów: 13px (zgrabne, nie zasłaniają mapy)
            10,
            17, // 10-49 punktów: 17px
            50,
            21, // 50-199 punktów: 21px
            200,
            25, // 200-999 punktów: 25px
            1000,
            29, // 1000+ punktów: 29px
          ],
          'circle-stroke-width': 2.5,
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

      // Pojedyncze punkty bez klastra — dynamicznie skalowane z poziomem przybliżenia (zoom)
      map.addLayer({
        id: 'unclustered-point',
        type: 'circle',
        source: 'parcel-points',
        filter: ['!', ['has', 'point_count']],
        paint: {
          'circle-color': ['get', 'color'],
          'circle-radius': [
            'interpolate',
            ['exponential', 1.4],
            ['zoom'],
            6, 3,
            10, 4.5,
            12, 6,
            14, 7.5,
            16, 10,
            18, 13.5,
          ],
          'circle-stroke-width': [
            'interpolate',
            ['linear'],
            ['zoom'],
            6, 1,
            12, 1.8,
            16, 2.5,
          ],
          'circle-stroke-color': '#ffffff',
        },
      });

      // Etykiety kodów punktów na wysokim zbliżeniu (zoom >= 14.5)
      map.addLayer({
        id: 'unclustered-point-label',
        type: 'symbol',
        source: 'parcel-points',
        filter: ['!', ['has', 'point_count']],
        minzoom: 14.5,
        layout: {
          'text-field': '{code}',
          'text-font': ['Noto Sans Bold'],
          'text-size': [
            'interpolate',
            ['linear'],
            ['zoom'],
            14.5, 9,
            16, 11,
            18, 12,
          ],
          'text-offset': [0, 1.2],
          'text-anchor': 'top',
          'text-optional': true,
        },
        paint: {
          'text-color': '#09090b',
          'text-halo-color': '#ffffff',
          'text-halo-width': 2.5,
          'text-halo-blur': 0.5,
        },
      });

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

      map.on('click', 'unclustered-point', (e: maplibregl.MapMouseEvent & { features?: maplibregl.MapGeoJSONFeature[] }) => {
        if (!e.features || e.features.length === 0) return;
        const pointId = e.features[0].properties?.id;
        const target = pointsMap.get(pointId);
        if (target) {
          onSelectPoint(target);
        }
      });

      map.on('click', 'unclustered-point-label', (e: maplibregl.MapMouseEvent & { features?: maplibregl.MapGeoJSONFeature[] }) => {
        if (!e.features || e.features.length === 0) return;
        const pointId = e.features[0].properties?.id;
        const target = pointsMap.get(pointId);
        if (target) {
          onSelectPoint(target);
        }
      });

      // Kliknięcie w puste tło mapy zamyka kartę punktu
      map.on('click', (e) => {
        const features = map.queryRenderedFeatures(e.point, {
          layers: ['clusters', 'unclustered-point', 'unclustered-point-label'],
        });
        if (features.length === 0) {
          onSelectPoint(null);
        }
      });

      map.on('mouseenter', 'clusters', () => (map.getCanvas().style.cursor = 'pointer'));
      map.on('mouseleave', 'clusters', () => (map.getCanvas().style.cursor = ''));
      map.on('mouseenter', 'unclustered-point', () => (map.getCanvas().style.cursor = 'pointer'));
      map.on('mouseleave', 'unclustered-point', () => (map.getCanvas().style.cursor = ''));
      map.on('mouseenter', 'unclustered-point-label', () => (map.getCanvas().style.cursor = 'pointer'));
      map.on('mouseleave', 'unclustered-point-label', () => (map.getCanvas().style.cursor = ''));
    }
  }, [points, mapLoaded, onSelectPoint, leftPadding, bottomPadding]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded) return;

    if (selectedPoint) {
      if (!selectedMarkerRef.current) {
        const root = document.createElement('div');
        root.className = 'selected-point-marker-root relative flex items-center justify-center pointer-events-none';
        root.style.width = '28px';
        root.style.height = '28px';

        const ring = document.createElement('div');
        ring.className =
          'w-7 h-7 rounded-full border-2 border-zinc-950 bg-amber-400/25 shadow-md pointer-events-none animate-pulse';
        root.appendChild(ring);

        selectedMarkerRef.current = new maplibregl.Marker({
          element: root,
          anchor: 'center',
        });
      }
      selectedMarkerRef.current.setLngLat([selectedPoint.lng, selectedPoint.lat]);
      selectedMarkerRef.current.addTo(map);

      map.flyTo({
        center: [selectedPoint.lng, selectedPoint.lat],
        zoom: Math.max(map.getZoom(), 15),
        padding: {
          left: leftPadding,
          bottom: bottomPadding,
          top: 30,
          right: 30,
        },
        duration: 900,
      });
    } else if (selectedMarkerRef.current) {
      selectedMarkerRef.current.remove();
      selectedMarkerRef.current = null;
    }
  }, [selectedPoint, mapLoaded, leftPadding, bottomPadding]);

  // Reagowanie na bezpośrednie polecenie wycentrowania kamery (kliknięcie GPS, wybór adresu)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded || !cameraTarget) return;

    map.flyTo({
      center: [cameraTarget.lng, cameraTarget.lat],
      zoom: cameraTarget.zoom ?? 16,
      padding: {
        left: leftPadding,
        bottom: bottomPadding,
        top: 40,
        right: 40,
      },
      duration: 1100,
    });
  }, [cameraTarget, mapLoaded, leftPadding, bottomPadding]);

  // Znacznik lokalizacji użytkownika i okrąg dokładności GPS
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
        // Kontener główny dla MapLibre - czysty element bez animacji CSS modyfikujących transform,
        // co zapobiega konfliktom z inline style.transform i resetowaniu pozycji do (0, 0)
        const root = document.createElement('div');
        root.className = 'user-gps-marker-root relative flex items-center justify-center pointer-events-none';
        root.style.width = '24px';
        root.style.height = '24px';

        // Rozchodząca się fala radaru (animacja wyłącznie na dziecku)
        const radar = document.createElement('div');
        radar.className = 'absolute w-6 h-6 rounded-full bg-blue-500/40 animate-gps-radar pointer-events-none';

        // Subtelna poświata
        const aura = document.createElement('div');
        aura.className = 'absolute w-6 h-6 rounded-full bg-blue-500/20 pointer-events-none';

        // Precyzyjny rdzeń punktu lokalizacji (design w standardzie Apple Maps / Google Maps)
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

      // Aktualizacja okręgu dokładności GPS w metrach (widocznego dla użytkownika)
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

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#e5e7eb]">
      <div ref={mapContainer} className="w-full h-full" />
    </div>
  );
};
