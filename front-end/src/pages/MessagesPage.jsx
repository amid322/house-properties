import { useState, useEffect, useRef } from "react";
import { useLocation, Link } from "wouter";
import { apiFetch, getApiOrigin } from "../lib/api";
import { useAuth } from "../lib/auth-context";
import io from "socket.io-client";

function reportIssueHref({ listingId, listingTitle, reportedUserId, conversationId }) {
  const p = new URLSearchParams();
  p.set("listingId", listingId);
  if (listingTitle) p.set("listingTitle", listingTitle);
  if (reportedUserId) p.set("reportedUserId", reportedUserId);
  if (conversationId) p.set("conversationId", conversationId);
  return `/report-issue?${p.toString()}`;
}

function parseConversationIdFromPath(location) {
  const path = location.split("?")[0];
  const parts = path.split("/").filter(Boolean);
  if (parts[0] !== "messages") return undefined;
  return parts[1] || undefined;
}

export default function MessagesPage() {
  const { user } = useAuth();
  const [location, setLocation] = useLocation();
  const conversationId = parseConversationIdFromPath(location);

  const [conversations, setConversations] = useState([]);
  const [activeConversation, setActiveConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [otherUser, setOtherUser] = useState(null);
  const [listing, setListing] = useState(null);
  const [listingOwnerId, setListingOwnerId] = useState(null);
  const [currentUserIsOwner, setCurrentUserIsOwner] = useState(false);
  const [contactProfile, setContactProfile] = useState(null);
  const [contactProfileLoading, setContactProfileLoading] = useState(false);
  const [contactProfileError, setContactProfileError] = useState("");

  const messagesEndRef = useRef(null);
  const socketRef = useRef(null);
  const listingBootstrapRef = useRef(false);

  const SOCKET_URL = getApiOrigin();

  async function loadContactProfile(listingId, partnerId) {
    if (!listingId || !partnerId) {
      setContactProfile(null);
      setContactProfileError("");
      setContactProfileLoading(false);
      return;
    }

    setContactProfileLoading(true);
    setContactProfileError("");
    try {
      const profile = await apiFetch(
        `/messages/partner/${partnerId}?listingId=${encodeURIComponent(listingId)}`
      );
      setContactProfile(profile);
    } catch {
      setContactProfile(null);
      setContactProfileError("Could not load contact details.");
    } finally {
      setContactProfileLoading(false);
    }
  }

  async function applyThreadData(data) {
    setActiveConversation(data.conversation);
    setMessages(data.messages || []);
    setOtherUser(data.otherUser);
    setListingOwnerId(data.listingOwnerId);
    setCurrentUserIsOwner(!!data.currentUserIsOwner);
    setListing({
      id: data.conversation.listingId,
      title: data.conversation.listingTitle,
      price: data.conversation.listingPrice,
    });
    await loadContactProfile(data.conversation.listingId, data.otherUser?.id);
  }

  useEffect(() => {
    if (!user) return;

    const token = localStorage.getItem("token");
    socketRef.current = io(SOCKET_URL, {
      path: "/api/socket.io",
      auth: { token },
    });

    socketRef.current.on("new_message", (message) => {
      setMessages((prev) => {
        if (prev.find((m) => m.id === message.id)) return prev;
        return [...prev, message];
      });
    });

    socketRef.current.on("payment_requested", (message) => {
      setMessages((prev) => {
        if (prev.find((m) => m.id === message.id)) return prev;
        return [...prev, message];
      });
    });
    socketRef.current.on("payment_accepted", (message) => {
      setMessages((prev) => {
        if (prev.find((m) => m.id === message.id)) return prev;
        return [...prev, message];
      });
    });
    socketRef.current.on("payment_rejected", (message) => {
      setMessages((prev) => {
        if (prev.find((m) => m.id === message.id)) return prev;
        return [...prev, message];
      });
    });

    return () => {
      socketRef.current?.disconnect();
    };
  }, [user, SOCKET_URL]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const data = await apiFetch("/messages/conversations");
        setConversations(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error(err);
        setError("Failed to load conversations");
      } finally {
        setLoading(false);
      }
    })();
  }, [user]);

  useEffect(() => {
    if (!user) return;

    const run = async () => {
      if (conversationId) {
        setError("");
        setLoading(true);
        try {
          const data = await apiFetch(
            `/messages/by-conversation/${conversationId}`
          );
          await applyThreadData(data);
          socketRef.current?.emit("join_conversation", data.conversation.id);
        } catch (err) {
          setError(err.message || "Failed to open conversation");
        } finally {
          setLoading(false);
        }
        return;
      }

      const searchParams = new URLSearchParams(window.location.search);
      const listingId = searchParams.get("listing");
      if (listingId && !listingBootstrapRef.current) {
        listingBootstrapRef.current = true;
        setError("");
        setLoading(true);
        try {
          const data = await apiFetch(`/messages/conversation/${listingId}`);
          await applyThreadData(data);
          socketRef.current?.emit("join_conversation", data.conversation.id);
          setLocation(`/messages/${data.conversation.id}`, { replace: true });
        } catch (err) {
          setError(err.message || "Failed to start conversation");
          listingBootstrapRef.current = false;
        } finally {
          setLoading(false);
        }
      }
    };

    run();
  }, [user, conversationId, setLocation]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function selectConversation(conv) {
    setError("");
    setLoading(true);
    try {
      const data = await apiFetch(`/messages/by-conversation/${conv.id}`);
      await applyThreadData(data);
      socketRef.current?.emit("join_conversation", data.conversation.id);
      setLocation(`/messages/${conv.id}`);
    } catch (err) {
      setError(err.message || "Failed to open conversation");
    } finally {
      setLoading(false);
    }
  }

  async function sendMessage(e) {
    e.preventDefault();
    if (!inputMessage.trim() || !activeConversation || !listing || !otherUser) return;

    setSending(true);
    setError("");
    try {
      const sent = await apiFetch("/messages", {
        method: "POST",
        body: JSON.stringify({
          content: inputMessage,
          receiverId: otherUser.id,
          listingId: listing.id,
        }),
      });
      setInputMessage("");
      setMessages((prev) => {
        if (prev.find((m) => m.id === sent.id)) return prev;
        return [...prev, sent];
      });
      socketRef.current?.emit("join_conversation", activeConversation.id);
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  async function requestPayment() {
    if (!activeConversation || !listing) return;
    setError("");
    try {
      const created = await apiFetch("/messages/payment-request", {
        method: "POST",
        body: JSON.stringify({ listingId: listing.id }),
      });
      setMessages((prev) => {
        if (prev.find((m) => m.id === created.id)) return prev;
        return [...prev, created];
      });
    } catch (err) {
      setError(err.message);
    }
  }

  async function acceptPaymentRequest(messageId) {
    setError("");
    try {
      await apiFetch(`/messages/payment-request/${messageId}/accept`, {
        method: "POST",
      });
      if (activeConversation?.id) {
        const data = await apiFetch(
          `/messages/by-conversation/${activeConversation.id}`
        );
        await applyThreadData(data);
      }
    } catch (err) {
      setError(err.message);
    }
  }

  async function rejectPaymentRequest(messageId) {
    setError("");
    try {
      await apiFetch(`/messages/payment-request/${messageId}/reject`, {
        method: "POST",
      });
      if (activeConversation?.id) {
        const data = await apiFetch(
          `/messages/by-conversation/${activeConversation.id}`
        );
        await applyThreadData(data);
      }
    } catch (err) {
      setError(err.message);
    }
  }

  const reportedUserForReport = otherUser?.id || "";

  if (!user) {
    return (
      <div className="min-h-screen bg-light-100 py-12">
        <div className="container max-w-md text-center">
          <div className="bg-white rounded-2xl shadow-soft p-8">
            <div className="text-6xl mb-4">💬</div>
            <h2 className="text-xl font-display font-bold text-dark-800 mb-4">
              Please Login
            </h2>
            <p className="text-dark-600 mb-6">
              You need to be logged in to view messages
            </p>
            <Link href="/login">
              <button type="button" className="btn-primary">
                Sign In
              </button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const searchParams =
    typeof window !== "undefined"
      ? new URLSearchParams(window.location.search)
      : new URLSearchParams();
  const listingQuery = searchParams.get("listing");
  const bootstrappingThread =
    loading &&
    !activeConversation &&
    (conversationId || listingQuery);

  if (bootstrappingThread) {
    return (
      <div className="min-h-screen bg-light-100 py-12">
        <div className="container text-center">
          <div className="animate-spin w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full mx-auto" />
          <p className="text-dark-600 mt-4">Loading conversation...</p>
        </div>
      </div>
    );
  }

  const contactRole = currentUserIsOwner ? "Buyer" : "Owner";
  const contactTitle = currentUserIsOwner ? "Buyer details" : "Owner details";
  const contactSubtitle = currentUserIsOwner
    ? "This is the person requesting the purchase."
    : "This is the listing owner you are speaking with.";

  return (
    <div className="min-h-screen bg-light-100">
      <div className="container py-6">
        {error && (
          <div className="mb-4 bg-error/10 text-error border border-error/20 rounded-lg px-4 py-3 text-sm">
            {error}
          </div>
        )}

        <div
          className="bg-white rounded-2xl shadow-soft border border-light-200 overflow-hidden flex flex-col"
          style={{ minHeight: "calc(100vh - 120px)" }}
        >
          <div className="flex flex-1 min-h-0 flex-col lg:flex-row">
            <div className="w-full lg:w-80 border-b lg:border-b-0 lg:border-r border-light-200 flex flex-col min-h-0">
              <div className="p-4 border-b border-light-200 flex-shrink-0">
                <h2 className="font-display font-semibold text-dark-800">Messages</h2>
              </div>

              <div className="flex-1 overflow-y-auto">
                {conversations.length === 0 ? (
                  <div className="p-8 text-center">
                    <div className="text-4xl mb-3">💬</div>
                    <p className="text-dark-600 text-sm">No conversations yet</p>
                    <p className="text-dark-500 text-xs mt-1">
                      Open a listing and contact the owner
                    </p>
                  </div>
                ) : (
                  conversations.map((conv) => (
                    <button
                      type="button"
                      key={conv.id}
                      onClick={() => selectConversation(conv)}
                      className={`w-full p-4 text-left hover:bg-light-50 transition-colors border-b border-light-100 ${
                        activeConversation?.id === conv.id
                          ? "bg-primary-50 border-l-4 border-l-primary-500"
                          : ""
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center text-primary-600 font-semibold flex-shrink-0">
                          {conv.listingTitle?.[0] || "🏠"}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-dark-800 truncate">
                            {conv.listingTitle}
                          </p>
                          <p className="text-xs text-dark-500 mt-1 truncate">
                            {conv.lastMessage?.content?.slice(0, 40) || "No messages yet"}
                          </p>
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>

            <div className="flex-1 flex flex-col min-h-0 min-w-0">
              {activeConversation ? (
                <>
                  <div className="p-4 border-b border-light-200 flex-shrink-0">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="font-semibold text-dark-800">{listing?.title}</h3>
                        <p className="text-sm text-dark-500">
                          {listing?.price != null && `${Number(listing.price).toLocaleString()} ETB`}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={reportIssueHref({
                            listingId: listing?.id,
                            listingTitle: listing?.title,
                            reportedUserId: reportedUserForReport,
                            conversationId: activeConversation?.id,
                          })}
                        >
                          <span className="btn-outline text-sm py-1.5 px-3 inline-block cursor-pointer">
                            Report issue
                          </span>
                        </Link>
                        <Link href={`/listings/${listing?.id}`}>
                          <span className="btn-outline text-sm py-1.5 px-3 inline-block cursor-pointer">
                            View listing
                          </span>
                        </Link>
                      </div>
                    </div>
                  </div>

                  <div className="flex-1 flex flex-col lg:flex-row min-h-0">
                    <div className="flex-1 flex flex-col min-h-0 min-w-0 border-b lg:border-b-0 lg:border-r border-light-200">
                      <div className="flex-1 overflow-y-auto p-4 space-y-3">
                        {messages.map((msg) => (
                          <MessageBubble
                            key={msg.id}
                            message={msg}
                            isOwn={msg.senderId === user.id}
                            listingOwnerId={listingOwnerId}
                            onAcceptPayment={acceptPaymentRequest}
                            onRejectPayment={rejectPaymentRequest}
                          />
                        ))}
                        <div ref={messagesEndRef} />
                      </div>

                      <form
                        onSubmit={sendMessage}
                        className="p-4 border-t border-light-200 flex gap-3 flex-shrink-0"
                      >
                        <input
                          type="text"
                          value={inputMessage}
                          onChange={(e) => setInputMessage(e.target.value)}
                          placeholder="Type a message…"
                          className="input flex-1"
                          disabled={sending}
                        />
                        <button
                          type="submit"
                          disabled={sending || !inputMessage.trim()}
                          className="btn-primary px-6"
                        >
                          {sending ? "…" : "Send"}
                        </button>
                      </form>
                    </div>

                    <div className="w-full lg:w-80 flex-shrink-0 overflow-y-auto p-4 bg-light-50/80 space-y-4">
                      <div className="rounded-2xl border border-light-200 bg-white p-4 shadow-soft">
                        <p className="text-xs font-semibold uppercase tracking-wide text-primary-600">
                          {contactTitle}
                        </p>
                        <p className="text-sm text-dark-500 mt-1">{contactSubtitle}</p>

                        {contactProfileLoading ? (
                          <div className="mt-4 rounded-xl bg-light-50 border border-light-200 px-4 py-5 text-sm text-dark-500">
                            {contactRole} details loading...
                          </div>
                        ) : contactProfile ? (
                          <div className="mt-4 rounded-xl border border-light-200 bg-light-50/80 p-4">
                            <div className="flex items-start gap-3">
                              <div className="w-12 h-12 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-semibold flex-shrink-0">
                                {`${contactProfile.firstName?.[0] || ""}${contactProfile.lastName?.[0] || ""}` || "?"}
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-xs text-dark-500 uppercase tracking-wide">
                                  {contactRole}
                                </p>
                                <h4 className="font-semibold text-dark-800 truncate">
                                  {contactProfile.firstName} {contactProfile.lastName}
                                </h4>
                                {contactProfile.isPhoneVerified && (
                                  <span className="badge badge-success text-[10px] mt-1">
                                    Phone verified
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="mt-4 space-y-3 text-sm">
                              <div className="rounded-xl bg-white border border-light-200 px-3 py-2">
                                <p className="text-[10px] uppercase tracking-wide text-dark-500">
                                  Full name
                                </p>
                                <p className="font-medium text-dark-800">
                                  {contactProfile.firstName} {contactProfile.lastName}
                                </p>
                              </div>
                              <div className="rounded-xl bg-white border border-light-200 px-3 py-2">
                                <p className="text-[10px] uppercase tracking-wide text-dark-500">
                                  Email
                                </p>
                                <a
                                  href={`mailto:${contactProfile.email}`}
                                  className="block font-medium text-primary-600 break-all hover:underline"
                                >
                                  {contactProfile.email}
                                </a>
                              </div>
                              <div className="rounded-xl bg-white border border-light-200 px-3 py-2">
                                <p className="text-[10px] uppercase tracking-wide text-dark-500">
                                  Phone
                                </p>
                                {contactProfile.phone ? (
                                  <a
                                    href={`tel:${contactProfile.phone}`}
                                    className="block font-medium text-dark-800 hover:text-primary-600"
                                  >
                                    {contactProfile.phone}
                                  </a>
                                ) : (
                                  <p className="text-dark-500">Not provided</p>
                                )}
                              </div>
                            </div>

                            {contactProfile.phone && (
                              <a
                                href={`tel:${contactProfile.phone}`}
                                className="mt-4 btn-primary w-full flex items-center justify-center gap-2"
                              >
                                <span>📞</span> Call {contactRole.toLowerCase()}
                              </a>
                            )}
                          </div>
                        ) : (
                          <div className="mt-4 rounded-xl border border-dashed border-light-300 bg-light-50 px-4 py-5 text-sm text-dark-500 space-y-3">
                            <p>{contactProfileError || `${contactRole} details are unavailable.`}</p>
                            <button
                              type="button"
                              className="btn-outline text-sm"
                              onClick={() => loadContactProfile(listing?.id, otherUser?.id)}
                              disabled={!listing?.id || !otherUser?.id}
                            >
                              Retry
                            </button>
                          </div>
                        )}
                      </div>

                      {!currentUserIsOwner && (
                        <div className="rounded-2xl border border-light-200 bg-white p-4 shadow-soft space-y-3">
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wide text-primary-600">
                              Purchase request
                            </p>
                            <p className="text-sm text-dark-500 mt-1">
                              Send a full purchase request to this owner.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => requestPayment()}
                            className="btn-primary w-full text-sm"
                          >
                            Request full purchase
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center p-8">
                  <div className="text-center max-w-sm">
                    <div className="text-6xl mb-4">💬</div>
                    <h3 className="text-lg font-semibold text-dark-800 mb-2">
                      {conversations.length === 0
                        ? "No messages yet"
                        : "Select a conversation"}
                    </h3>
                    <p className="text-dark-600 text-sm">
                      {conversations.length === 0
                        ? "Browse listings and use Contact owner to start."
                        : "Choose a thread on the left."}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MessageBubble({
  message,
  isOwn,
  listingOwnerId,
  onAcceptPayment,
  onRejectPayment,
}) {
  const isPaymentRequest = message.type === "payment_request";
  const isPaymentCard = message.type === "payment_card";
  const isSystem = message.type === "system";
  const isPending = message.paymentRequest?.status === "pending";
  const isAccepted = message.paymentRequest?.status === "accepted";

  const senderIsOwner =
    listingOwnerId != null && message.senderId === listingOwnerId;

  if (isSystem) {
    return (
      <div className="text-center">
        <span className="bg-light-200 text-dark-500 text-xs px-3 py-1 rounded-full">
          {message.content}
        </span>
      </div>
    );
  }

  if (isPaymentRequest) {
    const paymentAmount = message.paymentRequest.checkoutAmount ?? message.paymentRequest.amount;

    return (
      <div className={`flex ${isOwn ? "justify-end" : "justify-start"}`}>
        <div className={`max-w-[70%] ${isOwn ? "order-2" : "order-1"}`}>
          <div
            className={`rounded-2xl px-4 py-3 ${
              isOwn ? "bg-primary-500 text-white" : "bg-light-100"
            }`}
          >
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xl">💰</span>
              <span className="font-semibold">Payment request</span>
            </div>
            <p className="text-sm mb-2">{message.content}</p>
            <div className="bg-white/20 rounded-lg p-3 text-sm">
              <p>
                <strong>Mode:</strong>{" "}
                Full purchase
              </p>
              <p>
                <strong>Amount:</strong>{" "}
                {paymentAmount?.toLocaleString?.() ?? paymentAmount}{" "}
                ETB
              </p>
              <p>
                <strong>Status:</strong>{" "}
                <span
                  className={`font-medium ${
                    isPending ? "text-warning" : isAccepted ? "text-success" : "text-error"
                  }`}
                >
                  {message.paymentRequest.status}
                </span>
              </p>
            </div>

            {!isOwn && isPending && (
              <div className="flex gap-2 mt-3">
                <button
                  type="button"
                  onClick={() => onAcceptPayment(message.id)}
                  className="flex-1 bg-success text-white px-3 py-1.5 rounded-lg text-sm font-medium"
                >
                  Accept
                </button>
                <button
                  type="button"
                  onClick={() => onRejectPayment(message.id)}
                  className="flex-1 bg-error text-white px-3 py-1.5 rounded-lg text-sm font-medium"
                >
                  Reject
                </button>
              </div>
            )}
          </div>
          <div className={`text-xs text-dark-400 mt-1 ${isOwn ? "text-right" : ""}`}>
            {message.sentAt && new Date(message.sentAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </div>
        </div>
      </div>
    );
  }

  if (isPaymentCard) {
    const paymentAmount = message.paymentRequest.checkoutAmount ?? message.paymentRequest.amount;

    return (
      <div className={`flex ${isOwn ? "justify-end" : "justify-start"}`}>
        <div className={`max-w-[70%] ${isOwn ? "order-2" : "order-1"}`}>
          <div
            className={`rounded-2xl px-4 py-3 ${
              isOwn
                ? "bg-primary-500 text-white"
                : "bg-gradient-to-br from-success/10 to-success/5 border border-success/20"
            }`}
          >
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xl">💳</span>
              <span className="font-semibold">Payment ready</span>
            </div>
            <p className="text-sm mb-3">{message.content}</p>

            {message.paymentRequest?.checkoutUrl && !isOwn && (
              <a
                href={message.paymentRequest.checkoutUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="block w-full bg-success text-white text-center px-4 py-2 rounded-lg font-medium"
              >
                Pay now (
                {paymentAmount?.toLocaleString?.() ?? paymentAmount}{" "}
                ETB)
              </a>
            )}

            {isOwn && <p className="text-sm opacity-90">Payment link sent to buyer</p>}
          </div>
          <div className={`text-xs text-dark-400 mt-1 ${isOwn ? "text-right" : ""}`}>
            {message.sentAt && new Date(message.sentAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex ${isOwn ? "justify-end" : "justify-start"}`}>
      <div className={`max-w-[70%] ${isOwn ? "order-2" : "order-1"}`}>
        {!isOwn && (
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-medium text-dark-500">
              {senderIsOwner ? "Owner" : "Buyer"}
            </span>
          </div>
        )}
        <div
          className={`rounded-2xl px-4 py-3 ${
            isOwn ? "bg-primary-500 text-white" : "bg-light-100 text-dark-800"
          }`}
        >
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        </div>
        <div className={`text-xs text-dark-400 mt-1 ${isOwn ? "text-right" : ""}`}>
          {message.sentAt && new Date(message.sentAt).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </div>
      </div>
    </div>
  );
}
