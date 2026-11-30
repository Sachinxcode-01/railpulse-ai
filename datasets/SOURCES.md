# RailPulse AI — Dataset Provenance, Licensing & Update Log

Last Updated: `2026-11-30`

RailPulse AI strictly distinguishes between open reference geographic metadata and illustrative/simulated operational datasets. **RailPulse AI never invents official Indian Railways / Western Railway / Central Railway timetables or operational platform assignments.**

---

## 1. Station Reference Metadata & Geographic Coordinates
- **Files**: `packages/constants/src/index.ts` (`MUMBAI_STATIONS`, `RAILWAY_LINES`), `packages/constants/src/network-intelligence.ts` (`buildMumbaiRailGeoJson`)
- **Coverage**:
  - **Primary Corridor**: Western Line (`WR`: `CCG`, `DR`, `BA`, `ADH`, `BVI`)
  - **Expanded Corridors**: Central Line (`CR`), Harbour Line (`HR`), Trans-Harbour Line (`TH`)
- **Provenance**: OpenStreetMap / public geographic reference coordinates (approximate station centroids for schematic and Leaflet GeoJSON map rendering) and public Devanagari/English station names.
- **License**: Open Data Commons Open Database License (ODbL) for OpenStreetMap-derived geographic reference points; map tiles rendered via OpenStreetMap (`© OpenStreetMap contributors`).
- **Update Timestamp**: `2026-11-30`

## 2. Illustrative Coach Configurations & Platform Zones
- **Files**: `packages/constants/src/network-intelligence.ts` (`getCoachConfiguration`, `getPlatformZones`)
- **Status**: **Illustrative / Unverified Reference Layout**
- **Description**: Provides 9-coach, 12-coach, and 15-coach category templates (`general`, `first_class`, `ladies`, `divyangjan`, `luggage`) and illustrative platform zone / FOB alignment hints for UI evaluation. Actual rake marshaling varies by service and railway division.
- **License**: RailPulse AI project internal sample data (MIT).
- **Update Timestamp**: `2026-11-30`

## 3. Simulated Departures & Crowd Demonstration Datasets
- **Files**:
  - `packages/constants/src/network-intelligence.ts` (`getIllustrativeDepartures`)
  - `apps/web/src/features/demo/demo-data.ts` (`DEMO_TRAIN_SNAPSHOTS`)
  - `apps/web/src/features/demo/demo-adapter.ts` (`getDemoStationDashboard`)
- **Status**: **Simulated / Demonstration Only (`isSimulatedSchedule: true`, `isDemoData: true`, `source: "demo_simulation"`)**
- **Description**: Relative departure offsets (`T+03 min (Illustrative)`) and simulated platform/crowd levels used solely for hackathon demonstration and UI testing. These are never presented as official railway schedules or live railway telemetry.
- **License**: RailPulse AI project internal sample data (MIT).
- **Update Timestamp**: `2026-11-30`
