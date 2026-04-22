import { useEffect, useState } from "react";
import { Link } from "wouter";
import { apiFetch } from "../lib/api";
import { useAuth } from "../lib/auth-context";

export default function MyListingsPage() {
  const { user, loading } = useAuth();
  const [items, setItems] = useState([]);
  const [err, setErr] = useState("");
  const [busyId, setBusyId] = useState("");
  const [selectedListing, setSelectedListing] = useState(null);

  async function load() {
    try {
      setErr("");
      const data = await apiFetch("/listings/mine");
      setItems(Array.isArray(data) ? data : data.items || []);
    } catch (e) {
      setErr(e.message);
    }
  }

  useEffect(() => {
    if (user) load();
  }, [user]);

  async function onDelete(id) {
    if (!confirm("Delete this listing?")) return;
    try {
      setBusyId(id);
      await apiFetch(`/listings/${id}`, { method: "DELETE" });
      await load();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusyId("");
    }
  }

  async function viewDetails(id) {
    try {
      const data = await apiFetch(`/listings/${id}`);
      setSelectedListing(data);
    } catch (e) {
      setErr(e.message);
    }
  }

  if (loading) return <p>Loading...</p>;
  if (!user) return <p>Please login first.</p>;

  return (
    <div>
      <h1>My Listings</h1>
      <p><Link href="/listings/new">+ Add New Listing</Link></p>
      {err && <p style={{ color: "red" }}>{err}</p>}

      {items.length === 0 ? (
        <p>You have no listings yet.</p>
      ) : (
        items.map((l) => (
          <div key={l.id} style={{ border: "1px solid #ddd", padding: 10, marginBottom: 8 }}>
            <div><strong>{l.title}</strong></div>
            <div>Price: {l.price} Birr | Size: {l.size} sqm</div>
            <div>Status: {l.status} | Category: {l.category} | Purpose: {l.purpose}</div>
            <div style={{ marginTop: 8 }}>
              <button onClick={() => viewDetails(l.id)}>View Details</button>
              {" | "}
              <Link href={`/listings/${l.id}/edit`}>Edit</Link>
              {" | "}
              <button onClick={() => onDelete(l.id)} disabled={busyId === l.id}>
                {busyId === l.id ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        ))
      )}

      {selectedListing && (
        <div style={{ border: "2px solid #000", padding: 16, marginTop: 20 }}>
          <h2>Listing Details</h2>
          <button onClick={() => setSelectedListing(null)}>Close</button>
          
          <h3>{selectedListing.title}</h3>
          <p><strong>Description:</strong> {selectedListing.description || "No description"}</p>
          <p><strong>Price:</strong> {selectedListing.price} Birr</p>
          <p><strong>Size:</strong> {selectedListing.size} sqm</p>
          <p><strong>Status:</strong> {selectedListing.status}</p>
          <p><strong>Category:</strong> {selectedListing.category}</p>
          <p><strong>Purpose:</strong> {selectedListing.purpose}</p>
          
          <h4>Location</h4>
          <p>City: {selectedListing.location?.city || "N/A"}</p>
          <p>Subcity: {selectedListing.location?.subcity || "N/A"}</p>
          <p>Area: {selectedListing.location?.area || "N/A"}</p>
          <p>Address: {selectedListing.location?.addressText || "N/A"}</p>
          <p>Coordinates: {selectedListing.location?.latitude || "N/A"}, {selectedListing.location?.longitude || "N/A"}</p>
          
          {selectedListing.category === "residential" && (
            <>
              <h4>Residential Details</h4>
              <p>Bedrooms: {selectedListing.residential?.bedrooms || "N/A"}</p>
              <p>Bathrooms: {selectedListing.residential?.bathrooms || "N/A"}</p>
              <p>Floors: {selectedListing.residential?.floors || "N/A"}</p>
              <p>House Status: {selectedListing.residential?.houseStatus || "N/A"}</p>
            </>
          )}
          
          {selectedListing.category === "land" && (
            <>
              <h4>Land Details</h4>
              <p>Type: {selectedListing.land?.type || "N/A"}</p>
              <p>Zoning: {selectedListing.land?.zoning || "N/A"}</p>
            </>
          )}
          
          <h4>Documents</h4>
          {selectedListing.documents?.length > 0 ? (
            <ul>
              {selectedListing.documents.map((doc, idx) => (
                <li key={idx}>{doc.documentType}: {doc.filePath}</li>
              ))}
            </ul>
          ) : (
            <p>No documents uploaded</p>
          )}
          
          <p><strong>Created:</strong> {new Date(selectedListing.createdAt).toLocaleString()}</p>
          <p><strong>Last Updated:</strong> {new Date(selectedListing.updatedAt).toLocaleString()}</p>
          <p><strong>Owner ID:</strong> {selectedListing.ownerId}</p>
        </div>
      )}
    </div>
  );
}