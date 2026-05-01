"use client"

import { useEffect, useMemo, useState } from "react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { PropertyCard } from "@/components/properties/property-card"
import { listingsApi, type Listing } from "@/lib/api"
import { HAWASSA_SUBCITIES } from "@/lib/hawassaLocations"

type Filters = {
  subcity: string
  category: string
  purpose: string
  search: string
  minPrice: string
  maxPrice: string
}

export function PropertiesBrowser() {
  const [items, setItems] = useState<Listing[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)

  const [filters, setFilters] = useState<Filters>({
    subcity: "",
    category: "",
    purpose: "",
    search: "",
    minPrice: "",
    maxPrice: "",
  })

  const [sortBy, setSortBy] = useState<"price-desc" | "price-asc" | "newest">("price-desc")

  const queryParams = useMemo(() => {
    const params: Record<string, string | number | undefined> = {
      page,
      limit: 12,
    }
    if (filters.subcity) params.city = "Hawassa"
    if (filters.subcity) params.subcity = filters.subcity
    if (filters.category) params.category = filters.category
    if (filters.purpose) params.purpose = filters.purpose
    if (filters.search) params.search = filters.search
    if (filters.minPrice) params.minPrice = filters.minPrice
    if (filters.maxPrice) params.maxPrice = filters.maxPrice

    if (sortBy === "price-desc") {
      params.sort = "price"
      params.order = "desc"
    } else if (sortBy === "price-asc") {
      params.sort = "price"
      params.order = "asc"
    } else {
      params.sort = "createdAt"
      params.order = "desc"
    }
    return params
  }, [filters, page, sortBy])

  async function load(reset = false) {
    setLoading(true)
    setError(null)
    try {
      const data = await listingsApi.list(queryParams)
      setItems(data.items || [])
      setTotal(data.total || 0)
      setTotalPages(data.totalPages || 1)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load listings")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryParams])

  function updateFilter<K extends keyof Filters>(k: K, v: Filters[K]) {
    setPage(1)
    setFilters((p) => ({ ...p, [k]: v }))
  }

  function clear() {
    setPage(1)
    setFilters({ subcity: "", category: "", purpose: "", search: "", minPrice: "", maxPrice: "" })
  }

  return (
    <section className="py-8">
      <div className="container">
        <div className="flex flex-col lg:flex-row gap-8">
          <aside className="lg:w-72 shrink-0 space-y-4">
            <div className="rounded-lg border bg-card p-4 space-y-3">
              <div>
                <div className="text-sm font-medium mb-1">Subcity</div>
                <Select value={filters.subcity} onValueChange={(v) => updateFilter("subcity", v)}>
                  <SelectTrigger>
                    <SelectValue placeholder="All subcities" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All subcities</SelectItem>
                    {HAWASSA_SUBCITIES.map((s) => (
                      <SelectItem key={s.name} value={s.name}>
                        {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <div className="text-sm font-medium mb-1">Category</div>
                <Select value={filters.category} onValueChange={(v) => updateFilter("category", v)}>
                  <SelectTrigger>
                    <SelectValue placeholder="All" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All</SelectItem>
                    <SelectItem value="residential">Residential</SelectItem>
                    <SelectItem value="land">Land</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <div className="text-sm font-medium mb-1">Purpose</div>
                <Select value={filters.purpose} onValueChange={(v) => updateFilter("purpose", v)}>
                  <SelectTrigger>
                    <SelectValue placeholder="All" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All</SelectItem>
                    <SelectItem value="sell">For Sale</SelectItem>
                    <SelectItem value="rent">For Rent</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className="text-sm font-medium mb-1">Min price</div>
                  <Input
                    type="number"
                    value={filters.minPrice}
                    onChange={(e) => updateFilter("minPrice", e.target.value)}
                    placeholder="ETB"
                  />
                </div>
                <div>
                  <div className="text-sm font-medium mb-1">Max price</div>
                  <Input
                    type="number"
                    value={filters.maxPrice}
                    onChange={(e) => updateFilter("maxPrice", e.target.value)}
                    placeholder="ETB"
                  />
                </div>
              </div>

              <div className="flex gap-2">
                <Button variant="outline" className="flex-1 bg-transparent" onClick={clear}>
                  Clear
                </Button>
              </div>
            </div>
          </aside>

          <div className="flex-1">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-6">
              <div className="flex-1">
                <div className="text-sm font-medium mb-1">Search</div>
                <Input
                  value={filters.search}
                  onChange={(e) => updateFilter("search", e.target.value)}
                  placeholder="Search by title or description…"
                />
              </div>

              <div className="w-full sm:w-56">
                <div className="text-sm font-medium mb-1">Sort</div>
                <Select value={sortBy} onValueChange={(v) => setSortBy(v as any)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="price-desc">Price: High to Low</SelectItem>
                    <SelectItem value="price-asc">Price: Low to High</SelectItem>
                    <SelectItem value="newest">Newest</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center justify-between mb-4">
              <p className="text-muted-foreground">
                <span className="font-semibold text-foreground">{total}</span> properties found
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  className="bg-transparent"
                  disabled={page <= 1 || loading}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  className="bg-transparent"
                  disabled={page >= totalPages || loading}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </Button>
              </div>
            </div>

            {error ? <div className="mb-6 rounded-lg border border-destructive/40 bg-destructive/10 p-4">{error}</div> : null}

            {loading && items.length === 0 ? (
              <div className="text-muted-foreground">Loading…</div>
            ) : items.length === 0 ? (
              <div className="rounded-lg border bg-card p-8 text-center">
                <div className="text-lg font-semibold mb-1">No properties found</div>
                <div className="text-sm text-muted-foreground mb-4">Try adjusting your filters.</div>
                <Button onClick={clear} variant="outline" className="bg-transparent">
                  Clear filters
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {items.map((listing) => (
                  <PropertyCard key={listing.id} listing={listing} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

