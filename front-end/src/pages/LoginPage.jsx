import { useState } from "react";
import { useLocation, Link } from "wouter";
import { useAuth } from "../lib/auth-context";
import { apiFetch } from "../lib/api";

export default function LoginPage() {
  const { login } = useAuth();
  const [, setLocation] = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetLoading, setResetLoading] = useState(false);
  const [resetMessage, setResetMessage] = useState("");

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    
    try {
      const user = await login(email, password);
      // Redirect admin to admin page
      if (user.isAdmin) {
        setLocation("/admin");
      } else {
        setLocation("/");
      }
    } catch (err) {
      setError(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotPassword(e) {
    e.preventDefault();
    if (!resetEmail) {
      setError("Please enter your email");
      return;
    }
    
    setResetLoading(true);
    setError("");
    setResetMessage("");
    
    try {
      await apiFetch("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email: resetEmail }),
      });
      setResetMessage("Password reset email sent! Check your inbox.");
      setTimeout(() => {
        setShowForgotPassword(false);
        setResetMessage("");
        setResetEmail("");
      }, 3000);
    } catch (err) {
      setError(err.message || "Failed to send reset email");
    } finally {
      setResetLoading(false);
    }
  }

  if (showForgotPassword) {
    return (
      <div className="min-h-screen bg-light-100 py-12">
        <div className="container max-w-md">
          <div className="bg-white rounded-2xl shadow-soft p-8">
            <button
              onClick={() => setShowForgotPassword(false)}
              className="text-dark-500 hover:text-dark-700 mb-4"
            >
              ← Back to Login
            </button>
            
            <h1 className="text-2xl font-display font-bold text-dark-800 mb-2">
              Reset Password
            </h1>
            <p className="text-dark-600 text-sm mb-6">
              Enter your email and we'll send you a reset link
            </p>

            {resetMessage && (
              <div className="bg-success/10 text-success border border-success/20 rounded-lg p-3 mb-4 text-sm">
                {resetMessage}
              </div>
            )}

            {error && (
              <div className="bg-error/10 text-error border border-error/20 rounded-lg p-3 mb-4 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleForgotPassword} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-dark-600 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  className="input"
                  placeholder="you@example.com"
                />
              </div>

              <button
                type="submit"
                disabled={resetLoading}
                className="btn-primary w-full"
              >
                {resetLoading ? "Sending..." : "Send Reset Link"}
              </button>
            </form>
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
            Welcome Back
          </h1>
          <p className="text-dark-600 text-sm mb-6">
            Sign in to your account to continue
          </p>

          {error && (
            <div className="bg-error/10 text-error border border-error/20 rounded-lg p-3 mb-4 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-dark-600 mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input"
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-dark-600 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input"
                placeholder="••••••••"
              />
            </div>

            <div className="text-right">
              <button
                type="button"
                onClick={() => setShowForgotPassword(true)}
                className="text-sm text-primary-600 hover:text-primary-700"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full"
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <p className="text-center text-dark-600 text-sm mt-6">
            Don't have an account?{" "}
            <Link href="/register">
              <span className="text-primary-600 hover:text-primary-700 font-medium cursor-pointer">
                Create Account
              </span>
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}