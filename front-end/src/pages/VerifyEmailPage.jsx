import { useEffect, useState } from "react";
import { useLocation, Link } from "wouter";
import { apiFetch } from "../lib/api";
import { useAuth } from "../lib/auth-context";

export default function VerifyEmailPage() {
  const [, setLocation] = useLocation();
  const { setAuthState } = useAuth();
  const [status, setStatus] = useState("verifying");
  const [error, setError] = useState("");

  const token = new URLSearchParams(window.location.search).get("token");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setError("No verification token found");
      return;
    }
    verifyEmail();
  }, [token]);

  async function verifyEmail() {
    try {
      const data = await apiFetch("/auth/register/verify", {
        method: "POST",
        body: JSON.stringify({ token }),
      });

      setAuthState(data.token, data.user);
      setStatus("success");
    } catch (err) {
      setStatus("error");
      setError(err.message || "Verification failed");
    }
  }

  if (status === "verifying") {
    return (
      <div className="min-h-screen bg-light-100 py-12">
        <div className="container max-w-md text-center">
          <div className="bg-white rounded-2xl shadow-soft p-8">
            <div className="animate-spin w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-dark-600">Verifying your email...</p>
          </div>
        </div>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="min-h-screen bg-light-100 py-12">
        <div className="container max-w-md">
          <div className="bg-white rounded-2xl shadow-soft p-8 text-center">
            <div className="text-6xl mb-4">❌</div>
            <h2 className="text-xl font-display font-bold text-dark-800 mb-4">
              Verification Failed
            </h2>
            <p className="text-dark-600 mb-6">{error}</p>
            <Link href="/register">
              <button className="btn-primary">Try Again</button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-light-100 py-12">
      <div className="container max-w-md">
        <div className="bg-white rounded-2xl shadow-soft p-8 text-center">
          <div className="w-16 h-16 bg-success/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-4xl">✅</span>
          </div>
          <h2 className="text-2xl font-display font-bold text-dark-800 mb-4">
            Email Verified!
          </h2>
          <p className="text-dark-600 mb-8">
            Your account has been created successfully.
          </p>

          <button
            onClick={() => setLocation("/verify-phone")}
            className="btn-primary w-full mb-3"
          >
            Next: Verify Phone Number
          </button>

          <Link href="/">
            <button className="btn-outline w-full text-sm">Skip for Now</button>
          </Link>

          <p className="text-xs text-dark-500 mt-6">
            Phone verification is optional now, but required to post listings.
          </p>
        </div>
      </div>
    </div>
  );
}