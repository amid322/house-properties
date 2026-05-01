"use client"

import { Card, CardContent } from "@/components/ui/card"
import { MapPin, Navigation, Maximize2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useState } from "react"

interface PropertyMapProps {
  address: string
  coordinates?: { lat: number; lng: number }
  propertyName?: string
}

export function PropertyMap({ address, coordinates, propertyName }: PropertyMapProps) {
  const [isFullscreen, setIsFullscreen] = useState(false)

  // Default coordinates for Hawassa
  const lat = coordinates?.lat || 7.0621
  const lng = coordinates?.lng || 38.4761

  const handleGetDirections = () => {
    window.open(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`, "_blank")
  }

  const handleFullscreen = () => {
    setIsFullscreen(!isFullscreen)
  }

  return (
    <Card>
      <CardContent className="p-0 relative">
        <div className={`${isFullscreen ? "fixed inset-0 z-50" : "aspect-video"} bg-muted`}>
          <iframe
            width="100%"
            height="100%"
            frameBorder="0"
            style={{ border: 0 }}
            src={`https://www.openstreetmap.org/export/embed.html?bbox=${lng - 0.01},${lat - 0.01},${lng + 0.01},${lat + 0.01}&layer=mapnik&marker=${lat},${lng}`}
            allowFullScreen
          />

          <div className="absolute top-4 left-4 right-4 flex gap-2 justify-between">
            <Card className="shadow-lg">
              <CardContent className="p-3 flex items-start gap-2">
                <MapPin className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-sm">{propertyName || "Property Location"}</p>
                  <p className="text-xs text-muted-foreground">{address}</p>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="absolute bottom-4 right-4 flex gap-2">
            <Button size="sm" onClick={handleGetDirections}>
              <Navigation className="h-4 w-4 mr-2" />
              Directions
            </Button>
            <Button size="sm" variant="secondary" onClick={handleFullscreen}>
              <Maximize2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
