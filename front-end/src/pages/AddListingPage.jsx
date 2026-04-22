import { useState, useEffect } from "react";
import { useLocation, Link } from "wouter";
import { useAuth } from "../lib/auth-context";
import { apiFetch } from "../lib/api";
import { CITY, HAWASSA_SUBCITIES, HAWASSA_DEFAULT_CENTER } from "../lib/hawassaLocations";
import LocationPickerMap from "../components/LocationPickerMap";

export default function AddListingPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);
  const [propertyImages, setPropertyImages] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [imagePreviewUrls, setImagePreviewUrls] = useState([]);
  const [form, setForm] = useState({
    title: "", description: "", price: "", size: "", category: "residential", purpose: "sell",
    city: CITY, subcity: "", kebele: "", area: "", addressText: "", latitude: "", longitude: "",
    bedrooms: "", bathrooms: "", floors: "", houseStatus: "",
    landType: "", zoning: ""
  });

  // Redirect if not logged in or phone not verified
  useEffect(() => {
    if (!user) {
      setLocation("/login");
      return;
    }
    if (!user.isPhoneVerified) {
      setErr("You must verify your phone number before posting a listing.");
    }
  }, [user]);

  const selectedSubcity = HAWASSA_SUBCITIES.find((s) => s.name === form.subcity);
  const kebeleOptions = selectedSubcity ? selectedSubcity.kebeles : [];
  const mapCenter = selectedSubcity ? selectedSubcity.center : HAWASSA_DEFAULT_CENTER;
  const mapZoom = form.kebele ? 18 : (form.subcity ? 17 : 13);

  function update(k, v) { 
    setForm(p => ({ ...p, [k]: v })); 
  }

  function onSubcityChange(value) {
    setForm(p => ({
      ...p,
      subcity: value,
      kebele: "",
      latitude: "",
      longitude: "",
    }));
  }

  function onMapPick(lat, lng) {
    setForm(p => ({
      ...p,
      latitude: lat.toFixed(6),
      longitude: lng.toFixed(6),
    }));
  }

  function handleImageUpload(e) {
    const files = Array.from(e.target.files);
    
    // Validate file types
    const invalidFiles = files.filter(f => !f.type.startsWith('image/'));
    if (invalidFiles.length > 0) {
      setErr("All property images must be image files (JPEG, PNG, etc.)");
      return;
    }
    
    // Validate file size (5MB max)
    const oversizedFiles = files.filter(f => f.size > 5 * 1024 * 1024);
    if (oversizedFiles.length > 0) {
      setErr("Each image must be less than 5MB");
      return;
    }
    
    setPropertyImages(files);
    
    // Create preview URLs
    const previews = files.map(file => URL.createObjectURL(file));
    setImagePreviewUrls(previews);
    setErr("");
  }

  function handleDocumentUpload(e) {
    const files = Array.from(e.target.files);
    
    // Validate file types (images or PDFs)
    const invalidFiles = files.filter(f => 
      !f.type.startsWith('image/') && f.type !== 'application/pdf'
    );
    if (invalidFiles.length > 0) {
      setErr("Documents must be images (JPEG, PNG) or PDF files");
      return;
    }
    
    // Validate file size (5MB max)
    const oversizedFiles = files.filter(f => f.size > 5 * 1024 * 1024);
    if (oversizedFiles.length > 0) {
      setErr("Each document must be less than 5MB");
      return;
    }
    
    setDocuments(files);
    setErr("");
  }

  function validateForm() {
    // Check required fields
    if (!form.title.trim()) return "Title is required";
    if (!form.price || Number(form.price) <= 0) return "Valid price is required";
    if (!form.size || Number(form.size) <= 0) return "Valid size is required";
    if (!form.subcity) return "Subcity is required";
    if (!form.kebele) return "Kebele is required";
    
    // Check images
    if (propertyImages.length < 2) return "At least 2 property images are required";
    
    // Check documents
    if (documents.length === 0) return "At least one verification document is required";
    
    // Category-specific validation
    if (form.category === "residential") {
      if (!form.bedrooms || Number(form.bedrooms) < 0) return "Number of bedrooms is required";
      if (!form.bathrooms || Number(form.bathrooms) < 0) return "Number of bathrooms is required";
    } else {
      if (!form.landType) return "Land type is required";
    }
    
    return null;
  }

  async function onSubmit(e) {
    e.preventDefault();
    
    // Check phone verification
    if (!user?.isPhoneVerified) {
      setErr("You must verify your phone number before posting a listing.");
      return;
    }
    
    // Validate form
    const validationError = validateForm();
    if (validationError) {
      setErr(validationError);
      return;
    }
    
    setSaving(true);
    setErr("");
    
    const fd = new FormData();
    fd.append("title", form.title.trim());
    fd.append("description", form.description.trim());
    fd.append("price", form.price);
    fd.append("size", form.size);
    fd.append("category", form.category);
    fd.append("purpose", form.purpose);
    
    // Location object
    fd.append("location", JSON.stringify({
      city: form.city,
      subcity: form.subcity,
      kebele: form.kebele,
      area: form.area,
      addressText: form.addressText,
      latitude: form.latitude || null,
      longitude: form.longitude || null
    }));
    
    // Category-specific details
    if (form.category === "residential") {
      fd.append("residential", JSON.stringify({
        bedrooms: Number(form.bedrooms),
        bathrooms: Number(form.bathrooms),
        floors: form.floors ? Number(form.floors) : null,
        houseStatus: form.houseStatus || null
      }));
    } else {
      fd.append("land", JSON.stringify({
        type: form.landType,
        zoning: form.zoning || null
      }));
    }
    
    // Add property images
    propertyImages.forEach(file => fd.append("images", file));
    
    // Add documents
    documents.forEach(file => fd.append("documents", file));

    try {
      await apiFetch("/listings", {
        method: "POST",
        body: fd,
        headers: {}, // Let browser set Content-Type for FormData
      });
      setLocation("/my-listings");
    } catch (e) {
      setErr(e.message || "Failed to create listing");
    } finally {
      setSaving(false);
    }
  }

  // Show verification warning
  if (user && !user.isPhoneVerified) {
    return (
      <div className="min-h-screen bg-light-100 py-12">
        <div className="container max-w-2xl">
          <div className="bg-white rounded-2xl shadow-soft p-8 text-center">
            <div className="w-16 h-16 bg-warning/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-3xl">📱</span>
            </div>
            <h2 className="text-xl font-display font-bold text-dark-800 mb-4">
              Phone Verification Required
            </h2>
            <p className="text-dark-600 mb-6">
              You must verify your phone number before you can post listings.
            </p>
            <Link href="/verify-phone">
              <button className="btn-primary">
                Verify Phone Number
              </button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-light-100 py-8">
      <div className="container max-w-4xl">
        <div className="bg-white rounded-2xl shadow-soft p-6 md:p-8">
          <h1 className="text-2xl md:text-3xl font-display font-bold text-dark-800 mb-6">
            Add New Listing
          </h1>
          
          {err && (
            <div className="bg-error/10 text-error border border-error/20 rounded-lg p-3 mb-6 text-sm">
              {err}
            </div>
          )}

          <form onSubmit={onSubmit} className="space-y-8">
            {/* Basic Information */}
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-dark-800 border-b border-light-200 pb-2">
                Basic Information
              </h2>
              
              <div>
                <label className="block text-sm font-medium text-dark-600 mb-1">
                  Title <span className="text-error">*</span>
                </label>
                <input
                  type="text"
                  value={form.title}
                  onChange={e => update("title", e.target.value)}
                  className="input"
                  placeholder="e.g., Beautiful 3 Bedroom Villa in Tabor"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-dark-600 mb-1">
                  Description
                </label>
                <textarea
                  value={form.description}
                  onChange={e => update("description", e.target.value)}
                  className="input"
                  rows="4"
                  placeholder="Describe your property in detail..."
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-dark-600 mb-1">
                    Price (ETB) <span className="text-error">*</span>
                  </label>
                  <input
                    type="number"
                    value={form.price}
                    onChange={e => update("price", e.target.value)}
                    className="input"
                    placeholder="0"
                    min="0"
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-dark-600 mb-1">
                    Size (m²) <span className="text-error">*</span>
                  </label>
                  <input
                    type="number"
                    value={form.size}
                    onChange={e => update("size", e.target.value)}
                    className="input"
                    placeholder="0"
                    min="0"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-dark-600 mb-1">
                    Category <span className="text-error">*</span>
                  </label>
                  <select
                    value={form.category}
                    onChange={e => update("category", e.target.value)}
                    className="input"
                  >
                    <option value="residential">Residential</option>
                    <option value="land">Land</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-dark-600 mb-1">
                    Purpose <span className="text-error">*</span>
                  </label>
                  <select
                    value={form.purpose}
                    onChange={e => update("purpose", e.target.value)}
                    className="input"
                  >
                    <option value="sell">For Sale</option>
                    <option value="rent">For Rent</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Location */}
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-dark-800 border-b border-light-200 pb-2">
                Location
              </h2>
              
              <div>
                <label className="block text-sm font-medium text-dark-600 mb-1">City</label>
                <input value={CITY} readOnly className="input bg-light-100" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-dark-600 mb-1">
                    Subcity <span className="text-error">*</span>
                  </label>
                  <select
                    value={form.subcity}
                    onChange={(e) => onSubcityChange(e.target.value)}
                    className="input"
                    required
                  >
                    <option value="">Select subcity</option>
                    {HAWASSA_SUBCITIES.map((s) => (
                      <option key={s.name} value={s.name}>{s.name}</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-dark-600 mb-1">
                    Kebele <span className="text-error">*</span>
                  </label>
                  <select
                    value={form.kebele}
                    onChange={(e) => update("kebele", e.target.value)}
                    className="input"
                    disabled={!form.subcity}
                    required
                  >
                    <option value="">Select kebele</option>
                    {kebeleOptions.map((k) => (
                      <option key={k} value={k}>{k}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-dark-600 mb-1">Area</label>
                <input
                  value={form.area}
                  onChange={(e) => update("area", e.target.value)}
                  className="input"
                  placeholder="e.g., Near Stadium"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-dark-600 mb-1">Street Address</label>
                <input
                  value={form.addressText}
                  onChange={(e) => update("addressText", e.target.value)}
                  className="input"
                  placeholder="Full address"
                />
              </div>

              {/* Map */}
              {form.subcity && (
                <div className="rounded-xl overflow-hidden border border-light-200">
                  <LocationPickerMap
                    center={mapCenter}
                    zoom={mapZoom}
                    lat={form.latitude || null}
                    lng={form.longitude || null}
                    onPick={onMapPick}
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-dark-600 mb-1">Latitude</label>
                  <input
                    value={form.latitude}
                    onChange={(e) => update("latitude", e.target.value)}
                    className="input"
                    placeholder="Auto-filled from map"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-dark-600 mb-1">Longitude</label>
                  <input
                    value={form.longitude}
                    onChange={(e) => update("longitude", e.target.value)}
                    className="input"
                    placeholder="Auto-filled from map"
                  />
                </div>
              </div>
            </div>

            {/* Category-specific Details */}
            {form.category === "residential" ? (
              <div className="space-y-4">
                <h2 className="text-lg font-semibold text-dark-800 border-b border-light-200 pb-2">
                  Residential Details
                </h2>
                
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-dark-600 mb-1">
                      Bedrooms <span className="text-error">*</span>
                    </label>
                    <input
                      type="number"
                      value={form.bedrooms}
                      onChange={e => update("bedrooms", e.target.value)}
                      className="input"
                      min="0"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-dark-600 mb-1">
                      Bathrooms <span className="text-error">*</span>
                    </label>
                    <input
                      type="number"
                      value={form.bathrooms}
                      onChange={e => update("bathrooms", e.target.value)}
                      className="input"
                      min="0"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-dark-600 mb-1">Floors</label>
                    <input
                      type="number"
                      value={form.floors}
                      onChange={e => update("floors", e.target.value)}
                      className="input"
                      min="1"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-dark-600 mb-1">House Status</label>
                    <select
                      value={form.houseStatus}
                      onChange={e => update("houseStatus", e.target.value)}
                      className="input"
                    >
                      <option value="">Select status</option>
                      <option value="new">New</option>
                      <option value="good">Good Condition</option>
                      <option value="needs_renovation">Needs Renovation</option>
                      <option value="under_construction">Under Construction</option>
                    </select>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <h2 className="text-lg font-semibold text-dark-800 border-b border-light-200 pb-2">
                  Land Details
                </h2>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-dark-600 mb-1">
                      Land Type <span className="text-error">*</span>
                    </label>
                    <select
                      value={form.landType}
                      onChange={e => update("landType", e.target.value)}
                      className="input"
                      required
                    >
                      <option value="">Select land type</option>
                      <option value="commercial">Commercial</option>
                      <option value="residential">Residential</option>
                      <option value="agricultural">Agricultural</option>
                      <option value="industrial">Industrial</option>
                      <option value="mixed_use">Mixed Use</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-dark-600 mb-1">Zoning</label>
                    <input
                      value={form.zoning}
                      onChange={e => update("zoning", e.target.value)}
                      className="input"
                      placeholder="e.g., R-1, C-2"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Property Images */}
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-dark-800 border-b border-light-200 pb-2">
                Property Images <span className="text-error">*</span>
                <span className="text-dark-500 text-sm font-normal ml-2">(Minimum 2 images)</span>
              </h2>
              
              <div>
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/jpg,image/webp"
                  onChange={handleImageUpload}
                  className="input"
                />
                <p className="text-xs text-dark-500 mt-1">
                  JPEG, PNG, or WebP. Max 5MB each.
                </p>
              </div>

              {imagePreviewUrls.length > 0 && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {imagePreviewUrls.map((url, idx) => (
                    <div key={idx} className="relative rounded-lg overflow-hidden border border-light-200">
                      <img src={url} alt={`Preview ${idx + 1}`} className="w-full h-24 object-cover" />
                      <span className="absolute top-1 left-1 bg-dark-800/70 text-white text-xs px-2 py-1 rounded">
                        {idx + 1}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              
              {propertyImages.length > 0 && propertyImages.length < 2 && (
                <p className="text-warning text-sm">⚠️ Please upload at least 2 images</p>
              )}
            </div>

            {/* Verification Documents */}
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-dark-800 border-b border-light-200 pb-2">
                Verification Documents <span className="text-error">*</span>
              </h2>
              
              <div>
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/jpg,application/pdf"
                  onChange={handleDocumentUpload}
                  className="input"
                />
                <p className="text-xs text-dark-500 mt-1">
                  Ownership proof, ID, or other verification documents. Images or PDF. Max 5MB each.
                </p>
              </div>

              {documents.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-dark-700">Selected documents:</p>
                  {documents.map((doc, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-sm text-dark-600">
                      <span>{idx + 1}.</span>
                      <span>{doc.name}</span>
                      <span className="text-xs text-dark-400">({(doc.size / 1024).toFixed(1)} KB)</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Submit Button */}
            <div className="flex gap-4 pt-4">
              <button
                type="submit"
                disabled={saving}
                className="btn-primary flex-1"
              >
                {saving ? "Creating Listing..." : "Create Listing"}
              </button>
              <button
                type="button"
                onClick={() => setLocation("/my-listings")}
                className="btn-outline"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}