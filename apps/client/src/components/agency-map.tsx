"use client";

import { GoogleMap, LoadScript, Marker } from "@react-google-maps/api";
import { getPublicEnv } from "@/lib/env";
import type { Agency } from "@/lib/database.types";

const containerStyle = { width: "100%", height: "320px", borderRadius: "1rem" };

export function AgencyMap({ agencies }: { agencies: Agency[] }) {
  const { googleMapsKey } = getPublicEnv();
  const center = agencies[0]
    ? { lat: agencies[0].lat, lng: agencies[0].lng }
    : { lat: 45.184246, lng: 0.721 };

  if (!googleMapsKey) {
    return (
      <div className="rounded-2xl border bg-muted/40 p-6 text-sm text-muted-foreground">
        Ajoutez <code className="text-xs">NEXT_PUBLIC_GOOGLE_MAPS_KEY</code> pour
        afficher la carte des agences.
        <ul className="mt-4 list-disc pl-5 space-y-1">
          {agencies.map((a) => (
            <li key={a.id}>
              <strong>{a.nom}</strong> — {a.adresse} (rayon {a.zone_km} km)
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <LoadScript googleMapsApiKey={googleMapsKey}>
      <GoogleMap mapContainerStyle={containerStyle} center={center} zoom={11}>
        {agencies.map((a) => (
          <Marker
            key={a.id}
            position={{ lat: a.lat, lng: a.lng }}
            title={a.nom}
          />
        ))}
      </GoogleMap>
    </LoadScript>
  );
}
