"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import * as mapboxgl from "mapbox-gl/dist/mapbox-gl.js";
import "mapbox-gl/dist/mapbox-gl.css";

export interface MapProps {
  initialCenter?: [number, number];
  initialZoom?: number;
  accessToken?: string;
}

type Species = {
  id: string;
  common_name: string;
  scientific_name: string;
};

const DEFAULT_CENTER: [number, number] = [-83.75, 42.28];
const TILE_BASE = "/api/fishTiles/{z}/{x}/{y}";
const tileUrl = (filters = "") =>
  `${window.location.origin}${TILE_BASE}${filters ? `?${filters}` : ""}`;

const RANK_COLORS = ["#0072B2", "#E69F00", "#009E73", "#CC79A7", "#D55E00", "#56B4E9", "#111111"];
const OTHER_COLOR = "#94a3b8";
const TOP_N = 7;

function rankedPaint(ids: string[]): mapboxgl.Expression | string {
  const top = ids.slice(0, TOP_N);
  if (!top.length) return OTHER_COLOR;
  return ["match", ["get", "taxon_id"],
    ...top.flatMap((id, i) => [id, RANK_COLORS[i]]),
    OTHER_COLOR];
}

export default function FishCatchMap({
  initialCenter = DEFAULT_CENTER,
  initialZoom = 12,
  accessToken,
}: MapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const speciesRef = useRef<Map<string, string>>(new Map());
  const ZOOM_STEP = 3; // re-rank when zoom changes by this many levels
  const zoomBucketRef = useRef<number | null>(null);
  const colorsDirtyRef = useRef(true);
  const rankingReadyRef = useRef(false);
  const [mapReady, setMapReady] = useState(false);
  const [heatmap, setHeatmap] = useState(false);
  const [species, setSpecies] = useState<Species[]>([]);
  const [selectedTaxon, setSelectedTaxon] = useState("");
  const [dateStart, setDateStart] = useState("");
  const [dateEnd, setDateEnd] = useState("");
  const [timeStart, setTimeStart] = useState("");
  const [timeEnd, setTimeEnd] = useState("");
  const [appliedFilters, setAppliedFilters] = useState("");
  const [placeSearch, setPlaceSearch] = useState("");
  const [status, setStatus] = useState("");
  const [rankedIds, setRankedIds] = useState<string[]>([]);
  const [loadingSpecies, setLoadingSpecies] = useState(true);
  const [searching, setSearching] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);


  const token = accessToken || process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  const longitude = initialCenter[0];
  const latitude = initialCenter[1];

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/fishSpecies", { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error(`Species API returned ${response.status}`);
        return response.json() as Promise<{ species: Species[] }>;
      })
      .then(data => {
        if (!Array.isArray(data.species)) throw new Error("Unexpected species response");
        speciesRef.current = new Map(data.species.map(item => [item.id, item.common_name]));
        setSpecies(data.species);
      })
      .catch(error => {
        if (!controller.signal.aborted) setStatus(`Species list unavailable: ${String(error)}`);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingSpecies(false);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!mapContainerRef.current || !token) return;

    const map = new mapboxgl.Map({
      accessToken: token,
      container: mapContainerRef.current,
      center: [longitude, latitude],
      zoom: initialZoom,
      style: "mapbox://styles/mapbox/outdoors-v12",
    });
    mapRef.current = map;
    const mapSizeObserver = new ResizeObserver(() => map.resize());
    mapSizeObserver.observe(mapContainerRef.current);
    map.addControl(new mapboxgl.NavigationControl(), "top-right");

    map.on("load", () => {
      map.addSource("fish", {
        type: "vector",
        tiles: [tileUrl()],
        minzoom: 7,
        maxzoom: 22,
      });
      map.addLayer({
        id: "fish",
        type: "circle",
        source: "fish",
        "source-layer": "fish",
        paint: {
          "circle-color": OTHER_COLOR,
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 7, 3, 12, 6, 16, 10],
          "circle-opacity": 0.0,
          "circle-stroke-color": "#ffffff",
          "circle-stroke-width": 1,
        },
      });
      map.addLayer({
        id: "fish-heatmap",
        type: "heatmap",
        source: "fish",
        "source-layer": "fish",
        layout: { visibility: "none" },
        paint: {
          "heatmap-radius": ["interpolate", ["linear"], ["zoom"], 4, 8, 12, 16],
          "heatmap-intensity": 0.35,
          "heatmap-opacity": 0.8,
          "heatmap-color": ["interpolate", ["linear"], ["heatmap-density"],
            0,    "rgba(0,0,0,0)",
            0.1, "rgba(26,152,80,0.25)",
            0.3,  "rgba(166,217,106,0.5)",
            0.6, "rgba(255,255,191,0.75)",
            0.9,  "rgba(253,174,97,0.875)",
            1,    "rgba(215,48,39,1)",
          ] satisfies mapboxgl.ExpressionSpecification,
        },
      });
      
      map.on("idle", () => {
        const bucket = Math.round(map.getZoom() / ZOOM_STEP);
        if (bucket === zoomBucketRef.current && !colorsDirtyRef.current) return;
        zoomBucketRef.current = bucket;
        colorsDirtyRef.current = false;

        const counts = new Map<string, number>();
        for (const f of map.queryRenderedFeatures({ layers: ["fish"] })) {
          const id = String(f.properties?.taxon_id ?? "");
          if (id) counts.set(id, (counts.get(id) ?? 0) + 1);
        }
        if (counts.size > 0) {
          setRankedIds([...counts.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id));
          rankingReadyRef.current = true;
        }
      });

      map.on("mouseenter", "fish", () => { map.getCanvas().style.cursor = "pointer"; });
      map.on("mouseleave", "fish", () => { map.getCanvas().style.cursor = ""; });
      map.on("click", "fish", event => {
        const feature = event.features?.[0];
        if (!feature || feature.geometry.type !== "Point") return;
        const [featureLongitude, featureLatitude] = feature.geometry.coordinates;
        if (!Number.isFinite(featureLongitude) || !Number.isFinite(featureLatitude)) return;
        const anchoredLongitude = featureLongitude + 360 * Math.round((event.lngLat.lng - featureLongitude) / 360);
        const id = String(feature.properties?.taxon_id ?? "");
        const catch_id = String(feature.properties?.catch_id ?? "");
        const name = speciesRef.current.get(id) || "Fish catch";
        const date = feature.properties?.caught_at ? new Date(feature.properties.caught_at) : null;
        console.log(date);

        const date_fmt = new Intl.DateTimeFormat('en-US', {
          dateStyle: 'medium',
          timeStyle: 'short', 
        });

        const formattedDate = date ? `<p class=\"col-span-3 self-justify-end row-span-1 text-wrap text-xs\">${date_fmt.format(date)}</p>` : ``;
        const formattedName = `<p class=\"col-span-4 row-span-1 font-semibold font-title text-lg\">${name}</p>`

        new mapboxgl.Popup({ closeButton: false })
          .setLngLat([anchoredLongitude, featureLatitude])
          .setHTML(`<div class=\"grid grid-cols-4 grid-rows-2 gap-1\">${formattedName}${formattedDate}<a href=\"/catch/${catch_id}\" class=\"text-blue-600 justify-self-end underline hover:text-blue-800 col-span-4 font-medium\"> View Catch ></a></div>`)
          .addTo(map);
      });
      setMapReady(true);
    });

    return () => {
      mapSizeObserver.disconnect();
      mapRef.current = null;
      map.remove();
    };
  }, [longitude, latitude, initialZoom, token]);

  useEffect(() => {
    if (!mapReady) return;
    const map = mapRef.current;
    const source = map?.getSource("fish") as mapboxgl.VectorTileSource | undefined;
    if (!source) return;
    source.setTiles([tileUrl(appliedFilters)]);
  }, [appliedFilters, mapReady]);
  
  useEffect(() => {
    if (!mapReady) return;
    const map = mapRef.current;
    if (!map?.getLayer("fish-heatmap")) return;
    
    const paintOpacity = rankingReadyRef.current
      ? 0.85
      : 0.0;
    const paintColor = rankingReadyRef.current
      ? rankedPaint(rankedIds)
      : OTHER_COLOR;

    map.setPaintProperty("fish", "circle-opacity", paintOpacity)
    map.setPaintProperty("fish", "circle-color", paintColor);
    map.setLayoutProperty("fish", "visibility", heatmap ? "none" : "visible");
    map.setLayoutProperty("fish-heatmap", "visibility", heatmap ? "visible" : "none");
  }, [heatmap, mapReady, rankedIds]);
  
  useEffect(() => { colorsDirtyRef.current = true; }, [appliedFilters]);

  function applyFilters() {
    if (dateStart && dateEnd && dateStart > dateEnd) {
      setStatus("End date cannot be earlier than start date.");
      return;
    }
    const params = new URLSearchParams();
    if (selectedTaxon) params.append("taxon", selectedTaxon);
    if (dateStart) params.set("dateStart", dateStart);
    if (dateEnd) params.set("dateEnd", dateEnd);
    if (timeStart) params.set("timeStart", timeStart);
    if (timeEnd) params.set("timeEnd", timeEnd);
    setAppliedFilters(params.toString());
    setStatus("Map filters applied.");
  }

  function resetFilters() {
    setSelectedTaxon("");
    setDateStart("");
    setDateEnd("");
    setTimeStart("");
    setTimeEnd("");
    setAppliedFilters("");
    setStatus("Map filters cleared.");
  }

  async function searchLocation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = placeSearch.trim();
    if (!query || !mapRef.current) return;
    if (!token) {
      setStatus("Mapbox access token is missing.");
      return;
    }
    if (query.length > 256 || query.includes(";")) {
      setStatus("Enter a shorter location without semicolons.");
      return;
    }

    setSearching(true);
    setStatus("");
    try {
      const params = new URLSearchParams({
        q: query,
        access_token: token,
        autocomplete: "false",
        limit: "1",
        proximity: `${mapRef.current.getCenter().lng},${mapRef.current.getCenter().lat}`,
      });
      const response = await fetch(`https://api.mapbox.com/search/geocode/v6/forward?${params}`);
      if (!response.ok) throw new Error(`Location search returned ${response.status}`);
      const result = await response.json() as {
        features?: Array<{ geometry?: { coordinates?: number[] }; properties?: { name?: string } }>;
      };
      const coordinates = result.features?.[0]?.geometry?.coordinates;
      if (!coordinates || coordinates.length < 2 || !coordinates.every(Number.isFinite)) {
        setStatus("No matching location found.");
        return;
      }
      mapRef.current?.flyTo({ center: [coordinates[0], coordinates[1]], zoom: 12 });
      setStatus(`Moved map to ${result.features?.[0]?.properties?.name || query}.`);
    } catch (error) {
      setStatus(`Location search failed: ${String(error)}`);
    } finally {
      setSearching(false);
    }
  }
  
  const speciesNames = new Map(species.map(item => [item.id, item.common_name]));
  const topSpecies = rankedIds.slice(0, TOP_N)
    .map((id, index) => ({ name: speciesNames.get(id), color: RANK_COLORS[index] }))
    .filter(item => item.name);
  const otherCount = rankedIds.length - topSpecies.length;;

  return (
    <div className="relative h-screen min-h-[520px] w-full" style={{ position: "relative", height: "75vh", minHeight: 500, width: "100%" }} >
      <div ref={mapContainerRef} className="absolute inset-0" aria-label="Map of fish catches" style={{ position: "absolute", top: 0, left: 0, height: "75vh", minHeight: 500, width: "100%" }} />
      <section className="absolute left-3 top-3 z-10 max-h-[calc(100vh-1.5rem)] w-[min(22rem,calc(100vw-1.5rem))] overflow-y-auto rounded-xl border border-slate-200 bg-white p-4 text-slate-900 shadow-xl">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Filter catches</h2>
          <button type="button" aria-expanded={filtersOpen} aria-controls="fish-map-filter-panel" onClick={() => setFiltersOpen(open => !open)} className="rounded-md border border-slate-300 px-2 py-1 text-xs font-medium">
            {filtersOpen ? "Hide filters" : "Show filters"}
          </button>
        </div>
        <button type="button" aria-pressed={heatmap} onClick={() => setHeatmap(value => !value)}
          className="mt-2 rounded-md border border-slate-300 px-2 py-1 text-xs">
          {heatmap ? "Show markers" : "Show heatmap"}
        </button>
        {!heatmap && rankedIds.length > 0 && <details className="mt-2 text-xs">
          <summary className="cursor-pointer">Legend</summary>
          <ul className="mt-1 grid max-h-24 grid-cols-2 gap-1 overflow-y-auto">
            {topSpecies.map(item => <li key={item.name} className="flex items-center gap-1">
              <span aria-hidden="true" className="size-2 shrink-0 rounded-full"
                style={{ backgroundColor: item.color }} />
              {item.name}
            </li>)}
            {otherCount > 0 && <li className="flex items-center gap-1">
              <span aria-hidden="true" className="size-2 shrink-0 rounded-full"
                style={{ backgroundColor: OTHER_COLOR }} />
              Other ({otherCount})
            </li>}
          </ul>
        </details>}
        {filtersOpen && <div id="fish-map-filter-panel" className="mt-3">
        <form className="mb-4 flex gap-2" onSubmit={searchLocation}>
          <label className="sr-only" htmlFor="fish-map-place">Search a place</label>
          <input
            id="fish-map-place"
            className="min-w-0 flex-1 rounded-md border border-slate-300 px-2 py-2 text-sm"
            type="search"
            placeholder="Search a city or address"
            value={placeSearch}
            onChange={event => setPlaceSearch(event.target.value)}
          />
          <button type="submit" disabled={searching || !placeSearch.trim()} className="rounded-md bg-sky-700 px-3 py-2 text-sm font-medium text-white disabled:opacity-50">
            {searching ? "Finding" : "Go"}
          </button>
        </form>
        <div className="space-y-3">
          <div>
            <label htmlFor="fish-map-species" className="mb-1 block text-sm font-medium">Fish species</label>
            <select
              id="fish-map-species"
              value={selectedTaxon}
              onChange={event => setSelectedTaxon(event.target.value)}
              disabled={loadingSpecies}
              className="w-full rounded-md border border-slate-300 bg-white px-2 py-2 text-sm"
            >
              <option value="">All species</option>
              {species.map(item => <option key={item.id} value={item.id}>{item.common_name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-xs font-medium">From date
              <input type="date" value={dateStart} onChange={event => setDateStart(event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 px-1 py-2 text-sm" />
            </label>
            <label className="text-xs font-medium">To date
              <input type="date" value={dateEnd} onChange={event => setDateEnd(event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 px-1 py-2 text-sm" />
            </label>
            <label className="text-xs font-medium">From time
              <input type="time" value={timeStart} onChange={event => setTimeStart(event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 px-1 py-2 text-sm" />
            </label>
            <label className="text-xs font-medium">To time
              <input type="time" value={timeEnd} onChange={event => setTimeEnd(event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 px-1 py-2 text-sm" />
            </label>
          </div>
          <p className="text-xs text-slate-500">Date and time filters use Michigan local time.</p>
          <div className="flex gap-2">
            <button type="button" onClick={applyFilters} className="flex-1 rounded-md bg-emerald-700 px-3 py-2 text-sm font-semibold text-white">Apply filters</button>
            <button type="button" onClick={resetFilters} className="rounded-md border border-slate-300 px-3 py-2 text-sm font-medium">Clear</button>
          </div>
        </div>
        </div>}
        {status && <p className="mt-3 text-xs text-slate-700" role="status">{status}</p>}
        {!token && <p className="mt-3 text-xs text-red-700">NEXT_PUBLIC_MAPBOX_TOKEN is missing.</p>}
      </section>
    </div>
  );
}
