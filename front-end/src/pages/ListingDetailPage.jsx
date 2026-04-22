import { useEffect, useState } from "react";
import { Link, useRoute, useLocation } from "wouter";
import { apiFetch, assetUrl } from "../lib/api";
import { useAuth } from "../lib/auth-context";
import PaymentPanel from "../components/PaymentPanel";
import LocationPickerMap from "../components/LocationPickerMap";

export default function ListingDetailPage() {
  const [, params] = useRoute("/listings/:id");
  const listingId = params?.id;
  const [, setLocation] = useLocation();
  const { user } = useAuth();

  const [listing, setListing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [selectedImage, setSelectedImage] = useState(0);

  const [reviews, setReviews] = useState([]);
  const [avgRating, setAvgRating] = useState(null);
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: "" });
  const [reviewBusy, setReviewBusy] = useState(false);

  const [isFavorited, setIsFavorited] = useState(false);
  const [favBusy, setFavBusy] = useState(false);
  
  const [showFullDescription, setShowFullDescription] = useState(false);

  async function loadListing() {
    if (!listingId) return;
    const data = await apiFetch(`/listings/${listingId}`);
    setListing(data);
  }

  async function loadReviews() {
    if (!listingId) return;
    try {
      const data = await apiFetch(`/reviews/${listingId}`);
      if (Array.isArray(data)) {
        setReviews(data);
        setAvgRating(null);
      } else {
        setReviews(data.items || []);
        setAvgRating(data.avgRating ?? null);
      }
    } catch {
      // Reviews might not be implemented yet
    }
  }

  async function loadFavoriteState() {
    if (!user || !listingId) return;
    try {
      const favs = await apiFetch("/favorites");
      const found = (favs || []).some((f) => f?.listing?.id === listingId || f?.listingId === listingId);
      setIsFavorited(found);
    } catch {
      // ignore
    }
  }

  async function initialLoad() {
    setLoading(true);
    setErr("");
    try {
      await Promise.all([loadListing(), loadReviews()]);
      if (user) await loadFavoriteState();
    } catch (e) {
      setErr(e.message || "Failed to load listing");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    initialLoad();
  }, [listingId, user?.id]);

  async function toggleFavorite() {
    if (!user) {
      setErr("Please login to use favorites");
      return;
    }
    if (!listingId) return;

    setFavBusy(true);
    setErr("");
    try {
      if (isFavorited) {
        await apiFetch(`/favorites/${listingId}`, { method: "DELETE" });
        setIsFavorited(false);
      } else {
        await apiFetch("/favorites", {
          method: "POST",
          body: JSON.stringify({ listingId }),
        });
        setIsFavorited(true);
      }
    } catch (e) {
      setErr(e.message || "Favorite action failed");
    } finally {
      setFavBusy(false);
    }
  }

  async function submitReview(e) {
    e.preventDefault();
    if (!user) {
      setErr("Please login to post a review");
      return;
    }
    setReviewBusy(true);
    setErr("");

    try {
      await apiFetch(`/reviews/${listingId}`, {
        method: "POST",
        body: JSON.stringify({
          rating: Number(reviewForm.rating),
          comment: reviewForm.comment,
        }),
      });
      setReviewForm({ rating: 5, comment: "" });
      await loadReviews();
    } catch (e2) {
      setErr(e2.message || "Failed to post review");
    } finally {
      setReviewBusy(false);
    }
  }

  function handleContactOwner() {
  if (!user) {
    setLocation("/login");
    return;
  }
  setLocation(`/messages?listing=${listingId}&owner=${listing.ownerId}`);
}

  function getStatusBadge(status) {
    const badges = {
      approved: "badge-success",
      pending: "badge-warning",
      rejected: "badge-error",
      sold: "badge-neutral",
    };
    return badges[status] || "badge-neutral";
  }

  function renderStars(rating) {
    return (
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <span
            key={star}
            className={`text-lg ${star <= rating ? "text-energy-400" : "text-light-300"}`}
          >
            ★
          </span>
        ))}
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-light-100 py-12">
        <div className="container">
          <div className="animate-pulse">
            <div className="h-8 bg-light-300 rounded w-1/3 mb-4"></div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <div className="h-96 bg-light-300 rounded-2xl mb-4"></div>
                <div className="grid grid-cols-4 gap-2">
                  {[...Array(4)].map((_, i) => (
                    <div key={i} className="h-20 bg-light-300 rounded-lg"></div>
                  ))}
                </div>
              </div>
              <div className="h-64 bg-light-300 rounded-2xl"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (err && !listing) {
    return (
      <div className="min-h-screen bg-light-100 py-12">
        <div className="container text-center">
          <div className="text-6xl mb-4">😕</div>
          <h2 className="text-xl font-semibold text-dark-800 mb-2">Failed to load listing</h2>
          <p className="text-dark-600 mb-4">{err}</p>
          <Link href="/">
            <button className="btn-primary">Back to Home</button>
          </Link>
        </div>
      </div>
    );
  }

  if (!listing) return null;

  const images = listing.images || [];
  const mainImage = images[selectedImage]?.fileUrl
    ? assetUrl(images[selectedImage].fileUrl)
    : null;
  const isOwner = user?.id === listing.ownerId;
  const canPurchase = listing.status === "approved" && !isOwner;

  return (
    <div className="min-h-screen bg-light-100 py-8">
      <div className="container">
        {/* Breadcrumb */}
        <div className="mb-6">
          <Link href="/">
            <span className="text-dark-500 hover:text-primary-600 cursor-pointer">Home</span>
          </Link>
          <span className="text-dark-400 mx-2">/</span>
          <Link href={`/?category=${listing.category}`}>
            <span className="text-dark-500 hover:text-primary-600 cursor-pointer capitalize">
              {listing.category}
            </span>
          </Link>
          <span className="text-dark-400 mx-2">/</span>
          <span className="text-dark-700 truncate">{listing.title}</span>
        </div>

        {/* Title & Status */}
        <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl md:text-3xl font-display font-bold text-dark-800 mb-2">
              {listing.title}
            </h1>
            <p className="text-dark-600 flex items-center gap-2">
              <span>📍 {listing.location?.subcity || listing.location?.city || "Hawassa"}</span>
              {listing.location?.kebele && (
                <>
                  <span className="text-dark-400">•</span>
                  <span>{listing.location.kebele}</span>
                </>
              )}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className={`badge ${getStatusBadge(listing.status)}`}>
              {listing.status}
            </span>
            <span className={`badge ${listing.purpose === "sell" ? "badge-primary" : "badge-info"}`}>
              {listing.purpose === "sell" ? "For Sale" : "For Rent"}
            </span>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Images & Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Image Gallery */}
            <div className="bg-white rounded-2xl shadow-soft border border-light-200 overflow-hidden">
              {images.length > 0 ? (
                <>
                  {/* Main Image */}
                  <div className="relative h-96 bg-light-200">
                    {mainImage ? (
                      <img
                        src={mainImage}
                        alt={listing.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-6xl">
                        🏠
                      </div>
                    )}
                  </div>
                  
                  {/* Thumbnails */}
                  {images.length > 1 && (
                    <div className="p-4 grid grid-cols-4 md:grid-cols-6 gap-2">
                      {images.map((img, idx) => (
                        <button
                          key={idx}
                          onClick={() => setSelectedImage(idx)}
                          className={`relative h-20 rounded-lg overflow-hidden border-2 transition-all ${
                            selectedImage === idx
                              ? "border-primary-500 shadow-vibrant"
                              : "border-light-200 hover:border-primary-300"
                          }`}
                        >
                          <img
                            src={assetUrl(img.fileUrl)}
                            alt={`View ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <div className="h-96 flex items-center justify-center text-6xl bg-gradient-to-br from-primary-100 to-primary-200">
                  {listing.category === "residential" ? "🏠" : "🌾"}
                </div>
              )}
            </div>

            {/* Description */}
            <div className="bg-white rounded-2xl shadow-soft border border-light-200 p-6">
              <h2 className="text-xl font-display font-semibold text-dark-800 mb-4">Description</h2>
              <div className="relative">
                <p className={`text-dark-600 whitespace-pre-wrap ${!showFullDescription && listing.description?.length > 300 ? "line-clamp-3" : ""}`}>
                  {listing.description || "No description provided."}
                </p>
                {listing.description?.length > 300 && (
                  <button
                    onClick={() => setShowFullDescription(!showFullDescription)}
                    className="text-primary-600 font-medium mt-2 hover:underline"
                  >
                    {showFullDescription ? "Show less" : "Read more"}
                  </button>
                )}
              </div>
            </div>

            {/* Property Details */}
            <div className="bg-white rounded-2xl shadow-soft border border-light-200 p-6">
              <h2 className="text-xl font-display font-semibold text-dark-800 mb-4">Property Details</h2>
              
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                <div className="bg-light-50 rounded-lg p-4">
                  <p className="text-dark-500 text-sm">Price</p>
                  <p className="text-2xl font-bold text-primary-600">
                    {listing.price.toLocaleString()} ETB
                    {listing.purpose === "rent" && <span className="text-sm font-normal text-dark-500">/month</span>}
                  </p>
                </div>
                
                <div className="bg-light-50 rounded-lg p-4">
                  <p className="text-dark-500 text-sm">Size</p>
                  <p className="text-2xl font-bold text-dark-800">{listing.size} m²</p>
                </div>
                
                <div className="bg-light-50 rounded-lg p-4">
                  <p className="text-dark-500 text-sm">Category</p>
                  <p className="text-2xl font-bold text-dark-800 capitalize">{listing.category}</p>
                </div>
              </div>

              {/* Residential Details */}
              {listing.category === "residential" && listing.residential && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                  {listing.residential.bedrooms && (
                    <div className="text-center p-3 bg-light-50 rounded-lg">
                      <p className="text-2xl mb-1">🛏️</p>
                      <p className="font-semibold text-dark-800">{listing.residential.bedrooms}</p>
                      <p className="text-xs text-dark-500">Bedrooms</p>
                    </div>
                  )}
                  {listing.residential.bathrooms && (
                    <div className="text-center p-3 bg-light-50 rounded-lg">
                      <p className="text-2xl mb-1">🚿</p>
                      <p className="font-semibold text-dark-800">{listing.residential.bathrooms}</p>
                      <p className="text-xs text-dark-500">Bathrooms</p>
                    </div>
                  )}
                  {listing.residential.floors && (
                    <div className="text-center p-3 bg-light-50 rounded-lg">
                      <p className="text-2xl mb-1">🏢</p>
                      <p className="font-semibold text-dark-800">{listing.residential.floors}</p>
                      <p className="text-xs text-dark-500">Floors</p>
                    </div>
                  )}
                  {listing.residential.houseStatus && (
                    <div className="text-center p-3 bg-light-50 rounded-lg">
                      <p className="text-2xl mb-1">✨</p>
                      <p className="font-semibold text-dark-800 capitalize">{listing.residential.houseStatus.replace("_", " ")}</p>
                      <p className="text-xs text-dark-500">Condition</p>
                    </div>
                  )}
                </div>
              )}

              {/* Land Details */}
              {listing.category === "land" && listing.land && (
                <div className="grid grid-cols-2 gap-4 mt-4">
                  {listing.land.type && (
                    <div className="text-center p-3 bg-light-50 rounded-lg">
                      <p className="text-2xl mb-1">🌍</p>
                      <p className="font-semibold text-dark-800 capitalize">{listing.land.type}</p>
                      <p className="text-xs text-dark-500">Land Type</p>
                    </div>
                  )}
                  {listing.land.zoning && (
                    <div className="text-center p-3 bg-light-50 rounded-lg">
                      <p className="text-2xl mb-1">📋</p>
                      <p className="font-semibold text-dark-800">{listing.land.zoning}</p>
                      <p className="text-xs text-dark-500">Zoning</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Location & Map */}
            <div className="bg-white rounded-2xl shadow-soft border border-light-200 p-6">
              <h2 className="text-xl font-display font-semibold text-dark-800 mb-4">Location</h2>
              
              <div className="space-y-2 mb-4">
                <p className="text-dark-600">
                  <span className="font-medium">Address:</span> {listing.location?.addressText || "Not specified"}
                </p>
                <p className="text-dark-600">
                  <span className="font-medium">Area:</span> {listing.location?.area || "Not specified"}
                </p>
              </div>

              {listing.location?.latitude && listing.location?.longitude ? (
                <div className="rounded-xl overflow-hidden border border-light-200 h-64">
                  <LocationPickerMap
                    center={[listing.location.latitude, listing.location.longitude]}
                    zoom={16}
                    lat={listing.location.latitude}
                    lng={listing.location.longitude}
                    onPick={() => {}}
                    readOnly={true}
                  />
                </div>
              ) : (
                <div className="bg-light-100 rounded-xl p-8 text-center text-dark-500">
                  📍 Map location not available
                </div>
              )}
            </div>
          </div>

          {/* Right Column - Actions & Reviews */}
          <div className="space-y-6">
            {/* Owner Info & Actions */}
            <div className="bg-white rounded-2xl shadow-soft border border-light-200 p-6">
              <h3 className="font-semibold text-dark-800 mb-4">Listed by</h3>
              <p className="text-dark-600 mb-6">
                {isOwner ? "You" : "Property Owner"}
              </p>

              <div className="space-y-3">
                <button
                  onClick={toggleFavorite}
                  disabled={favBusy}
                  className="w-full btn-outline flex items-center justify-center gap-2"
                >
                  {favBusy ? (
                    "Please wait..."
                  ) : isFavorited ? (
                    <>
                      <span>❤️</span> Remove from Favorites
                    </>
                  ) : (
                    <>
                      <span>🤍</span> Add to Favorites
                    </>
                  )}
                </button>

                {!isOwner && (
                  <button
                    onClick={handleContactOwner}
                    className="w-full btn-primary flex items-center justify-center gap-2"
                  >
                    <span>💬</span> Contact Owner
                  </button>
                )}

                {isOwner && listing.status === "pending" && (
                  <div className="bg-warning/10 text-warning border border-warning/20 rounded-lg p-4 text-sm">
                    ⏳ Your listing is pending approval. You'll be notified once it's live.
                  </div>
                )}

                {isOwner && listing.status === "approved" && (
                  <div className="bg-success/10 text-success border border-success/20 rounded-lg p-4 text-sm">
                    ✅ Your listing is live and visible to buyers.
                  </div>
                )}
              </div>
            </div>

            {/* Payment Panel - Only show for buyers on approved listings */}
            {canPurchase && (
              <div className="bg-white rounded-2xl shadow-soft border border-light-200 p-6">
                <PaymentPanel listing={listing} />
              </div>
            )}

            {/* Reviews Section */}
            <div className="bg-white rounded-2xl shadow-soft border border-light-200 p-6">
              <h3 className="font-semibold text-dark-800 mb-4 flex items-center justify-between">
                <span>Reviews</span>
                {avgRating && (
                  <span className="flex items-center gap-2">
                    <span className="text-energy-400 text-lg">★</span>
                    <span className="font-bold">{avgRating.toFixed(1)}</span>
                    <span className="text-dark-500 text-sm">({reviews.length})</span>
                  </span>
                )}
              </h3>

              {reviews.length === 0 ? (
                <p className="text-dark-500 text-sm text-center py-4">No reviews yet.</p>
              ) : (
                <div className="space-y-4 max-h-80 overflow-y-auto">
                  {reviews.slice(0, 5).map((r) => (
                    <div key={r.id || r._id} className="border-b border-light-200 last:border-0 pb-4 last:pb-0">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-medium text-dark-800">
                          {r.userName || "Anonymous"}
                        </span>
                        {renderStars(r.rating)}
                      </div>
                      <p className="text-dark-600 text-sm">{r.comment || "(No comment)"}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Add Review Form */}
              {user && !isOwner && (
                <form onSubmit={submitReview} className="mt-6 pt-4 border-t border-light-200">
                  <h4 className="font-medium text-dark-800 mb-3">Add Your Review</h4>
                  
                  <div className="mb-3">
                    <label className="block text-sm text-dark-600 mb-1">Rating</label>
                    <select
                      value={reviewForm.rating}
                      onChange={(e) => setReviewForm((p) => ({ ...p, rating: Number(e.target.value) }))}
                      className="input"
                    >
                      <option value={5}>★★★★★ (5)</option>
                      <option value={4}>★★★★☆ (4)</option>
                      <option value={3}>★★★☆☆ (3)</option>
                      <option value={2}>★★☆☆☆ (2)</option>
                      <option value={1}>★☆☆☆☆ (1)</option>
                    </select>
                  </div>

                  <div className="mb-3">
                    <textarea
                      placeholder="Share your experience..."
                      value={reviewForm.comment}
                      onChange={(e) => setReviewForm((p) => ({ ...p, comment: e.target.value }))}
                      className="input"
                      rows="3"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={reviewBusy}
                    className="btn-primary w-full text-sm"
                  >
                    {reviewBusy ? "Posting..." : "Submit Review"}
                  </button>
                </form>
              )}

              {!user && (
                <div className="mt-6 pt-4 border-t border-light-200 text-center">
                  <p className="text-dark-500 text-sm mb-3">Login to leave a review</p>
                  <Link href="/login">
                    <button className="btn-outline w-full text-sm">Sign In</button>
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}