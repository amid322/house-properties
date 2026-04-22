/**
 * Primary navigation target for a user notification (in-app).
 */
export function getNotificationHref(notification) {
  const d = notification?.data || {};
  const type = notification?.type;

  if (type === "message" || type === "payment_request") {
    if (d.conversationId) return `/messages/${d.conversationId}`;
    return "/messages";
  }

  if (d.listingId) {
    return `/listings/${d.listingId}`;
  }

  return "/notifications";
}

export function getReplyHref(notification) {
  const d = notification?.data || {};
  if (d.conversationId) return `/messages/${d.conversationId}`;
  return "/messages";
}
