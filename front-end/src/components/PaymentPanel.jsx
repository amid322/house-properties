import { useMemo, useState } from "react";
import { apiFetch } from "../lib/api";

export default function PaymentPanel({ listing }) {
  const [mode, setMode] = useState("book"); // book | buy
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const CHAPA_CHECKOUT_CAP = 10000;

  const price = Number(listing?.price || 0);

  const amountPreview = useMemo(() => {
    if (!Number.isFinite(price) || price <= 0) return 0;
    if (mode === "buy") return Math.min(Math.round(price), CHAPA_CHECKOUT_CAP);
    return Math.min(Math.max(1000, Math.round(price * 0.05)), CHAPA_CHECKOUT_CAP); // booking fee 5%
  }, [mode, price]);

  async function startPayment() {
    if (!listing?.id) return;
    setErr("");
    setLoading(true);

    try {
      const data = await apiFetch("/payments/initiate", {
        method: "POST",
        body: JSON.stringify({
          listingId: listing.id,
          mode, // buy | book
        }),
      });

      if (!data?.checkout_url) {
        throw new Error("No checkout URL returned from backend");
      }

      // redirect user to Chapa checkout
      window.location.href = data.checkout_url;
    } catch (e) {
      setErr(e.message || "Failed to initialize payment");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <h3>Payment</h3>

      {err && <p style={{ color: "red" }}>{err}</p>}

      <div style={{ marginBottom: 8 }}>
        <label>
          <input
            type="radio"
            name="paymentMode"
            value="book"
            checked={mode === "book"}
            onChange={(e) => setMode(e.target.value)}
          />
          Book (5% fee)
        </label>{" "}
        <label>
          <input
            type="radio"
            name="paymentMode"
            value="buy"
            checked={mode === "buy"}
            onChange={(e) => setMode(e.target.value)}
          />
          Buy (full amount)
        </label>
      </div>

      <p>
        <strong>Listing:</strong> {listing?.title}
      </p>
      <p>
        <strong>Listing price:</strong> {price} ETB
      </p>
      <p>
        <strong>Amount to pay now:</strong> {amountPreview} ETB
      </p>

      {price > CHAPA_CHECKOUT_CAP && (
        <p style={{ fontSize: 12, opacity: 0.75 }}>
          Chapa test checkout is capped at {CHAPA_CHECKOUT_CAP.toLocaleString()} ETB.
        </p>
      )}

      <button onClick={startPayment} disabled={loading || amountPreview <= 0}>
        {loading ? "Redirecting to Chapa..." : "Pay with Chapa"}
      </button>
    </div>
  );
}