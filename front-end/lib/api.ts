export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE?.replace(/\/+$/, "") || "http://localhost:3000/api"

/**
 * Origin of the backend (no /api suffix). Used so `/uploads/...` paths resolve
 * to the backend host, not the frontend host.
 */
export function getApiOrigin() {
  try {
    const u = new URL(API_BASE)
    return u.origin
  } catch {
    return "http://localhost:3000"
  }
}

/**
 * Turn a stored file URL/path into a full URL for <img src> / <a href>.
 * Passes through absolute http(s) and data URLs unchanged.
 */
export function assetUrl(pathOrUrl: any) {
  if (pathOrUrl == null || pathOrUrl === "") return ""
  const s = String(pathOrUrl).trim()
  if (/^(https?:|data:|blob:)/i.test(s)) return s
  const path = s.startsWith("/") ? s : `/${s}`
  return `${getApiOrigin()}${path}`
}

export type ApiFetchOptions = Omit<RequestInit, "body" | "headers"> & {
  body?: any
  headers?: Record<string, string>
}

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = "ApiError"
    this.status = status
  }
}

function getToken() {
  if (typeof window === "undefined") return null
  return window.localStorage.getItem("token")
}

export async function apiFetch<T = any>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const headers: Record<string, string> = { ...(options.headers || {}) }
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`

  let body: BodyInit | undefined
  if (options.body !== undefined) {
    if (options.body instanceof FormData) {
      body = options.body
    } else if (typeof options.body === "string") {
      body = options.body
      if (!headers["Content-Type"]) headers["Content-Type"] = "application/json"
    } else {
      body = JSON.stringify(options.body)
      if (!headers["Content-Type"]) headers["Content-Type"] = "application/json"
    }
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    body,
    cache: "no-store",
  })

  if (!res.ok) {
    let message = `Request failed: ${res.status}`
    try {
      const data = await res.json()
      if (data?.error) message = data.error
    } catch {
      // ignore
    }
    throw new ApiError(message, res.status)
  }

  if (res.status === 204) return null as T
  return (await res.json()) as T
}

export type BackendUser = {
  id: string
  email: string
  firstName: string
  lastName: string
  phone: string | null
  isEmailVerified: boolean
  isPhoneVerified: boolean
  isAdmin: boolean
}

export type LoginResponse = { token: string; user: BackendUser }

export type ListingFile = {
  fileUrl: string
  fileName?: string
  originalName?: string
  mimeType?: string
  size?: number
}

export type Listing = {
  id: string
  title: string
  description: string | null
  price: number
  size: number
  category: "residential" | "land" | string
  purpose: "sell" | "rent" | string
  status: "pending" | "approved" | "rejected" | "sold" | string
  location: {
    addressText: string | null
    city: string | null
    subcity: string | null
    area: string | null
    kebele: string | null
    latitude: number | null
    longitude: number | null
  } | null
  residential: {
    bedrooms: number | null
    bathrooms: number | null
    floors: number | null
    houseStatus: string | null
  } | null
  land: {
    type: string | null
    zoning: string | null
  } | null
  images: ListingFile[]
  documents?: ListingFile[]
  ownerId: string
  createdAt: string
  updatedAt: string
  soldAt: string | null
}

export type Review = {
  id: string
  listingId: string
  userId: string
  userName: string | null
  rating: number
  comment: string | null
  createdAt: string
  updatedAt: string | null
}

export type ReviewsResponse = {
  total: number
  avgRating: number | null
  items: Review[]
}

export type ListingsResponse = {
  page: number
  limit: number
  total: number
  totalPages: number
  items: Listing[]
}

export const authApi = {
  login: (email: string, password: string) =>
    apiFetch<LoginResponse>("/auth/login", { method: "POST", body: { email, password } }),
  me: () => apiFetch<BackendUser>("/auth/me"),
  registerInitiate: (payload: { email: string; password: string; firstName: string; lastName: string }) =>
    apiFetch<{ message: string; email: string; previewUrl: string | null }>("/auth/register/initiate", {
      method: "POST",
      body: payload,
    }),
  registerVerify: (token: string) =>
    apiFetch<LoginResponse>("/auth/register/verify", { method: "POST", body: { token } }),
  forgotPassword: (email: string) =>
    apiFetch<{ message: string }>("/auth/forgot-password", { method: "POST", body: { email } }),
  resetPassword: (token: string, password: string) =>
    apiFetch<{ message: string }>("/auth/reset-password", { method: "POST", body: { token, password } }),
  updateProfile: (payload: { firstName?: string; lastName?: string }) =>
    apiFetch<BackendUser>("/auth/profile", { method: "PATCH", body: payload }),
  phoneInitiate: (phone: string) =>
    apiFetch<{ message: string; phone: string }>("/auth/verify/phone/initiate", { method: "POST", body: { phone } }),
  phoneConfirm: (code: string) =>
    apiFetch<{ message: string }>("/auth/verify/phone/confirm", { method: "POST", body: { code } }),
  phoneResend: () => apiFetch<{ message: string }>("/auth/verify/phone/resend", { method: "POST" }),
}

export const listingsApi = {
  list: (params: Record<string, string | number | undefined | null>) => {
    const sp = new URLSearchParams()
    for (const [k, v] of Object.entries(params)) {
      if (v === undefined || v === null) continue
      const s = String(v)
      if (s === "") continue
      sp.set(k, s)
    }
    const qs = sp.toString()
    return apiFetch<ListingsResponse>(`/listings${qs ? `?${qs}` : ""}`)
  },
  get: (id: string) => apiFetch<Listing>(`/listings/${id}`),
  mine: () => apiFetch<Listing[]>("/listings/mine"),
  create: (fd: FormData) => apiFetch<Listing>("/listings", { method: "POST", body: fd, headers: {} }),
  update: (id: string, fdOrJson: FormData | any) =>
    apiFetch<Listing>(`/listings/${id}`, { method: "PATCH", body: fdOrJson, headers: fdOrJson instanceof FormData ? {} : undefined }),
  remove: (id: string) => apiFetch<null>(`/listings/${id}`, { method: "DELETE" }),
}

export const reviewsApi = {
  list: (listingId: string) => apiFetch<ReviewsResponse>(`/reviews/${listingId}`),
  create: (listingId: string, rating: number, comment: string) =>
    apiFetch<Review>(`/reviews/${listingId}`, { method: "POST", body: { rating, comment } }),
}

export type Conversation = {
  id: string
  listingId: string
  listingTitle: string
  listingPrice: number
  buyerId: string
  ownerId: string
  lastMessageAt: string
  createdAt: string
  status: string
  lastMessage?: Message | null
}

export type Message = {
  id: string
  content: string
  senderId: string
  receiverId: string
  listingId: string
  type: string
  sentAt: string
  readAt: string | null
  paymentRequest?: any
}

export type ConversationThread = {
  conversation: Conversation
  messages: Message[]
  otherUser: { id: string; isListingOwner: boolean }
  listingOwnerId: string
  buyerId: string
  ownerId: string
  currentUserIsOwner: boolean
}

export type PartnerProfile = {
  id: string
  firstName: string
  lastName: string
  email: string
  phone: string | null
  isPhoneVerified: boolean
  isListingOwner: boolean
}

export const messagesApi = {
  conversations: () => apiFetch<Conversation[]>("/messages/conversations"),
  byConversation: (conversationId: string) =>
    apiFetch<ConversationThread>(`/messages/by-conversation/${conversationId}`),
  getOrCreateByListing: (listingId: string) =>
    apiFetch<ConversationThread>(`/messages/conversation/${listingId}`),
  partner: (userId: string, listingId: string) =>
    apiFetch<PartnerProfile>(`/messages/partner/${userId}?listingId=${encodeURIComponent(listingId)}`),
  send: (payload: { content: string; receiverId: string; listingId: string; type?: string }) =>
    apiFetch<Message>("/messages", { method: "POST", body: payload }),
  requestPayment: (listingId: string) =>
    apiFetch<Message>("/messages/payment-request", { method: "POST", body: { listingId } }),
  acceptPaymentRequest: (messageId: string) =>
    apiFetch<{ message: string; paymentRequest: Message; paymentCard: Message; checkoutUrl: string }>(
      `/messages/payment-request/${messageId}/accept`,
      { method: "POST" },
    ),
  rejectPaymentRequest: (messageId: string) =>
    apiFetch<{ message: string }>(`/messages/payment-request/${messageId}/reject`, { method: "POST" }),
}

export type FavoriteRow = {
  favoriteId: string
  savedAt: string
  listing: Listing
}

export const favoritesApi = {
  list: () => apiFetch<FavoriteRow[]>("/favorites"),
  add: (listingId: string) =>
    apiFetch<{ favoriteId: string; listingId: string; savedAt: string }>("/favorites", {
      method: "POST",
      body: { listingId },
    }),
  remove: (listingId: string) => apiFetch<null>(`/favorites/${listingId}`, { method: "DELETE" }),
}

export type PaymentInitiateResponse = {
  paymentId: string
  tx_ref: string
  amount: number
  checkoutAmount?: number
  checkout_url: string
  existing?: boolean
}

export type PaymentVerifyResponse = {
  status: "success" | "failed" | "pending" | string
  amount: number
  mode: "buy" | "book" | string
}

export type PaymentHistoryRow = {
  id: string
  txRef: string
  amount: number
  mode: string
  status: string
  createdAt: string
}

export const paymentsApi = {
  initiate: (listingId: string, mode: "buy" | "book") =>
    apiFetch<PaymentInitiateResponse>("/payments/initiate", { method: "POST", body: { listingId, mode } }),
  verify: (txRef: string) => apiFetch<PaymentVerifyResponse>(`/payments/verify/${encodeURIComponent(txRef)}`),
  history: () => apiFetch<PaymentHistoryRow[]>("/payments/history"),
}

export type AdminAnalytics = {
  users: { total: number; suspended: number; verified: number }
  listings: { total: number; pending: number; approved: number; rejected: number; sold: number }
  reviews: number
  favorites: number
  messages: number
  complaints: { total: number; open: number; inProgress: number; resolved: number; dismissed: number }
  payments: { total: number; success: number; pending: number }
  botInteractions: number
  recent: {
    listings: any[]
    users: any[]
    complaints: any[]
  }
}

export type AdminUser = BackendUser & {
  isSuspended: boolean
  createdAt: string | null
  updatedAt: string | null
}

export type AdminUsersResponse = {
  page: number
  limit: number
  total: number
  totalPages: number
  users: AdminUser[]
}

export type AdminListingsResponse = {
  page: number
  limit: number
  total: number
  totalPages: number
  listings: Listing[]
}

export type AdminPaymentsResponse = {
  page: number
  limit: number
  total: number
  totalPages: number
  totalRevenue: number
  payments: Array<{
    id: string
    txRef: string
    userId: string
    listingId: string | null
    mode: string
    amount: number
    currency: string
    status: string
    createdAt: string
    updatedAt: string
  }>
}

export const adminApi = {
  analytics: () => apiFetch<AdminAnalytics>("/admin/analytics"),
  users: (params: Record<string, string | number | undefined>) => {
    const sp = new URLSearchParams()
    for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") sp.set(k, String(v))
    return apiFetch<AdminUsersResponse>(`/admin/users?${sp.toString()}`)
  },
  suspendUser: (id: string) => apiFetch<{ ok: true; message: string }>(`/admin/users/${id}/suspend`, { method: "PATCH" }),
  unsuspendUser: (id: string) =>
    apiFetch<{ ok: true; message: string }>(`/admin/users/${id}/unsuspend`, { method: "PATCH" }),
  toggleAdmin: (id: string) =>
    apiFetch<{ ok: true; isAdmin: boolean; message: string }>(`/admin/users/${id}/toggle-admin`, { method: "PATCH" }),
  listings: (params: Record<string, string | number | undefined>) => {
    const sp = new URLSearchParams()
    for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") sp.set(k, String(v))
    return apiFetch<AdminListingsResponse>(`/admin/listings?${sp.toString()}`)
  },
  approveListing: (id: string) =>
    apiFetch<{ ok: true; message: string }>(`/admin/listings/${id}/approve`, { method: "PATCH" }),
  rejectListing: (id: string) => apiFetch<{ ok: true; message: string }>(`/admin/listings/${id}/reject`, { method: "PATCH" }),
  payments: (params: Record<string, string | number | undefined>) => {
    const sp = new URLSearchParams()
    for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") sp.set(k, String(v))
    return apiFetch<AdminPaymentsResponse>(`/admin/payments?${sp.toString()}`)
  },
}
