"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { listingsApi, type Listing } from "@/lib/api"
import { PropertyCard } from "@/components/properties/property-card"
import { Button } from "@/components/ui/button"

export function FeaturedListings() {
  const [items, setItems] = useState<Listing[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError(null)
      try {
        const res = await listingsApi.list({ page: 1, limit: 6, sort: "createdAt", order: "desc" })
        if (!cancelled) setItems(res.items || [])
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load listings")
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [])

  if (loading) {
    return <div className="text-sm text-muted-foreground">Loading listings…</div>
  }
  if (error) {
    return (
      <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-4">
        <p className="text-sm">{error}</p>
        <div className="mt-3">
          <Button variant="outline" className="bg-transparent" asChild>
            <Link href="/properties">Browse properties</Link>
          </Button>
        </div>
      </div>
    )
  }
  if (items.length === 0) {
    return (
      <div className="rounded-lg border bg-card p-8 text-center">
        <p className="text-sm text-muted-foreground">No approved listings yet.</p>
        <div className="mt-3">
          <Button asChild>
            <Link href="/properties">Browse properties</Link>
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {items.map((l) => (
        <PropertyCard key={l.id} listing={l} />
      ))}
    </div>
  )
}

