"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { LocateFixed, Minus, Plus } from "lucide-react";
import { useEffect, useRef } from "react";
import {
  CROWD_LEVEL_META,
  buildMumbaiRailGeoJson,
  type CrowdLevel,
  type RailwayLineId,
} from "@railpulse/constants";
import { Button } from "@/components/ui/button";

export interface StationCrowdMapProps {
  selectedLine: RailwayLineId;
  selectedStationCode: string;
  stationCrowdMap: Record<string, CrowdLevel>;
  onSelectStation: (stationCode: string) => void;
}

export default function StationCrowdMap({
  selectedLine,
  selectedStationCode,
  stationCrowdMap,
  onSelectStation,
}: StationCrowdMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [19.06, 72.88],
      zoom: 11,
      zoomControl: false,
      touchZoom: true,
      scrollWheelZoom: false,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 18,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const group = layerGroupRef.current;
    const map = mapRef.current;
    if (!group || !map) return;

    group.clearLayers();
    const geoJson = buildMumbaiRailGeoJson(selectedLine);

    L.geoJSON(geoJson as unknown as GeoJSON.GeoJsonObject, {
      style: (feature) => {
        const color =
          typeof feature?.properties?.color === "string"
            ? feature.properties.color
            : "#22D3EE";
        return { color, weight: 4, opacity: 0.85 };
      },
      pointToLayer: (feature, latlng) => {
        const code = String(feature.properties?.code ?? "");
        const level = stationCrowdMap[code] ?? "unknown";
        const hex = CROWD_LEVEL_META[level].hex;
        const isSelected = code === selectedStationCode;
        return L.circleMarker(latlng, {
          radius: isSelected ? 10 : 7,
          fillColor: hex,
          color: isSelected ? "#F8FAFC" : "#070B14",
          weight: isSelected ? 3 : 2,
          opacity: 1,
          fillOpacity: 0.92,
        });
      },
      onEachFeature: (feature, layer) => {
        if (feature.properties?.featureKind === "station") {
          const code = String(feature.properties.code ?? "");
          const name = String(feature.properties.name ?? "");
          const level = stationCrowdMap[code] ?? "unknown";
          layer.bindTooltip(`${name} (${code}) · ${CROWD_LEVEL_META[level].label}`, {
            direction: "top",
          });
          layer.on("click", () => onSelectStation(code));
        }
      },
    }).addTo(group);
  }, [selectedLine, selectedStationCode, stationCrowdMap, onSelectStation]);

  return (
    <div className="relative overflow-hidden rounded-xl border border-(--rp-border) bg-midnight">
      <div
        ref={containerRef}
        className="h-72 w-full sm:h-88"
        aria-label="Geographic station crowd map"
      />
      {/* Mobile-friendly touch zoom controls */}
      <div
        className="absolute right-3 top-3 z-400 flex flex-col gap-1.5"
        role="group"
        aria-label="Map zoom controls"
      >
        <Button
          variant="secondary"
          size="icon"
          aria-label="Zoom in map"
          onClick={() => mapRef.current?.zoomIn()}
          className="h-10 w-10 bg-(--rp-bg-elevated)/90 backdrop-blur-sm"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </Button>
        <Button
          variant="secondary"
          size="icon"
          aria-label="Zoom out map"
          onClick={() => mapRef.current?.zoomOut()}
          className="h-10 w-10 bg-(--rp-bg-elevated)/90 backdrop-blur-sm"
        >
          <Minus className="h-4 w-4" aria-hidden="true" />
        </Button>
        <Button
          variant="secondary"
          size="icon"
          aria-label="Reset map view"
          onClick={() => mapRef.current?.setView([19.06, 72.88], 11)}
          className="h-10 w-10 bg-(--rp-bg-elevated)/90 backdrop-blur-sm"
        >
          <LocateFixed className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
