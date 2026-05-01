"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { MapPin, BedDouble, Bath, Maximize, Heart } from "lucide-react"
import Link from "next/link"
import { useState } from "react"
import type { Listing } from "@/lib/api"
import { assetUrl } from "@/lib/api"

interface PropertyCardProps {
  listing: Listing
}

export function PropertyCard({ listing }: PropertyCardProps) {
  const [isSaved, setIsSaved] = useState(false)
  const cover = listing.images?.[0]?.fileUrl ? assetUrl(listing.images[0].fileUrl) : "/placeholder.svg"
  const locationLabel =
    listing.location?.subcity || listing.location?.city || (listing.location ? "Hawassa" : "Hawassa")
  const purposeLabel = listing.purpose === "sell" ? "For Sale" : listing.purpose === "rent" ? "For Rent" : listing.purpose
  const categoryLabel = listing.category === "residential" ? "Residential" : listing.category === "land" ? "Land" : listing.category

  return (
    <Card className="overflow-hidden hover:shadow-lg transition-shadow group">
      <div className="aspect-[4/3] bg-muted relative overflow-hidden">
        <img
          src={cover}
          alt={listing.title}
          className="object-cover w-full h-full"
        />
        <Badge className="absolute top-3 left-3 bg-secondary">{purposeLabel}</Badge>
        <Badge className="absolute top-3 right-3 bg-primary">{categoryLabel}</Badge>
        <Button
          size="icon"
          variant="secondary"
          className="absolute bottom-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity"
          onClick={() => setIsSaved(!isSaved)}
        >
          <Heart className={`h-4 w-4 ${isSaved ? "fill-current text-red-500" : ""}`} />
        </Button>
      </div>
      <CardContent className="p-4 space-y-4">
        <div>
          <h3 className="font-semibold text-lg line-clamp-1">{listing.title}</h3>
          <div className="flex items-center gap-1 text-sm text-muted-foreground mt-1">
            <MapPin className="h-4 w-4 shrink-0" />
            <span className="line-clamp-1">
              {locationLabel}
              {listing.location?.kebele ? ` • ${listing.location.kebele}` : ""}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          {listing.residential?.bedrooms != null && (
            <div className="flex items-center gap-1">
              <BedDouble className="h-4 w-4" />
              <span>{listing.residential.bedrooms}</span>
            </div>
          )}
          {listing.residential?.bathrooms != null && (
            <div className="flex items-center gap-1">
              <Bath className="h-4 w-4" />
              <span>{listing.residential.bathrooms}</span>
            </div>
          )}
          <div className="flex items-center gap-1">
            <Maximize className="h-4 w-4" />
            <span>{listing.size}m²</span>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t">
          <div>
            <div className="text-xl font-bold text-primary">
              {Number(listing.price || 0).toLocaleString()} ETB
              {listing.purpose === "rent" && <span className="text-sm font-normal text-muted-foreground">/mo</span>}
            </div>
          </div>
          <Button size="sm" asChild>
            <Link href={`/properties/${listing.id}`}>View</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
