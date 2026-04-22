const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:3000/api";

/**
 * Origin of the backend (no /api suffix). Used so `/uploads/...` paths from the API
 * resolve to the server that serves static files, not the Vite dev origin.
 */
export function getApiOrigin() {
  const base = import.meta.env.VITE_API_BASE || "http://localhost:3000/api";
  try {
    return new URL(base, typeof window !== "undefined" ? window.location.origin : "http://localhost").origin;
  } catch {
    return "http://localhost:3000";
  }
}

/**
 * Turn a stored file URL/path into a full URL for <img src> / <a href>.
 * Passes through absolute http(s) and data URLs unchanged.
 */
export function assetUrl(pathOrUrl) {
  if (pathOrUrl == null || pathOrUrl === "") return "";
  const s = String(pathOrUrl).trim();
  if (/^(https?:|data:|blob:)/i.test(s)) return s;
  const path = s.startsWith("/") ? s : `/${s}`;
  return `${getApiOrigin()}${path}`;
}

export async function apiFetch(path, options = {}) {
  const token = localStorage.getItem("token");

  const headers = {
    ...(options.headers || {}),
  };

  // Only set Content-Type to application/json if body exists AND is NOT FormData
  if (options.body && !(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let message = `Request failed: ${res.status}`;
    try {
      const data = await res.json();
      if (data?.error) message = data.error;
    } catch {
      // ignore parse errors
    }
    throw new Error(message);
  }

  if (res.status === 204) return null;
  return res.json();
}

export async function initiateVerification(phone) {
  return apiFetch("/auth/verify/initiate", {
    method: "POST",
    body: JSON.stringify({ phone }),
  });
}

export async function confirmVerification(code) {
  return apiFetch("/auth/verify/confirm", {
    method: "POST",
    body: JSON.stringify({ code }),
  });
}

export async function resendVerificationCode() {
  return apiFetch("/auth/verify/resend", {
    method: "POST",
  });
}

export async function verifyEmail(token) {
  return apiFetch(`/auth/verify-email?token=${token}`);
}

export async function resendEmailVerification() {
  return apiFetch("/auth/resend-email", {
    method: "POST",
  });
}