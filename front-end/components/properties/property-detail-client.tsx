"use client"

import { useEffect, useMemo, useState, type FormEvent } from "react"
import { listingsApi, reviewsApi, type Listing, type Review, assetUrl } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { PropertyMap } from "@/components/property-map"
import { MapPin, BedDouble, Bath, Maximize, MessageSquare, Star } from "lucide-react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"

export function PropertyDetailClient({ id }: { id: string }) {
  const [listing, setListing] = useState<Listing | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedImage, setSelectedImage] = useState(0)
  const [reviews, setReviews] = useState<Review[]>([])
  const [avgRating, setAvgRating] = useState<number | null>(null)
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: "" })
  const [reviewBusy, setReviewBusy] = useState(false)
  const [reviewError, setReviewError] = useState<string | null>(null)
  const router = useRouter()
  const { user } = useAuth()

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError(null)
      try {
        const data = await listingsApi.get(id)
        if (cancelled) return
        setListing(data)
        try {
          const reviewData = await reviewsApi.list(id)
          if (cancelled) return
          setReviews(reviewData.items || [])
          setAvgRating(reviewData.avgRating ?? null)
        } catch {
          if (cancelled) return
          setReviews([])
          setAvgRating(null)
        }
      } catch (e) {
        if (cancelled) return
        setError(e instanceof Error ? e.message : "Failed to load listing")
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [id])

  const cover = useMemo(() => {
    const imgs = listing?.images || []
    if (!imgs.length) return "/placeholder.svg"
    const idx = Math.min(selectedImage, imgs.length - 1)
    return assetUrl(imgs[idx].fileUrl)
  }, [listing, selectedImage])

  if (loading) {
    return (
      <div className="container py-10">
        <div className="text-muted-foreground">Loading…</div>
      </div>
    )
  }

  if (error || !listing) {
    return (
      <div className="container py-10">
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-4">
          {error || "Listing not found"}
        </div>
      </div>
    )
  }

  const purposeLabel = listing.purpose === "sell" ? "For Sale" : listing.purpose === "rent" ? "For Rent" : listing.purpose
  const categoryLabel = listing.category === "residential" ? "Residential" : listing.category === "land" ? "Land" : listing.category
  const locationLabel =
    listing.location?.subcity || listing.location?.city || (listing.location ? "Hawassa" : "Hawassa")

  const canMessageOwner = !!user && user.id !== listing.ownerId
  const canReview = !!user && user.id !== listing.ownerId && listing.status === "approved"

  async function submitReview(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!user) {
      router.push("/login")
      return
    }

    setReviewBusy(true)
    setReviewError(null)
    try {
      await reviewsApi.create(listing.id, Number(reviewForm.rating), reviewForm.comment)
      const reviewData = await reviewsApi.list(listing.id)
      setReviews(reviewData.items || [])
      setAvgRating(reviewData.avgRating ?? null)
      setReviewForm({ rating: 5, comment: "" })
    } catch (e) {
      setReviewError(e instanceof Error ? e.message : "Failed to post review")
    } finally {
      setReviewBusy(false)
    }
  }

  function renderStars(value: number, interactive = false) {
    return (
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type={interactive ? "button" : "button"}
            onClick={interactive ? () => setReviewForm((prev) => ({ ...prev, rating: star })) : undefined}
            className={`focus:outline-none ${interactive ? "cursor-pointer" : "cursor-default"}`}
            aria-label={interactive ? `Set rating to ${star}` : `Rating ${star}`}
          >
            <Star className={`h-5 w-5 ${star <= value ? "fill-amber-400 text-amber-400" : "text-muted-foreground"}`} />
          </button>
        ))}
      </div>
    )
  }

  return (
    <>
      <section className="bg-muted">
        <div className="container py-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-3 aspect-16/10 bg-background rounded-lg overflow-hidden">
              <img src={cover} alt={listing.title} className="w-full h-full object-cover" />
            </div>
            <div className="hidden md:grid grid-rows-2 gap-4">
              {(listing.images || []).slice(1, 3).map((img, i) => (
                <button
                  key={img.fileUrl}
                  className="aspect-square bg-background rounded-lg overflow-hidden"
                  onClick={() => setSelectedImage(i + 1)}
                  type="button"
                >
                  <img src={assetUrl(img.fileUrl)} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
              {!listing.images?.length ? (
                <div className="aspect-square bg-background rounded-lg overflow-hidden" />
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <section className="py-8">
        <div className="container">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-8">
              <div>
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <Badge variant="secondary">{purposeLabel}</Badge>
                      <Badge variant="outline">{categoryLabel}</Badge>
                    </div>
                    <h1 className="text-3xl font-bold tracking-tight mb-2">{listing.title}</h1>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <MapPin className="h-5 w-5" />
                      <span>
                        {locationLabel}
                        {listing.location?.kebele ? ` • ${listing.location.kebele}` : ""}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-6 py-4 border-y">
                  {listing.residential?.bedrooms != null ? (
                    <div className="flex items-center gap-2">
                      <BedDouble className="h-5 w-5 text-muted-foreground" />
                      <span className="font-semibold">{listing.residential.bedrooms} Bedrooms</span>
                    </div>
                  ) : null}
                  {listing.residential?.bathrooms != null ? (
                    <div className="flex items-center gap-2">
                      <Bath className="h-5 w-5 text-muted-foreground" />
                      <span className="font-semibold">{listing.residential.bathrooms} Bathrooms</span>
                    </div>
                  ) : null}
                  <div className="flex items-center gap-2">
                    <Maximize className="h-5 w-5 text-muted-foreground" />
                    <span className="font-semibold">{listing.size} m²</span>
                  </div>
                </div>
              </div>

              <div>
                <h2 className="text-2xl font-bold mb-4">Description</h2>
                <div className="prose prose-neutral dark:prose-invert max-w-none">
                  <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">
                    {listing.description || "No description provided."}
                  </p>
                </div>
              </div>

              <div>
                <h2 className="text-2xl font-bold mb-4">Details</h2>
                <Card>
                  <CardContent className="p-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="flex justify-between py-2 border-b">
                        <span className="text-muted-foreground">Listing ID</span>
                        <span className="font-semibold">{listing.id}</span>
                      </div>
                      <div className="flex justify-between py-2 border-b">
                        <span className="text-muted-foreground">Status</span>
                        <span className="font-semibold">{listing.status}</span>
                      </div>
                      <div className="flex justify-between py-2 border-b">
                        <span className="text-muted-foreground">Category</span>
                        <span className="font-semibold capitalize">{listing.category}</span>
                      </div>
                      <div className="flex justify-between py-2 border-b">
                        <span className="text-muted-foreground">Purpose</span>
                        <span className="font-semibold capitalize">{listing.purpose}</span>
                      </div>
                      {listing.residential?.houseStatus ? (
                        <div className="flex justify-between py-2 border-b">
                          <span className="text-muted-foreground">House status</span>
                          <span className="font-semibold">{listing.residential.houseStatus}</span>
                        </div>
                      ) : null}
                      {listing.land?.type ? (
                        <div className="flex justify-between py-2 border-b">
                          <span className="text-muted-foreground">Land type</span>
                          <span className="font-semibold">{listing.land.type}</span>
                        </div>
                      ) : null}
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div>
                <h2 className="text-2xl font-bold mb-4">Location</h2>
                <div className="space-y-4">
                  <Card>
                    <CardContent className="p-6 space-y-2">
                      <p className="text-sm text-muted-foreground">Address</p>
                      <p className="font-medium">{listing.location?.addressText || "Not specified"}</p>
                      <p className="text-sm text-muted-foreground">Area</p>
                      <p className="font-medium">{listing.location?.area || "Not specified"}</p>
                      <p className="text-sm text-muted-foreground">City</p>
                      <p className="font-medium">{listing.location?.city || "Hawassa"}</p>
                      <p className="text-sm text-muted-foreground">Subcity</p>
                      <p className="font-medium">{listing.location?.subcity || "Hawassa"}</p>
                      {listing.location?.kebele ? (
                        <>
                          <p className="text-sm text-muted-foreground">Kebele</p>
                          <p className="font-medium">{listing.location.kebele}</p>
                        </>
                      ) : null}
                    </CardContent>
                  </Card>

                  <PropertyMap
                    propertyName={listing.title}
                    address={listing.location?.addressText || `${listing.location?.subcity || listing.location?.city || "Hawassa"}`}
                    coordinates={
                      listing.location?.latitude && listing.location?.longitude
                        ? { lat: listing.location.latitude, lng: listing.location.longitude }
                        : undefined
                    }
                  />
                </div>
              </div>

              <div>
                <h2 className="text-2xl font-bold mb-4">Reviews</h2>
                <div className="space-y-6">
                  <Card>
                    <CardContent className="p-6 space-y-4">
                      <div className="flex items-center justify-between gap-4 flex-wrap">
                        <div>
                          <p className="text-sm text-muted-foreground">Average rating</p>
                          <div className="flex items-center gap-3 mt-1">
                            <span className="text-3xl font-bold text-dark-800">
                              {avgRating != null ? avgRating.toFixed(1) : "—"}
                            </span>
                            {renderStars(avgRating || 0, false)}
                          </div>
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {reviews.length} review{reviews.length === 1 ? "" : "s"}
                        </div>
                      </div>

                      {reviews.length === 0 ? (
                        <p className="text-sm text-muted-foreground">No reviews yet.</p>
                      ) : (
                        <div className="space-y-4">
                          {reviews.map((review) => (
                            <div key={review.id} className="rounded-xl border border-light-200 p-4">
                              <div className="flex items-center justify-between gap-3 mb-2">
                                <div>
                                  <p className="font-medium">{review.userName || "Anonymous"}</p>
                                  <p className="text-xs text-muted-foreground">
                                    {review.createdAt ? new Date(review.createdAt).toLocaleDateString() : ""}
                                  </p>
                                </div>
                                {renderStars(review.rating, false)}
                              </div>
                              {review.comment ? <p className="text-sm text-dark-600 whitespace-pre-wrap">{review.comment}</p> : null}
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {canReview ? (
                    <Card>
                      <CardHeader>
                        <CardTitle>Write a review</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <form onSubmit={submitReview} className="space-y-4">
                          <div className="space-y-2">
                            <p className="text-sm font-medium">Rating</p>
                            {renderStars(reviewForm.rating, true)}
                          </div>
                          <div className="space-y-2">
                            <p className="text-sm font-medium">Comment</p>
                            <Textarea
                              value={reviewForm.comment}
                              onChange={(e) => setReviewForm((prev) => ({ ...prev, comment: e.target.value }))}
                              placeholder="Share your experience with this property"
                              className="min-h-28"
                            />
                          </div>
                          {reviewError ? <div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">{reviewError}</div> : null}
                          <Button type="submit" disabled={reviewBusy}>
                            <Star className="h-4 w-4 mr-2" />
                            {reviewBusy ? "Submitting..." : "Submit review"}
                          </Button>
                        </form>
                      </CardContent>
                    </Card>
                  ) : null}
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <Card className="sticky top-20">
                <CardContent className="p-6 space-y-5">
                  <div>
                    <div className="text-3xl font-bold text-primary">
                      {Number(listing.price || 0).toLocaleString()} ETB
                      {listing.purpose === "rent" ? <span className="text-base text-muted-foreground">/mo</span> : null}
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      {listing.purpose === "rent" ? "Monthly rent" : "Asking price"}
                    </p>
                  </div>

                  <Button
                    className="w-full"
                    size="lg"
                    onClick={() => {
                      if (!user) router.push("/login")
                      else router.push(`/messages?listing=${listing.id}&owner=${listing.ownerId}`)
                    }}
                    disabled={!canMessageOwner}
                  >
                    <MessageSquare className="h-5 w-5 mr-2" />
                    {user ? "Contact Owner" : "Log in to contact"}
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

