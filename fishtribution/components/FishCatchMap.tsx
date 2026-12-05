"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import mapboxgl from "mapbox-gl";
import { DEMO_FISH_SPECIES } from "@/lib/demo-fish-species";
import type { FishSpecies } from "@/lib/types/fishSpecies";
import "mapbox-gl/dist/mapbox-gl.css";

export interface MapProps {
  initialCenter?: [number, number];
  initialZoom?: number;
  accessToken?: string;
}

const DEFAULT_CENTER: [number, number] = [-83.75, 42.28];
const MAP_LAYERS = [
  { id: "demo", route: "demoFishTiles", label: "Demonstration catches", color: "#0f766e", maxZoom: 14 },
  { id: "fish", route: "fishTiles", label: "Your catches", color: "#c2410c", maxZoom: 22 },
] as const;
const tileUrl = (route: string, filters = "") =>
  `${window.location.origin}/api/${route}/{z}/{x}/{y}${filters ? `?${filters}` : ""}`;
const speciesColors = ["#0969a2", "#a02c61", "#066c56", "#875a00", "#623bab", "#a84316", "#344268"];
const speciesColor = (name: string) => {
  const hash = [...name].reduce((value, letter) => (value * 31 + letter.charCodeAt(0)) >>> 0, 0);
  return speciesColors[hash % speciesColors.length];
};
const speciesPaint = (items: FishSpecies[]): mapboxgl.Expression | string => items.length
  ? ["match", ["get", "taxon_id"], ...items.flatMap(item => [item.id, speciesColor(speciesKey(item))]), "#344268"]
  : "#344268";
const speciesKey = (item: FishSpecies) => item.scientific_name.trim().toLowerCase();

