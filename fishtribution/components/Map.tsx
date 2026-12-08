"use client";

import { useRef, useEffect } from 'react'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css';
import type { FeatureCollection, Point } from 'geojson';

import { renderToStaticMarkup } from 'react-dom/server';
import { MapPinIcon } from '@heroicons/react/24/solid';

async function createPinImage(size = 96, color = '#C9B5FF'): Promise<HTMLImageElement> {
  const svg = renderToStaticMarkup(
    <MapPinIcon width={size} height={size} fill={color} />
  );

  const img = new Image(size, size);
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  return img;
}

export interface MapProps {
  initialCenter?: [number, number]
  initialZoom?: number
  accessToken?: string

  setPinnedLocation?: (location: Point) => void;
  pinnedLocation?: Point | null;
}

function pinData(point: Point | null): FeatureCollection<Point> {
  return { type: 'FeatureCollection', features: point ? [{ type: 'Feature', geometry: point, properties: {} }] : [] };
}

const DEFAULT_CENTER: [number, number] = [-83.75, 42.28];

export default function Map({
  initialCenter = DEFAULT_CENTER,
  initialZoom = 12,
  accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN,
  setPinnedLocation,
  pinnedLocation = null,
}: MapProps) {
  const mapRef = useRef<mapboxgl.Map | undefined>(undefined)
  const mapContainerRef = useRef<HTMLDivElement | null>(null)

  const [longitude, latitude] = initialCenter;
  const pinnedLocationRef = useRef(pinnedLocation);
  useEffect(() => {
    pinnedLocationRef.current = pinnedLocation;
    const source = mapRef.current?.getSource('pin') as mapboxgl.GeoJSONSource | undefined;
    source?.setData(pinData(pinnedLocation));
  }, [pinnedLocation]);

  const setPinnedLocationRef = useRef(setPinnedLocation);
  useEffect(() => {
    setPinnedLocationRef.current = setPinnedLocation;
  }, [setPinnedLocation]);

  useEffect(() => {
    if (!mapContainerRef.current || !accessToken) return;
    let canceled = false;

    const map = new mapboxgl.Map({
      accessToken,
      container: mapContainerRef.current,
      center: [longitude, latitude],
      zoom: initialZoom,
      style: 'mapbox://styles/mapbox/outdoors-v12',
    });

    mapRef.current = map;
    const observer = new ResizeObserver(() => map.resize());
    observer.observe(mapContainerRef.current);

    map.on('load', async () => {
      map.addSource('pin', {
        type: 'geojson',
        data: pinData(pinnedLocationRef.current)
      });

      try {
        const img = await createPinImage();
        if (canceled) return;

        if (!map.hasImage('pin-icon')) {
          map.addImage('pin-icon', img);
        }

        map.addLayer({
          id: 'pin-layer',
          type: 'symbol',
          source: 'pin',
          layout: {
            'icon-image': 'pin-icon',
            'icon-size': 0.28,
            'icon-allow-overlap': true,
            'icon-anchor': 'bottom',
          },
        });
      } catch (err) {
        console.error('Failed to create pin image:', err);
      }
    });

    map.on('click', (e) => {
      const { lng, lat } = e.lngLat.wrap();

      const point: Point = {
        type: "Point",
        coordinates: [lng, lat],
      };
      const source = map.getSource('pin') as mapboxgl.GeoJSONSource | undefined;
      source?.setData(pinData(point));

      setPinnedLocationRef.current?.(point);
    });

    return () => {
      canceled = true;
      observer.disconnect();
      map.remove();
      mapRef.current = undefined;
    }
  }, [longitude, latitude, initialZoom, accessToken]);

  return <div ref={mapContainerRef} className="h-full w-full" aria-label="Choose catch location" />;
}
