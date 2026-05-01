"use client"

import { useEffect, useMemo, useState } from "react"
import { favoritesApi, type FavoriteRow } from "@/lib/api"
import { PropertyCard } from "@/components/properties/property-card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Search, Heart } from "lucide-react"
import Link from "next/link"

export default function SavedPropertiesPage() {
  const [rows, setRows] = useState<FavoriteRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState("")

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError(null)
      try {
        const data = await favoritesApi.list()
        if (!cancelled) setRows(data || [])
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load favorites")
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return rows
    return rows.filter((r) => {
      const t = (r.listing?.title || "").toLowerCase()
      const loc = (r.listing?.location?.subcity || r.listing?.location?.city || "").toLowerCase()
      return t.includes(q) || loc.includes(q)
    })
  }, [rows, query])

  async function remove(listingId: string) {
    try {
      await favoritesApi.remove(listingId)
      setRows((prev) => prev.filter((x) => x.listing?.id !== listingId))
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to remove")
    }
  }

  return (
    <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Saved Properties</h1>
          <p className="text-muted-foreground mt-1">Your favorites from the backend.</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search saved properties..."
              className="pl-10"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <Button variant="outline" className="bg-transparent" asChild>
            <Link href="/properties">Browse</Link>
          </Button>
        </div>

        {error ? (
          <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm">{error}</div>
        ) : null}

        {loading ? (
          <div className="text-sm text-muted-foreground">Loading…</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 border rounded-lg bg-muted/30">
            <Heart className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-30" />
            <p className="text-muted-foreground text-lg mb-2">You haven't saved any properties yet</p>
            <p className="text-sm text-muted-foreground mt-1 mb-4">Browse properties and save your favorites.</p>
            <Button asChild>
              <Link href="/properties">Browse properties</Link>
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((row) => (
              <div key={row.favoriteId} className="relative group">
                <PropertyCard listing={row.listing} />
                <Button
                  size="sm"
                  variant="destructive"
                  className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => remove(row.listing.id)}
                >
                  Remove
                </Button>
              </div>
            ))}
          </div>
        )}
    </div>
  )
}
