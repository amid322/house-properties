import { useEffect, useState } from "react";
import { Link } from "wouter";
import { apiFetch, assetUrl } from "../lib/api";
import { useAuth } from "../lib/auth-context";
import { HAWASSA_SUBCITIES } from "../lib/hawassaLocations";

export default function HomePage() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [total, setTotal] = useState(0);
  
  const [filters, setFilters] = useState({
    subcity: "",
    category: "",
    purpose: "",
    search: "",
    minPrice: "",
    maxPrice: "",
  });
  
  const [sortBy, setSortBy] = useState("price-desc");
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  async function loadListings(resetPage = true) {
    setLoading(true);
    setError("");
    
    if (resetPage) {
      setPage(1);
    }
    
    const currentPage = resetPage ? 1 : page;
    const params = new URLSearchParams();
    
    if (filters.subcity) params.set("city", "Hawassa");
    if (filters.subcity) params.set("subcity", filters.subcity);
    if (filters.category) params.set("category", filters.category);
    if (filters.purpose) params.set("purpose", filters.purpose);
    if (filters.search) params.set("search", filters.search);
    if (filters.minPrice) params.set("minPrice", filters.minPrice);
    if (filters.maxPrice) params.set("maxPrice", filters.maxPrice);
    
    params.set("page", currentPage);
    params.set("limit", "12");
    
    // Add sorting
    if (sortBy === "price-desc") {
      params.set("sort", "price");
      params.set("order", "desc");
    } else if (sortBy === "price-asc") {
      params.set("sort", "price");
      params.set("order", "asc");
    } else if (sortBy === "newest") {
      params.set("sort", "createdAt");
      params.set("order", "desc");
    }

    try {
      const data = await apiFetch(`/listings?${params.toString()}`);
      const list = Array.isArray(data) ? data : data?.items || [];
      const totalItems = Array.isArray(data) ? list.length : data?.total ?? list.length;
      
      if (resetPage) {
        setItems(list);
      } else {
        setItems(prev => [...prev, ...list]);
      }
      
      setTotal(totalItems);
      setHasMore(list.length === 12 && items.length + list.length < totalItems);
    } catch (e) {
      setError(e.message || "Failed to load listings");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadListings(true);
  }, [sortBy]);

  useEffect(() => {
    if (!user) {
      setUnreadNotifications(0);
      return;
    }
    apiFetch("/notifications/unread-count")
      .then((d) => setUnreadNotifications(d.unreadCount ?? 0))
      .catch(() => setUnreadNotifications(0));
  }, [user]);

  function handleFilterChange(key, value) {
    setFilters(prev => ({ ...prev, [key]: value }));
  }

  function handleSearch() {
    loadListings(true);
  }

  function handleLoadMore() {
    setPage(prev => prev + 1);
    loadListings(false);
  }

  function handleClearFilters() {
    setFilters({
      subcity: "",
      category: "",
      purpose: "",
      search: "",
      minPrice: "",
      maxPrice: "",
    });
    setTimeout(() => loadListings(true), 0);
  }

  return (
    <div className="min-h-screen bg-light-100">
      {/* Hero Section */}
      <div className="hero-gradient text-white py-16 px-4">
        <div className="container">
          <h1 className="text-3xl md:text-4xl lg:text-5xl font-display font-bold mb-4">
            Find a property in Hawassa
          </h1>
          <p className="text-white/80 text-lg">
            Discover your perfect home or investment opportunity
          </p>
        </div>
      </div>

      {user && unreadNotifications > 0 && (
        <div className="bg-light-100 border-b border-light-200">
          <div className="container py-3">
            <Link href="/notifications">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary-200 bg-primary-50/90 px-4 py-3 text-sm text-dark-800 shadow-sm cursor-pointer hover:border-primary-300 transition-colors">
                <span>
                  You have{" "}
                  <strong>{unreadNotifications}</strong> unread notification
                  {unreadNotifications === 1 ? "" : "s"}.
                </span>
                <span className="text-primary-700 font-medium">View →</span>
              </div>
            </Link>
          </div>
        </div>
      )}

      {/* Filters Section - Sticky */}
      <div className="sticky top-0 z-10 bg-white border-b border-light-300 shadow-soft">
        <div className="container py-4">
          <div className="flex flex-wrap items-end gap-3">
            {/* Subcity Filter */}
            <div className="flex-1 min-w-[160px]">
              <label className="block text-sm font-medium text-dark-600 mb-1">
                Subcity
              </label>
              <select
                value={filters.subcity}
                onChange={(e) => handleFilterChange("subcity", e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-light-300 bg-white focus:border-primary-400 focus:ring-2 focus:ring-primary-100 outline-none text-sm"
              >
                <option value="">All Subcities</option>
                {HAWASSA_SUBCITIES.map((sc) => (
                  <option key={sc.name} value={sc.name}>
                    {sc.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Category Filter */}
            <div className="flex-1 min-w-[140px]">
              <label className="block text-sm font-medium text-dark-600 mb-1">
                Category
              </label>
              <select
                value={filters.category}
                onChange={(e) => handleFilterChange("category", e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-light-300 bg-white focus:border-primary-400 focus:ring-2 focus:ring-primary-100 outline-none text-sm"
              >
                <option value="">All</option>
                <option value="residential">Residential</option>
                <option value="land">Land</option>
              </select>
            </div>

            {/* Purpose Filter */}
            <div className="flex-1 min-w-[120px]">
              <label className="block text-sm font-medium text-dark-600 mb-1">
                Purpose
              </label>
              <select
                value={filters.purpose}
                onChange={(e) => handleFilterChange("purpose", e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-light-300 bg-white focus:border-primary-400 focus:ring-2 focus:ring-primary-100 outline-none text-sm"
              >
                <option value="">All</option>
                <option value="sell">Sell</option>
                <option value="rent">Rent</option>
              </select>
            </div>

            {/* Price Range */}
            <div className="flex-1 min-w-[140px]">
              <label className="block text-sm font-medium text-dark-600 mb-1">
                Min Price
              </label>
              <input
                type="number"
                placeholder="Min ETB"
                value={filters.minPrice}
                onChange={(e) => handleFilterChange("minPrice", e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-light-300 focus:border-primary-400 focus:ring-2 focus:ring-primary-100 outline-none text-sm"
              />
            </div>

            <div className="flex-1 min-w-[140px]">
              <label className="block text-sm font-medium text-dark-600 mb-1">
                Max Price
              </label>
              <input
                type="number"
                placeholder="Max ETB"
                value={filters.maxPrice}
                onChange={(e) => handleFilterChange("maxPrice", e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-light-300 focus:border-primary-400 focus:ring-2 focus:ring-primary-100 outline-none text-sm"
              />
            </div>

            {/* Search Input */}
            <div className="flex-[2] min-w-[200px]">
              <label className="block text-sm font-medium text-dark-600 mb-1">
                Search
              </label>
              <input
                type="text"
                placeholder="Search by title..."
                value={filters.search}
                onChange={(e) => handleFilterChange("search", e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                className="w-full px-3 py-2 rounded-lg border border-light-300 focus:border-primary-400 focus:ring-2 focus:ring-primary-100 outline-none text-sm"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2">
              <button
                onClick={handleSearch}
                className="btn-primary px-6 py-2 text-sm whitespace-nowrap"
              >
                Search
              </button>
              <button
                onClick={handleClearFilters}
                className="btn-outline px-4 py-2 text-sm whitespace-nowrap"
              >
                Clear
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Results Bar */}
      <div className="container py-4">
        <div className="flex justify-between items-center">
          <p className="text-dark-600">
            {total} {total === 1 ? 'property' : 'properties'} found
          </p>
          
          {/* Sort Dropdown */}
          <div className="flex items-center gap-2">
            <label className="text-sm text-dark-600">Sort by:</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-light-300 bg-white focus:border-primary-400 focus:ring-2 focus:ring-primary-100 outline-none text-sm"
            >
              <option value="price-desc">Price: High to Low</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="newest">Newest First</option>
            </select>
          </div>
        </div>
      </div>

      {/* Listings Grid */}
      <div className="container pb-8">
        {error && (
          <div className="bg-error/10 text-error border border-error/20 rounded-lg p-4 mb-6">
            {error}
          </div>
        )}

        {loading && items.length === 0 ? (
          <SkeletonGrid />
        ) : items.length === 0 ? (
          <EmptyState onClear={handleClearFilters} />
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {items.map((listing) => (
                <PropertyCard key={listing.id} listing={listing} />
              ))}
            </div>

            {/* Load More Button */}
            {hasMore && (
              <div className="text-center mt-8">
                <button
                  onClick={handleLoadMore}
                  disabled={loading}
                  className="btn-outline px-8 py-3"
                >
                  {loading ? 'Loading...' : 'Load More Properties'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// Property Card Component
function PropertyCard({ listing }) {
  const coverUrl = listing.images?.[0]?.fileUrl
    ? assetUrl(listing.images[0].fileUrl)
    : null;

  return (
    <div className="card group hover:shadow-vibrant transition-all duration-300 overflow-hidden">
      {/* Image Placeholder */}
      <div className="relative h-56 bg-gradient-to-br from-primary-100 to-primary-200 overflow-hidden">
        {coverUrl ? (
          <img
            src={coverUrl}
            alt=""
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-6xl opacity-30">
              {listing.category === 'residential' ? '🏠' : '🌾'}
            </div>
          </div>
        )}
        {/* Status Badge */}
        <div className="absolute top-3 right-3">
          <span className={`badge text-xs ${
            listing.status === 'approved' ? 'badge-success' : 
            listing.status === 'pending' ? 'badge-warning' : 'badge-neutral'
          }`}>
            {listing.status || 'Pending'}
          </span>
        </div>
        {/* Purpose Badge */}
        <div className="absolute top-3 left-3">
          <span className="bg-white/90 backdrop-blur-sm text-dark-700 px-3 py-1 rounded-full text-xs font-medium">
            {listing.purpose === 'sell' ? 'For Sale' : 'For Rent'}
          </span>
        </div>
      </div>

      {/* Card Content */}
      <div className="p-5">
        <h3 className="text-lg font-semibold text-dark-800 mb-2 line-clamp-1 group-hover:text-primary-600 transition-colors">
          {listing.title}
        </h3>
        
        <div className="space-y-2 mb-4">
          <p className="text-2xl font-bold text-primary-600">
            {listing.price.toLocaleString()} ETB
            {listing.purpose === 'rent' && <span className="text-sm font-normal text-dark-500">/month</span>}
          </p>
          
          <p className="text-dark-600 text-sm">
            📍 {listing.location?.subcity || 'Hawassa'}
            {listing.location?.kebele && ` • ${listing.location.kebele}`}
          </p>
          
          <div className="flex items-center gap-4 text-sm text-dark-500">
            <span>{listing.size} m²</span>
            {listing.residential?.bedrooms && (
              <span>{listing.residential.bedrooms} beds</span>
            )}
          </div>
        </div>

        <Link href={`/listings/${listing.id}`}>
          <button className="w-full btn-outline py-2 text-sm group-hover:btn-primary transition-all duration-200">
            View Details
          </button>
        </Link>
      </div>
    </div>
  );
}

// Skeleton Loading Component
function SkeletonGrid() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {[...Array(6)].map((_, i) => (
        <div key={i} className="card overflow-hidden">
          <div className="h-56 bg-light-300 animate-pulse" />
          <div className="p-5 space-y-3">
            <div className="h-6 bg-light-300 rounded animate-pulse" />
            <div className="h-8 bg-light-300 rounded animate-pulse w-2/3" />
            <div className="h-4 bg-light-300 rounded animate-pulse" />
            <div className="h-4 bg-light-300 rounded animate-pulse w-1/2" />
            <div className="h-10 bg-light-300 rounded animate-pulse mt-4" />
          </div>
        </div>
      ))}
    </div>
  );
}

// Empty State Component
function EmptyState({ onClear }) {
  return (
    <div className="text-center py-16">
      <div className="text-6xl mb-4">🏠</div>
      <h3 className="text-xl font-semibold text-dark-800 mb-2">
        No properties found
      </h3>
      <p className="text-dark-600 mb-6">
        Try adjusting your filters or search criteria
      </p>
      <button onClick={onClear} className="btn-primary">
        Clear all filters
      </button>
    </div>
  );
}