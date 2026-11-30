"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useRef } from "react";
import { buildMumbaiRailGeoJson, type RailwayLineId } from "@railpulse/constants";

export interface MumbaiRouteMapProps {
  selectedLine?: RailwayLineId | "ALL";
  selectedStationCode: string;
  onSelectStation: (stationCode: string) => void;
}

export default function MumbaiRouteMap({
  selectedLine = "ALL",
  selectedStationCode,
  onSelectStation,
}: MumbaiRouteMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [19.06, 72.88],
      zoom: 11,
      zoomControl: true,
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
    const geoJson = buildMumbaiRailGeoJson(selectedLine === "ALL" ? undefined : selectedLine);

    const geoLayer = L.geoJSON(geoJson as unknown as GeoJSON.GeoJsonObject, {
      style: (feature) => {
        const color =
          typeof feature?.properties?.color === "string"
            ? feature.properties.color
            : "#22D3EE";
        const isPrimary = feature?.properties?.coverageTier === "primary";
        return {
          color,
          weight: isPrimary ? 5 : 3.5,
          opacity: 0.9,
        };
      },
      pointToLayer: (feature, latlng) => {
        const code = String(feature.properties?.code ?? "");
        const isSelected = code === selectedStationCode;
        return L.circleMarker(latlng, {
          radius: isSelected ? 9 : 6,
          fillColor: isSelected ? "#22D3EE" : "#070B14",
          color: isSelected ? "#F8FAFC" : "#22D3EE",
          weight: isSelected ? 3 : 2,
          opacity: 1,
          fillOpacity: 0.95,
        });
      },
      onEachFeature: (feature, layer) => {
        if (feature.properties?.featureKind === "station") {
          const code = String(feature.properties.code ?? "");
          const name = String(feature.properties.name ?? "");
          const nameMr = String(feature.properties.nameMr ?? "");
          layer.bindTooltip(`${name} (${code}) · ${nameMr}`, { direction: "top" });
          layer.on("click", () => onSelectStation(code));
        }
      },
    });

    geoLayer.addTo(group);
  }, [selectedLine, selectedStationCode, onSelectStation]);

  return (
    <div className="overflow-hidden rounded-xl border border-(--rp-border) bg-midnight">
      <div
        ref={containerRef}
        className="h-80 w-full sm:h-96"
        aria-label="Interactive Mumbai suburban railway GeoJSON map"
      />
    </div>
  );
}
