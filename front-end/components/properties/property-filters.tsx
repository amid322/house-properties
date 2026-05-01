"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { Checkbox } from "@/components/ui/checkbox"
import { Button } from "@/components/ui/button"
import { useState } from "react"

export function PropertyFilters() {
  const [priceRange, setPriceRange] = useState([0, 10000000])

  return (
    <Card className="sticky top-20">
      <CardHeader>
        <CardTitle className="text-lg">Filters</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Price Range */}
        <div className="space-y-3">
          <Label>Price Range (ETB)</Label>
          <Slider value={priceRange} onValueChange={setPriceRange} min={0} max={10000000} step={100000} />
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>{priceRange[0].toLocaleString()}</span>
            <span>{priceRange[1].toLocaleString()}</span>
          </div>
        </div>

        {/* Bedrooms */}
        <div className="space-y-3">
          <Label>Bedrooms</Label>
          <div className="flex flex-wrap gap-2">
            {["Any", "1+", "2+", "3+", "4+", "5+"].map((bed) => (
              <Button key={bed} variant="outline" size="sm" className="flex-1 min-w-[60px] bg-transparent">
                {bed}
              </Button>
            ))}
          </div>
        </div>

        {/* Bathrooms */}
        <div className="space-y-3">
          <Label>Bathrooms</Label>
          <div className="flex flex-wrap gap-2">
            {["Any", "1+", "2+", "3+", "4+"].map((bath) => (
              <Button key={bath} variant="outline" size="sm" className="flex-1 min-w-[60px] bg-transparent">
                {bath}
              </Button>
            ))}
          </div>
        </div>

        {/* Property Features */}
        <div className="space-y-3">
          <Label>Features</Label>
          <div className="space-y-2">
            {["Parking", "Garden", "Security", "Furnished", "Pool"].map((feature) => (
              <div key={feature} className="flex items-center gap-2">
                <Checkbox id={feature} />
                <Label htmlFor={feature} className="text-sm font-normal cursor-pointer">
                  {feature}
                </Label>
              </div>
            ))}
          </div>
        </div>

        <Button className="w-full bg-transparent" variant="outline">
          Reset Filters
        </Button>
      </CardContent>
    </Card>
  )
}
