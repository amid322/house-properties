"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import dynamic from "next/dynamic"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { listingsApi } from "@/lib/api"
import { CITY, HAWASSA_DEFAULT_CENTER, HAWASSA_SUBCITIES } from "@/lib/hawassa-locations"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Upload } from "lucide-react"

const LocationPickerMap = dynamic(
  () => import("@/components/maps/location-picker-map").then((m) => m.LocationPickerMap),
  { ssr: false },
)

export function PropertyForm() {
  const router = useRouter()
  const { user } = useAuth()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [propertyImages, setPropertyImages] = useState<File[]>([])
  const [documents, setDocuments] = useState<File[]>([])
  const [imagePreviewUrls, setImagePreviewUrls] = useState<string[]>([])
  const [form, setForm] = useState({
    title: "",
    description: "",
    price: "",
    size: "",
    category: "residential",
    purpose: "sell",
    city: CITY,
    subcity: "",
    kebele: "",
    area: "",
    addressText: "",
    latitude: "",
    longitude: "",
    bedrooms: "",
    bathrooms: "",
    floors: "",
    houseStatus: "",
    landType: "",
    zoning: "",
  })

  useEffect(() => {
    const urls = propertyImages.map((file) => URL.createObjectURL(file))
    setImagePreviewUrls(urls)
    return () => urls.forEach((url) => URL.revokeObjectURL(url))
  }, [propertyImages])

  const selectedSubcity = useMemo(() => HAWASSA_SUBCITIES.find((s) => s.name === form.subcity), [form.subcity])
  const kebeleOptions = selectedSubcity ? selectedSubcity.kebeles : []
  const mapCenter = selectedSubcity ? selectedSubcity.center : HAWASSA_DEFAULT_CENTER
  const mapZoom = form.kebele ? 18 : form.subcity ? 17 : 13

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  function onSubcityChange(value: string) {
    setForm((prev) => ({
      ...prev,
      subcity: value,
      kebele: "",
      latitude: "",
      longitude: "",
    }))
  }

  function onMapPick(lat: number, lng: number) {
    setForm((prev) => ({ ...prev, latitude: lat.toFixed(6), longitude: lng.toFixed(6) }))
  }

  function validateFiles(files: File[], kind: "images" | "documents") {
    if (kind === "images") {
      const invalid = files.filter((f) => !f.type.startsWith("image/"))
      if (invalid.length > 0) return "All property images must be image files (JPEG, PNG, etc.)"
    } else {
      const invalid = files.filter((f) => !f.type.startsWith("image/") && f.type !== "application/pdf")
      if (invalid.length > 0) return "Documents must be images (JPEG, PNG) or PDF files"
    }
    const oversized = files.filter((f) => f.size > 5 * 1024 * 1024)
    if (oversized.length > 0) return "Each file must be less than 5MB"
    return null
  }

  function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || [])
    const fileError = validateFiles(files, "images")
    if (fileError) {
      setError(fileError)
      return
    }
    setPropertyImages(files)
    setError("")
  }

  function handleDocumentUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || [])
    const fileError = validateFiles(files, "documents")
    if (fileError) {
      setError(fileError)
      return
    }
    setDocuments(files)
    setError("")
  }

  function validateForm() {
    if (!form.title.trim()) return "Title is required"
    if (!form.price || Number(form.price) <= 0) return "Valid price is required"
    if (!form.size || Number(form.size) <= 0) return "Valid size is required"
    if (!form.subcity) return "Subcity is required"
    if (!form.kebele) return "Kebele is required"
    if (propertyImages.length < 2) return "At least 2 property images are required"
    if (documents.length === 0) return "At least one verification document is required"
    if (form.category === "residential") {
      if (!form.bedrooms || Number(form.bedrooms) < 0) return "Number of bedrooms is required"
      if (!form.bathrooms || Number(form.bathrooms) < 0) return "Number of bathrooms is required"
    } else if (!form.landType) {
      return "Land type is required"
    }
    return null
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!user?.isPhoneVerified) {
      setError("You must verify your phone number before posting a listing.")
      return
    }
    const validationError = validateForm()
    if (validationError) {
      setError(validationError)
      return
    }

    setSaving(true)
    setError("")
    const fd = new FormData()
    fd.append("title", form.title.trim())
    fd.append("description", form.description.trim())
    fd.append("price", form.price)
    fd.append("size", form.size)
    fd.append("category", form.category)
    fd.append("purpose", form.purpose)
    fd.append(
      "location",
      JSON.stringify({
        city: form.city,
        subcity: form.subcity,
        kebele: form.kebele,
        area: form.area,
        addressText: form.addressText,
        latitude: form.latitude || null,
        longitude: form.longitude || null,
      }),
    )
    if (form.category === "residential") {
      fd.append(
        "residential",
        JSON.stringify({
          bedrooms: Number(form.bedrooms),
          bathrooms: Number(form.bathrooms),
          floors: form.floors ? Number(form.floors) : null,
          houseStatus: form.houseStatus || null,
        }),
      )
    } else {
      fd.append(
        "land",
        JSON.stringify({
          type: form.landType,
          zoning: form.zoning || null,
        }),
      )
    }
    propertyImages.forEach((file) => fd.append("images", file))
    documents.forEach((file) => fd.append("documents", file))

    try {
      await listingsApi.create(fd)
      router.push("/dashboard/properties")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create listing")
    } finally {
      setSaving(false)
    }
  }

  if (!user?.isPhoneVerified) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Phone Verification Required</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            You must verify your phone number before you can post listings.
          </p>
          <Button asChild>
            <Link href="/verify-phone">Verify Phone Number</Link>
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error ? (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Basic Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Property Title*</Label>
            <Input id="title" value={form.title} onChange={(e) => update("title", e.target.value)} placeholder="e.g., Beautiful 3 Bedroom Villa in Tabor" required />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={form.description}
              onChange={(e) => update("description", e.target.value)}
              placeholder="Describe your property in detail..."
              className="min-h-28"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="price">Price (ETB)*</Label>
              <Input id="price" type="number" min="0" value={form.price} onChange={(e) => update("price", e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="size">Size (m²)*</Label>
              <Input id="size" type="number" min="0" value={form.size} onChange={(e) => update("size", e.target.value)} required />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Category*</Label>
              <Select value={form.category} onValueChange={(v) => update("category", v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="residential">Residential</SelectItem>
                  <SelectItem value="land">Land</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Purpose*</Label>
              <Select value={form.purpose} onValueChange={(v) => update("purpose", v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="sell">For Sale</SelectItem>
                  <SelectItem value="rent">For Rent</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Location</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>City</Label>
            <Input value={CITY} readOnly />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Subcity*</Label>
              <Select value={form.subcity} onValueChange={onSubcityChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Select subcity" />
                </SelectTrigger>
                <SelectContent>
                  {HAWASSA_SUBCITIES.map((s) => (
                    <SelectItem key={s.name} value={s.name}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Kebele*</Label>
              <Select value={form.kebele} onValueChange={(v) => update("kebele", v)} disabled={!form.subcity}>
                <SelectTrigger>
                  <SelectValue placeholder="Select kebele" />
                </SelectTrigger>
                <SelectContent>
                  {kebeleOptions.map((k) => (
                    <SelectItem key={k} value={k}>
                      {k}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="area">Area</Label>
            <Input id="area" value={form.area} onChange={(e) => update("area", e.target.value)} placeholder="e.g., Near Stadium" />
          </div>

          <div className="space-y-2">
            <Label htmlFor="addressText">Street Address</Label>
            <Input
              id="addressText"
              value={form.addressText}
              onChange={(e) => update("addressText", e.target.value)}
              placeholder="Full address"
            />
          </div>

          {form.subcity ? (
            <div className="rounded-md overflow-hidden border">
              <LocationPickerMap
                center={mapCenter}
                zoom={mapZoom}
                lat={form.latitude || null}
                lng={form.longitude || null}
                onPick={onMapPick}
              />
            </div>
          ) : null}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="latitude">Latitude</Label>
              <Input id="latitude" value={form.latitude} onChange={(e) => update("latitude", e.target.value)} placeholder="Auto-filled from map" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="longitude">Longitude</Label>
              <Input id="longitude" value={form.longitude} onChange={(e) => update("longitude", e.target.value)} placeholder="Auto-filled from map" />
            </div>
          </div>
        </CardContent>
      </Card>

      {form.category === "residential" ? (
        <Card>
          <CardHeader>
            <CardTitle>Residential Details</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label htmlFor="bedrooms">Bedrooms*</Label>
              <Input id="bedrooms" type="number" min="0" value={form.bedrooms} onChange={(e) => update("bedrooms", e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="bathrooms">Bathrooms*</Label>
              <Input id="bathrooms" type="number" min="0" value={form.bathrooms} onChange={(e) => update("bathrooms", e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="floors">Floors</Label>
              <Input id="floors" type="number" min="1" value={form.floors} onChange={(e) => update("floors", e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>House Status</Label>
              <Select value={form.houseStatus} onValueChange={(v) => update("houseStatus", v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="new">New</SelectItem>
                  <SelectItem value="good">Good Condition</SelectItem>
                  <SelectItem value="needs_renovation">Needs Renovation</SelectItem>
                  <SelectItem value="under_construction">Under Construction</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Land Details</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Land Type*</Label>
              <Select value={form.landType} onValueChange={(v) => update("landType", v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select land type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="commercial">Commercial</SelectItem>
                  <SelectItem value="residential">Residential</SelectItem>
                  <SelectItem value="agricultural">Agricultural</SelectItem>
                  <SelectItem value="industrial">Industrial</SelectItem>
                  <SelectItem value="mixed_use">Mixed Use</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="zoning">Zoning</Label>
              <Input id="zoning" value={form.zoning} onChange={(e) => update("zoning", e.target.value)} placeholder="e.g., R-1, C-2" />
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Property Images* (minimum 2)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <label className="block border-2 border-dashed rounded-lg p-8 text-center hover:border-primary transition-colors cursor-pointer">
            <Upload className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-sm font-medium mb-1">Click to upload property images</p>
            <p className="text-xs text-muted-foreground">JPEG, PNG, WebP (max 5MB each)</p>
            <input type="file" multiple accept="image/jpeg,image/png,image/jpg,image/webp" onChange={handleImageUpload} className="hidden" />
          </label>

          {imagePreviewUrls.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {imagePreviewUrls.map((url, idx) => (
                <div key={url} className="relative rounded-lg overflow-hidden border">
                  <img src={url} alt={`Preview ${idx + 1}`} className="w-full h-24 object-cover" />
                  <span className="absolute top-1 left-1 bg-black/70 text-white text-xs px-2 py-1 rounded">{idx + 1}</span>
                </div>
              ))}
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Verification Documents*</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <label className="block border-2 border-dashed rounded-lg p-8 text-center hover:border-primary transition-colors cursor-pointer">
            <Upload className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-sm font-medium mb-1">Click to upload ownership documents</p>
            <p className="text-xs text-muted-foreground">Images or PDF (max 5MB each)</p>
            <input type="file" multiple accept="image/jpeg,image/png,image/jpg,application/pdf" onChange={handleDocumentUpload} className="hidden" />
          </label>

          {documents.length > 0 ? (
            <div className="space-y-2">
              {documents.map((doc, idx) => (
                <div key={`${doc.name}-${idx}`} className="text-sm text-muted-foreground">
                  {idx + 1}. {doc.name} ({(doc.size / 1024).toFixed(1)} KB)
                </div>
              ))}
            </div>
          ) : null}
        </CardContent>
      </Card>

      <div className="flex gap-3">
        <Button type="submit" size="lg" disabled={saving} className="flex-1 sm:flex-initial">
          {saving ? "Creating Listing..." : "Create Listing"}
        </Button>
        <Button type="button" variant="outline" size="lg" disabled={saving} onClick={() => router.push("/dashboard/properties")}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
