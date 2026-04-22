import { useEffect, useState } from "react";
import { useLocation, useRoute } from "wouter";

export default function EditListingPage() {
  const [, params] = useRoute("/listings/:id/edit");
  const [, setLocation] = useLocation();
  const [form, setForm] = useState(null);
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);
  const [files, setFiles] = useState([]);

  useEffect(() => {
    if (!params?.id) return;
    fetch(`http://localhost:3000/api/listings/${params.id}`)
      .then(res => res.json())
      .then(setForm)
      .catch(e => setErr(e.message));
  }, [params?.id]);

  function update(k, v) { setForm(p => ({ ...p, [k]: v })); }
  function updateLoc(k, v) { setForm(p => ({ ...p, location: { ...p.location, [k]: v } })); }
  function updateRes(k, v) { setForm(p => ({ ...p, residential: { ...p.residential, [k]: v } })); }
  function updateLand(k, v) { setForm(p => ({ ...p, land: { ...p.land, [k]: v } })); }

  async function onSubmit(e) {
    e.preventDefault();
    setSaving(true);
    
    const fd = new FormData();
    fd.append("title", form.title);
    fd.append("description", form.description || "");
    fd.append("price", form.price);
    fd.append("size", form.size);
    fd.append("category", form.category);
    fd.append("purpose", form.purpose);
    fd.append("location", JSON.stringify(form.location || {}));
    if (form.category === "residential") fd.append("residential", JSON.stringify(form.residential || {}));
    else fd.append("land", JSON.stringify(form.land || {}));
    for (let file of files) fd.append("documents", file);

    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`http://localhost:3000/api/listings/${params.id}`, {
        method: "PATCH",
        headers: { "Authorization": `Bearer ${token}` },
        body: fd,
      });
      if (!res.ok) throw new Error(await res.text());
      setLocation("/my-listings");
    } catch (e2) { setErr(e2.message); }
    finally { setSaving(false); }
  }

  if (!form) return <p>Loading...</p>;

  return (
    <form onSubmit={onSubmit}>
      <h1>Edit Listing</h1>
      <p>Status: {form.status}</p>
      {err && <p style={{color:"red"}}>{err}</p>}
      
      <input value={form.title} onChange={e=>update("title",e.target.value)} required />
      <textarea value={form.description||""} onChange={e=>update("description",e.target.value)} />
      <input type="number" value={form.price} onChange={e=>update("price",e.target.value)} required />
      <input type="number" value={form.size} onChange={e=>update("size",e.target.value)} required />
      
      <h3>Location</h3>
      <input placeholder="City" value={form.location?.city||""} onChange={e=>updateLoc("city",e.target.value)} />
      <input placeholder="Subcity" value={form.location?.subcity||""} onChange={e=>updateLoc("subcity",e.target.value)} />
      <input placeholder="Area" value={form.location?.area||""} onChange={e=>updateLoc("area",e.target.value)} />
      <input placeholder="Address" value={form.location?.addressText||""} onChange={e=>updateLoc("addressText",e.target.value)} />
      <input placeholder="Latitude" value={form.location?.latitude||""} onChange={e=>updateLoc("latitude",e.target.value)} />
      <input placeholder="Longitude" value={form.location?.longitude||""} onChange={e=>updateLoc("longitude",e.target.value)} />
      
      {form.category === "residential" ? (
        <>
          <h3>Residential</h3>
          <input placeholder="Bedrooms" type="number" value={form.residential?.bedrooms||""} onChange={e=>updateRes("bedrooms",e.target.value)} />
          <input placeholder="Bathrooms" type="number" value={form.residential?.bathrooms||""} onChange={e=>updateRes("bathrooms",e.target.value)} />
          <input placeholder="Floors" type="number" value={form.residential?.floors||""} onChange={e=>updateRes("floors",e.target.value)} />
          <select value={form.residential?.houseStatus||""} onChange={e=>updateRes("houseStatus",e.target.value)}>
            <option value="">Status</option><option value="new">New</option><option value="good">Good</option>
            <option value="needs_renovation">Needs Renovation</option>
          </select>
        </>
      ) : (
        <>
          <h3>Land</h3>
          <select value={form.land?.type||""} onChange={e=>updateLand("type",e.target.value)}>
            <option value="">Type</option><option value="commercial">Commercial</option>
            <option value="residential">Residential</option><option value="agricultural">Agricultural</option>
          </select>
          <input placeholder="Zoning" value={form.land?.zoning||""} onChange={e=>updateLand("zoning",e.target.value)} />
        </>
      )}
      
      <h3>Documents (upload new to replace)</h3>
      <input type="file" multiple onChange={e=>setFiles(Array.from(e.target.files))} />
      
      <button disabled={saving}>{saving ? "Updating..." : "Save Changes"}</button>
    </form>
  );
}