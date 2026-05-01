"use client"

import { useEffect, useMemo } from "react"
import L from "leaflet"
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet"

function ViewUpdater({ center, zoom }: { center: [number, number]; zoom: number }) {
  const map = useMap()

  useEffect(() => {
    map.setView(center, zoom, { animate: true })
  }, [map, center, zoom])

  return null
}

function ClickHandler({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng)
    },
  })
  return null
}

// Fix default marker icons when bundling in Next.js.
const defaultMarker = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
})

type Props = {
  center: [number, number]
  zoom: number
  lat: string | null
  lng: string | null
  onPick: (lat: number, lng: number) => void
}

export function LocationPickerMap({ center, zoom, lat, lng, onPick }: Props) {
  const markerPos = useMemo<[number, number] | null>(() => {
    if (lat == null || lng == null || lat === "" || lng === "") return null
    const la = Number(lat)
    const lo = Number(lng)
    if (!Number.isFinite(la) || !Number.isFinite(lo)) return null
    return [la, lo]
  }, [lat, lng])

  return (
    <MapContainer center={center} zoom={zoom} style={{ height: 320, width: "100%" }}>
      <TileLayer attribution='&copy; OpenStreetMap contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <ViewUpdater center={center} zoom={zoom} />
      <ClickHandler onPick={onPick} />
      {markerPos ? <Marker position={markerPos} icon={defaultMarker} /> : null}
    </MapContainer>
  )
}
