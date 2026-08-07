"use client";

import { useEffect, useState } from "react";
import {
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";

import "leaflet/dist/leaflet.css";

delete (L.Icon.Default.prototype as any)._getIconUrl;

L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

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
    click(e) {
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
    <div className="rounded-3xl border border-white/10 bg-white/[0.035] p-5 shadow-[0_18px_60px_rgba(0,0,0,0.22)]">
      <div className="mb-4">
        <h2 className="text-xl font-semibold text-white">
          Location Selection
        </h2>

        <p className="mt-2 text-sm text-zinc-500">
          Click anywhere on the map to choose the mineral survey
          location.
        </p>
        <button
  type="button"
  onClick={getCurrentLocation}
  disabled={isGettingLocation}
  className="mt-4 rounded-xl border border-white/10 bg-white/[0.06] px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/[0.1] disabled:cursor-not-allowed disabled:opacity-50"
>
  {isGettingLocation
    ? "Getting Location..."
    : "📍 Use My Current Location"}
</button>

{locationError ? (
  <p className="mt-3 text-sm text-red-400">
    {locationError}
  </p>
) : null}
<div className="mt-5 grid gap-3 sm:grid-cols-2">
  <input
    type="number"
    placeholder="Latitude"
    value={latitudeInput}
    onChange={(e) => setLatitudeInput(e.target.value)}
    className="rounded-xl border border-white/10 bg-zinc-950/70 px-4 py-3 text-sm text-white outline-none placeholder:text-zinc-600"
  />

  <input
    type="number"
    placeholder="Longitude"
    value={longitudeInput}
    onChange={(e) => setLongitudeInput(e.target.value)}
    className="rounded-xl border border-white/10 bg-zinc-950/70 px-4 py-3 text-sm text-white outline-none placeholder:text-zinc-600"
  />
</div>

<button
  type="button"
  onClick={applyManualLocation}
  className="mt-3 rounded-xl border border-white/10 bg-white/[0.06] px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/[0.1]"
>
  Apply Coordinates
</button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-white/10">
        <MapContainer
          center={defaultCenter}
          zoom={5}
          scrollWheelZoom
          style={{
            width: "100%",
            height: "420px",
          }}
        >
          <TileLayer
            attribution="© OpenStreetMap contributors"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <ClickHandler onChange={onChange} />

          <FlyToLocation location={value} />

          {value && (
            <Marker position={[value.lat, value.lng]} />
          )}
        </MapContainer>
      </div>
    </div>
  );
}