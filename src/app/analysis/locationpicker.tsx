"use client";

import { type CSSProperties, type ReactElement, type ReactNode, useEffect, useState } from "react";
import {
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";

import "leaflet/dist/leaflet.css";

type MapContainerViewProps = {
  children?: ReactNode;
  center: [number, number];
  zoom: number;
  scrollWheelZoom?: boolean;
  style?: CSSProperties;
};

type TileLayerViewProps = {
  attribution: string;
  url: string;
};

type MarkerViewProps = {
  position: [number, number];
};

const GarudMapContainer = MapContainer as unknown as (props: MapContainerViewProps) => ReactElement;
const GarudTileLayer = TileLayer as unknown as (props: TileLayerViewProps) => ReactElement;
const GarudMarker = Marker as unknown as (props: MarkerViewProps) => ReactElement;

export interface SelectedLocation {
  lat: number;
  lng: number;
}

interface Props {
  value: SelectedLocation | null;
  onChange: (location: SelectedLocation) => void;
}

function ClickHandler({
  onChange,
}: {
  onChange: (location: SelectedLocation) => void;
}) {
  useMapEvents({
    click(e: { latlng: { lat: number; lng: number } }) {
      onChange({
        lat: Number(e.latlng.lat.toFixed(6)),
        lng: Number(e.latlng.lng.toFixed(6)),
      });
    },
  });

  return null;
}

function FlyToLocation({
  location,
}: {
  location: SelectedLocation | null;
}) {
  const map = useMap();

  useEffect(() => {
    if (!location) return;

    map.flyTo([location.lat, location.lng], 13, {
      duration: 1,
    });
  }, [location, map]);

  return null;
}

export default function LocationPicker({
  value,
  onChange,
}: Props) {
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [latitudeInput, setLatitudeInput] = useState("");
  const [longitudeInput, setLongitudeInput] = useState("");
  const defaultCenter: [number, number] = [20.5937, 78.9629];

  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLocationError("Geolocation is not supported by this browser.");
      return;
    }

    setIsGettingLocation(true);
    setLocationError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const location = {
          lat: Number(position.coords.latitude.toFixed(6)),
          lng: Number(position.coords.longitude.toFixed(6)),
        };

        onChange(location);
        setIsGettingLocation(false);
      },
      () => {
        setLocationError(
          "Unable to get your location. Please allow location permission."
        );
        setIsGettingLocation(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
      }
    );
  };

  const applyManualLocation = () => {
    const lat = Number(latitudeInput);
    const lng = Number(longitudeInput);

    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      setLocationError("Please enter valid latitude and longitude.");
      return;
    }

    if (lat < -90 || lat > 90) {
      setLocationError("Latitude must be between -90 and 90.");
      return;
    }

    if (lng < -180 || lng > 180) {
      setLocationError("Longitude must be between -180 and 180.");
      return;
    }

    setLocationError(null);

    onChange({
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6)),
    });
  };

  return (
    <div className="overflow-hidden rounded-3xl border border-white/10 bg-zinc-950/70 shadow-[0_18px_60px_rgba(0,0,0,0.22)]">
      <div className="border-b border-white/10 bg-white/[0.035] p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-white">
              Location Selection
            </h2>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-500">
              Click the map, use your current position, or enter coordinates manually.
            </p>
          </div>
          {value ? (
            <div className="w-fit rounded-2xl border border-emerald-400/20 bg-emerald-400/10 px-3 py-2 text-xs font-semibold text-emerald-200">
              {value.lat.toFixed(4)}, {value.lng.toFixed(4)}
            </div>
          ) : null}
        </div>

        <button
          type="button"
          onClick={getCurrentLocation}
          disabled={isGettingLocation}
          className="mt-5 inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.06] px-4 py-2.5 text-sm font-semibold text-white transition hover:border-[color:var(--primary)]/35 hover:bg-white/[0.1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--primary)]/25 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 21s7-4.4 7-11a7 7 0 1 0-14 0c0 6.6 7 11 7 11z" />
            <circle cx="12" cy="10" r="2.5" />
          </svg>
          {isGettingLocation ? "Getting Location..." : "Use My Current Location"}
        </button>

        {locationError ? (
          <p className="mt-3 rounded-xl border border-red-400/20 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            {locationError}
          </p>
        ) : null}

        <div className="mt-5 grid gap-3 lg:grid-cols-[1fr_1fr_auto]">
          <input
            type="number"
            placeholder="Latitude"
            value={latitudeInput}
            onChange={(e) => setLatitudeInput(e.target.value)}
            className="rounded-xl border border-white/10 bg-zinc-950/70 px-4 py-3 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-[color:var(--primary)]/60"
          />

          <input
            type="number"
            placeholder="Longitude"
            value={longitudeInput}
            onChange={(e) => setLongitudeInput(e.target.value)}
            className="rounded-xl border border-white/10 bg-zinc-950/70 px-4 py-3 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-[color:var(--primary)]/60"
          />

          <button
            type="button"
            onClick={applyManualLocation}
            className="rounded-xl border border-white/10 bg-white/[0.06] px-4 py-3 text-sm font-semibold text-white transition hover:border-[color:var(--primary)]/35 hover:bg-white/[0.1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--primary)]/25"
          >
            Apply Coordinates
          </button>
        </div>
      </div>

      <div className="overflow-hidden">
        <GarudMapContainer
          center={defaultCenter}
          zoom={5}
          scrollWheelZoom
          style={{
            width: "100%",
            height: "420px",
          }}
        >
          <GarudTileLayer
            attribution="(c) OpenStreetMap contributors"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <ClickHandler onChange={onChange} />

          <FlyToLocation location={value} />

          {value && (
            <GarudMarker position={[value.lat, value.lng]} />
          )}
        </GarudMapContainer>
      </div>
    </div>
  );
}
