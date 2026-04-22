import { useEffect, useState } from "react";
import { apiFetch } from "../lib/api";

export default function PaymentResultPage() {
  const [state, setState] = useState("verifying");
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const txRef = q.get("tx_ref");

    if (!txRef) {
      setState("failed");
      setErr("Missing tx_ref");
      return;
    }
    apiFetch(`/payments/verify/${encodeURIComponent(txRef)}`)
      .then((d) => {
        setData(d);
        setState(d.status === "success" ? "success" : "failed");
      })
      .catch((e) => {
        setState("failed");
        setErr(e.message || "Verification failed");
      });
  }, []);

  return (
    <div>
      <h1>Payment Result</h1>
      {state === "verifying" && <p>Verifying payment...</p>}
      {state === "success" && (
        <>
          <p style={{ color: "green" }}>Payment successful.</p>
          <pre>{JSON.stringify(data, null, 2)}</pre>
        </>
      )}
      {state === "failed" && (
        <p style={{ color: "red" }}>Payment failed. {err}</p>
      )}
    </div>
  );
}
