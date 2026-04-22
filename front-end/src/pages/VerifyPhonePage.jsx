import { useState } from "react";
import { Link, useLocation } from "wouter";
import { apiFetch } from "../lib/api";
import { useAuth } from "../lib/auth-context";

export default function VerifyPhonePage() {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState("phone");
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState("");

  async function handleSendCode() {
    if (!phone) return;
    setError("");
    setLoading(true);

    try {
      await apiFetch("/auth/verify/phone/initiate", {
        method: "POST",
        body: JSON.stringify({ phone }),
      });
      setStep("code");
      startCooldown();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyCode() {
    if (!code) return;
    setError("");
    setLoading(true);

    try {
      await apiFetch("/auth/verify/phone/confirm", {
        method: "POST",
        body: JSON.stringify({ code }),
      });
      setLocation("/");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function startCooldown() {
    setCooldown(60);
    const timer = setInterval(() => {
      setCooldown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-light-100 py-12">
        <div className="container max-w-md text-center">
          <p className="text-dark-600">Please log in first.</p>
          <Link href="/login">
            <button className="btn-primary mt-4">Go to Login</button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-light-100 py-12">
      <div className="container max-w-md">
        <div className="bg-white rounded-2xl shadow-soft p-8">
          <h2 className="text-xl font-display font-bold text-dark-800 mb-2">
            Verify Your Phone
          </h2>
          <p className="text-dark-600 text-sm mb-6">
            Add your phone number to unlock all features
          </p>

          {error && (
            <div className="bg-error/10 text-error border border-error/20 rounded-lg p-3 mb-4 text-sm">
              {error}
            </div>
          )}

          {step === "phone" ? (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-dark-600 mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="input"
                  placeholder="+251912345678"
                  autoFocus
                />
                <p className="text-xs text-dark-500 mt-1">
                  Format: +251XXXXXXXXX
                </p>
              </div>
              <button
                onClick={handleSendCode}
                disabled={loading || !phone}
                className="btn-primary w-full"
              >
                {loading ? "Sending..." : "Send Code"}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-dark-600">
                Code sent to <span className="font-medium">{phone}</span>
              </p>
              <div>
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  className="input text-center text-2xl font-mono tracking-widest"
                  placeholder="HH123456"
                  maxLength="8"
                  autoFocus
                />
              </div>
              <button
                onClick={handleVerifyCode}
                disabled={loading || !code}
                className="btn-primary w-full"
              >
                {loading ? "Verifying..." : "Verify & Continue"}
              </button>
              <button
                onClick={handleSendCode}
                disabled={cooldown > 0 || loading}
                className="text-primary-600 text-sm w-full disabled:opacity-50"
              >
                {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend Code"}
              </button>
            </div>
          )}

          <div className="mt-6 pt-6 border-t border-light-200">
            <Link href="/">
              <button className="w-full btn-outline text-sm">
                Skip for Now
              </button>
            </Link>
            <p className="text-xs text-dark-500 text-center mt-3">
              You can verify later from your profile. Required for posting listings.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}