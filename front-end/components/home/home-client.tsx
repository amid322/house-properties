"use client"

import React, { useEffect, useState } from "react"
import { listingsApi, type Listing } from "@/lib/api"
import { PropertyCard } from "@/components/properties/property-card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export function HomeClient() {
  const [items, setItems] = useState<Listing[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [total, setTotal] = useState(0)

  const [filters, setFilters] = useState({
    subcity: "",
    category: "",
    purpose: "",
    search: "",
    minPrice: "",
    maxPrice: "",
  })

  const [sortBy, setSortBy] = useState("price-desc")

  async function loadListings(reset = true) {
    setLoading(true)
    setError(null)
    try {
      const currentPage = reset ? 1 : page
      const params: Record<string, any> = { page: currentPage, limit: 12 }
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
      } else if (sortBy === "newest") {
        params.sort = "createdAt"
        params.order = "desc"
      }

      const data = await listingsApi.list(params)
      const list = data?.items || []
      const t = data?.total ?? list.length

      if (reset) {
        setItems(list)
        setPage(1)
      } else {
        setItems((s) => [...s, ...list])
      }

      setTotal(t)
      setHasMore(list.length === 12 && (items.length + list.length) < t)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load listings")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadListings(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sortBy])

  function handleChange(key: string, value: string) {
    setFilters((p) => ({ ...p, [key]: value }))
  }

  return (
    <div className="flex-1">
      <section className="relative py-8">
        <div className="container">
          <div className="max-w-3xl mx-auto text-center mb-8">
            <h1 className="text-3xl font-bold">Find a property in Hawassa</h1>
            <p className="text-muted-foreground">Search and filter available listings</p>
          </div>

          <div className="bg-white rounded-lg p-4 shadow-sm">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <Label>Search</Label>
                <Input value={filters.search} onChange={(e) => handleChange("search", e.target.value)} placeholder="Search by title or location" />
              </div>
              <div>
                <Label>Category</Label>
                <select className="w-full p-2 border rounded" value={filters.category} onChange={(e) => handleChange("category", e.target.value)}>
                  <option value="">All</option>
                  <option value="residential">Residential</option>
                  <option value="land">Land</option>
                </select>
              </div>
              <div className="flex items-end gap-2">
                <Button onClick={() => loadListings(true)}>Search</Button>
                <Button variant="outline" onClick={() => { setFilters({ subcity: "", category: "", purpose: "", search: "", minPrice: "", maxPrice: "" }); loadListings(true); }}>Clear</Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="container pb-8">
        {error && <div className="bg-red-50 text-red-700 p-3 rounded mb-4">{error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((it) => (
            <PropertyCard key={it.id} listing={it} />
          ))}
        </div>

        {hasMore && (
          <div className="text-center mt-8">
            <Button onClick={() => { setPage((p) => p + 1); loadListings(false); }} disabled={loading}>{loading ? 'Loading...' : 'Load More Properties'}</Button>
          </div>
        )}
      </section>
    </div>
  )
}

export default HomeClient