export default function FishCatchMap({
  initialCenter = DEFAULT_CENTER,
  initialZoom = 12,
  accessToken,
}: MapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const speciesRef = useRef<Map<string, string>>(new Map());
  const appliedFiltersRef = useRef({ demo: "", fish: "" });
  const [species, setSpecies] = useState<FishSpecies[]>(DEMO_FISH_SPECIES);
  const [heatmap, setHeatmap] = useState(false);
  const [selectedTaxon, setSelectedTaxon] = useState("");
  const [dateStart, setDateStart] = useState("");
  const [dateEnd, setDateEnd] = useState("");
  const [timeStart, setTimeStart] = useState("");
  const [timeEnd, setTimeEnd] = useState("");
  const [appliedFilters, setAppliedFilters] = useState({ demo: "", fish: "" });
  const [placeSearch, setPlaceSearch] = useState("");
  const [status, setStatus] = useState("");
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
        return response.json() as Promise<{ species: FishSpecies[] }>;
      })
      .then(data => {
        if (!Array.isArray(data.species)) throw new Error("Unexpected species response");
        speciesRef.current = new Map(data.species.map(item => [item.id, item.common_name]));
        const merged = new Map(DEMO_FISH_SPECIES.map(item => [speciesKey(item), item]));
        for (const item of data.species) merged.set(speciesKey(item), item);
        setSpecies([...merged.values()].sort((a, b) => a.common_name.localeCompare(b.common_name)));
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

    const localDate = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });
    map.on("load", () => {
      for (const layer of MAP_LAYERS) {
        map.addSource(layer.id, {
          type: "vector",
          tiles: [tileUrl(layer.route, appliedFiltersRef.current[layer.id])],
          minzoom: 7,
          maxzoom: layer.maxZoom,
        });
        map.addLayer({
          id: layer.id,
          type: "circle",
          source: layer.id,
          "source-layer": layer.id,
          paint: {
            "circle-color": speciesPaint(layer.id === "demo" ? DEMO_FISH_SPECIES : []),
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 7, 2, 12, 4, 16, 8],
            "circle-opacity": 0.85,
            "circle-stroke-color": layer.color,
            "circle-stroke-width": 2,
          },
        });
        map.addLayer({
          id: `${layer.id}-heat`,
          type: "heatmap",
          source: layer.id,
          "source-layer": layer.id,
          layout: { visibility: "none" },
          paint: {
            "heatmap-radius": ["interpolate", ["linear"], ["zoom"], 7, 10, 15, 26],
            "heatmap-opacity": 0.75,
            "heatmap-color": ["interpolate", ["linear"], ["heatmap-density"],
              0, "rgba(255,255,255,0)", 0.3, layer.color, 1, layer.id === "demo" ? "#073d76" : "#8c172b"],
          },
        });
        map.on("mouseenter", layer.id, () => { map.getCanvas().style.cursor = "pointer"; });
        map.on("mouseleave", layer.id, () => { map.getCanvas().style.cursor = ""; });
      }

      map.on("click", event => {
        const feature = map.queryRenderedFeatures(event.point, { layers: ["demo", "fish"] })[0];
        if (!feature || feature.geometry.type !== "Point") return;
        const [longitude, latitude] = feature.geometry.coordinates;
        const anchoredLongitude = longitude + 360 * Math.round((event.lngLat.lng - longitude) / 360);
        const id = String(feature.properties?.taxon_id ?? "");
        const demo = feature.layer?.id === "demo";
        const name = (demo ? DEMO_FISH_SPECIES.find(item => item.id === id)?.common_name : speciesRef.current.get(id)) || "Fish catch";
        const label = demo ? "Demonstration catch" : "Your catch";
        const epochSeconds = feature.properties?.caught_at_epoch;
        const date = typeof epochSeconds === "number" && Number.isFinite(epochSeconds)
          ? localDate.format(epochSeconds * 1000) : "";
        new mapboxgl.Popup({ closeButton: true })
          .setLngLat([anchoredLongitude, latitude])
          .setText(`${label} · ${name}${date ? ` · ${date}` : ""}`)
          .addTo(map);
      });
    });

    return () => {
      mapSizeObserver.disconnect();
      mapRef.current = null;
      map.remove();
    };
  }, [longitude, latitude, initialZoom, token]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const updateStyle = () => {
      if (!map.getLayer("fish")) return;
      map.setPaintProperty("fish", "circle-color", speciesPaint(species));
      for (const { id } of MAP_LAYERS) {
        map.setLayoutProperty(id, "visibility", heatmap ? "none" : "visible");
        map.setLayoutProperty(`${id}-heat`, "visibility", heatmap ? "visible" : "none");
      }
    };
    updateStyle();
    map.on("load", updateStyle);
    return () => { map.off("load", updateStyle); };
  }, [heatmap, species, longitude, latitude, initialZoom, token]);

  useEffect(() => {
    appliedFiltersRef.current = appliedFilters;
    const map = mapRef.current;
    for (const layer of MAP_LAYERS) {
      const source = map?.getSource(layer.id) as mapboxgl.VectorTileSource | undefined;
      source?.setTiles([tileUrl(layer.route, appliedFilters[layer.id])]);
    }
  }, [appliedFilters]);

  function applyFilters() {
    if (dateStart && dateEnd && dateStart > dateEnd) {
      setStatus("End date cannot be earlier than start date.");
      return;
    }
    const params = new URLSearchParams();
    if (selectedTaxon) params.append("taxon", selectedTaxon);
    if (dateStart || dateEnd || timeStart || timeEnd) {
      params.set("timeZone", new Intl.DateTimeFormat().resolvedOptions().timeZone);
    }
    if (dateStart) params.set("dateStart", dateStart);
    if (dateEnd) params.set("dateEnd", dateEnd);
    if (timeStart) params.set("timeStart", timeStart);
    if (timeEnd) params.set("timeEnd", timeEnd);
    const fish = params.toString();
    const selected = species.find(item => item.id === selectedTaxon);
    if (selected) {
      const demoSpecies = DEMO_FISH_SPECIES.find(item => speciesKey(item) === speciesKey(selected));
      params.set("taxon", demoSpecies?.id ?? selectedTaxon);
    }
    setAppliedFilters({ fish, demo: params.toString() });
    setStatus("Map filters applied.");
  }

  function resetFilters() {
    setSelectedTaxon("");
    setDateStart("");
    setDateEnd("");
    setTimeStart("");
    setTimeEnd("");
    setAppliedFilters({ demo: "", fish: "" });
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

  return (
    <div className="relative h-[max(12rem,calc(100dvh-var(--tab-nav-height)))] w-full">
      <div ref={mapContainerRef} className="h-full w-full" aria-label="Map of fish catches" />
      <section className="absolute left-3 top-3 z-10 max-h-[calc(100%-1.5rem)] w-[min(22rem,calc(100%-4rem))] overflow-y-auto rounded-xl border border-slate-200 bg-white p-4 text-slate-900 shadow-xl">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Filter catches</h2>
          <button type="button" aria-expanded={filtersOpen} aria-controls="fish-map-filter-panel" onClick={() => setFiltersOpen(open => !open)} className="rounded-md border border-slate-300 px-2 py-1 text-xs font-medium">
            {filtersOpen ? "Hide filters" : "Show filters"}
          </button>
        </div>
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs">
          {MAP_LAYERS.map(layer => (
            <span key={layer.id} className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="size-2 rounded-full" style={{ backgroundColor: layer.color }} />
              {layer.label}
            </span>
          ))}
        </div>
        <button
          type="button"
          onClick={() => mapRef.current?.flyTo({ center: DEFAULT_CENTER, zoom: 12 })}
          className="mt-2 text-xs font-medium text-teal-800 underline underline-offset-2"
        >
          Explore Ann Arbor demo
        </button>
        <button type="button" aria-pressed={heatmap} className="ml-3 mt-2 rounded border border-slate-500 px-2 py-1 text-xs"
          onClick={() => setHeatmap(value => !value)}>{heatmap ? "Show markers" : "Show heatmap"}</button>
        {heatmap ? <p className="mt-2 text-xs">Stronger shading indicates more catches.</p> : (
          <details className="mt-2 text-xs">
            <summary className="cursor-pointer">Species colors</summary>
            <ul className="mt-1 grid max-h-32 grid-cols-2 gap-1 overflow-y-auto">
              {species.map(item => <li key={item.id} className="flex items-center gap-1">
                <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ backgroundColor: speciesColor(speciesKey(item)) }} />
                {item.common_name}
              </li>)}
            </ul>
          </details>
        )}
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
