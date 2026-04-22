import { useState } from "react";
import { Link } from "wouter";
import { apiFetch } from "../lib/api";

export default function RegisterPage() {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    firstName: "",
    lastName: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await apiFetch("/auth/register/initiate", {
        method: "POST",
        body: JSON.stringify(formData),
      });
      setSuccess(true);
      localStorage.setItem("pendingEmail", formData.email);
    } catch (err) {
      setError(err.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="min-h-screen bg-light-100 py-12">
        <div className="container max-w-md">
          <div className="bg-white rounded-2xl shadow-soft p-8 text-center">
            <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-3xl">📧</span>
            </div>
            <h2 className="text-xl font-display font-bold text-dark-800 mb-4">
              Check Your Email
            </h2>
            <p className="text-dark-600 mb-6">
              We sent a verification link to<br />
              <span className="font-medium">{formData.email}</span>
            </p>
            <p className="text-sm text-dark-500">
              Click the link in the email to complete your registration.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-light-100 py-12">
      <div className="container max-w-md">
        <div className="bg-white rounded-2xl shadow-soft p-8">
          <h1 className="text-2xl font-display font-bold text-dark-800 mb-6">
            Create Account
          </h1>
          
          {error && (
            <div className="bg-error/10 text-error border border-error/20 rounded-lg p-3 mb-4 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-dark-600 mb-1">
                  First Name
                </label>
                <input
                  type="text"
                  required
                  value={formData.firstName}
                  onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                  className="input"
                  placeholder="Abebe"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-dark-600 mb-1">
                  Last Name
                </label>
                <input
                  type="text"
                  required
                  value={formData.lastName}
                  onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                  className="input"
                  placeholder="Kebede"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-dark-600 mb-1">
                Email
              </label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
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
                minLength="6"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="input"
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full"
            >
              {loading ? "Sending..." : "Create Account"}
            </button>
          </form>

          <p className="text-center text-dark-600 text-sm mt-6">
            Already have an account?{" "}
            <Link href="/login">
              <span className="text-primary-600 hover:text-primary-700 font-medium cursor-pointer">
                Sign In
              </span>
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}