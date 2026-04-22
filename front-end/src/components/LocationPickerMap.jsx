import { useEffect, useMemo } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";

function ViewUpdater({ center, zoom }) {
  const map = useMap();

  useEffect(() => {
    if (!center) return;
    map.setView(center, zoom, { animate: true });
  }, [map, center, zoom]);

  return null;
}

function ClickHandler({ onPick }) {
  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

export default function LocationPickerMap({ center, zoom, lat, lng, onPick , readOnly=false}) {
  const markerPos = useMemo(() => {
    if (lat == null || lng == null || lat === "" || lng === "") return null;
    const la = Number(lat);
    const lo = Number(lng);
    if (!Number.isFinite(la) || !Number.isFinite(lo)) return null;
    return [la, lo];
  }, [lat, lng]);

    return (
    <MapContainer center={center} zoom={zoom} style={{ height: 320, width: "100%" }}>
      <TileLayer
        attribution='&copy; OpenStreetMap contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <ViewUpdater center={center} zoom={zoom} />
      {!readOnly && <ClickHandler onPick={onPick} />}
      {markerPos && <Marker position={markerPos} />}
    </MapContainer>
  );

  
}