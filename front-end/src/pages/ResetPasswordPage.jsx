import { useState } from "react";
import { useLocation, Link } from "wouter";
import { apiFetch } from "../lib/api";

export default function ResetPasswordPage() {
  const [, setLocation] = useLocation();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const token = new URLSearchParams(window.location.search).get("token");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!token) {
      setError("Invalid or missing reset token");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);

    try {
      await apiFetch("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token, password }),
      });
      setSuccess(true);
      setTimeout(() => setLocation("/login"), 3000);
    } catch (err) {
      setError(err.message || "Failed to reset password");
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="min-h-screen bg-light-100 py-12">
        <div className="container max-w-md">
          <div className="bg-white rounded-2xl shadow-soft p-8 text-center">
            <div className="w-16 h-16 bg-success/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-4xl">✅</span>
            </div>
            <h2 className="text-xl font-display font-bold text-dark-800 mb-4">
              Password Reset Successful!
            </h2>
            <p className="text-dark-600 mb-6">
              Your password has been updated. Redirecting to login...
            </p>
            <Link href="/login">
              <button className="btn-primary">Go to Login</button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-light-100 py-12">
      <div className="container max-w-md">
        <div className="bg-white rounded-2xl shadow-soft p-8">
          <h1 className="text-2xl font-display font-bold text-dark-800 mb-2">
            Reset Password
          </h1>
          <p className="text-dark-600 text-sm mb-6">
            Enter your new password below
          </p>

          {error && (
            <div className="bg-error/10 text-error border border-error/20 rounded-lg p-3 mb-4 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-dark-600 mb-1">
                New Password
              </label>
              <input
                type="password"
                required
                minLength="6"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input"
                placeholder="••••••••"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-dark-600 mb-1">
                Confirm Password
              </label>
              <input
                type="password"
                required
                minLength="6"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="input"
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={loading || !token}
              className="btn-primary w-full"
            >
              {loading ? "Resetting..." : "Reset Password"}
            </button>
          </form>

          {!token && (
            <div className="mt-6 text-center">
              <p className="text-error text-sm mb-4">
                Invalid or missing reset token
              </p>
              <Link href="/login">
                <button className="btn-outline w-full">
                  Back to Login
                </button>
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}