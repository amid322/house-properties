"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Send, MoreVertical, Flag, Archive, CreditCard, Coins } from "lucide-react"
import { messagesApi, type ConversationThread, type Message } from "@/lib/api"
import { useAuth } from "@/contexts/auth-context"

interface MessageThreadProps {
  conversationId: string
}

export function MessageThread({ conversationId }: MessageThreadProps) {
  const { user } = useAuth()
  const [thread, setThread] = useState<ConversationThread | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState("")
  const [paymentLoading, setPaymentLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement | null>(null)

  async function loadThread() {
    if (!user || !conversationId) {
      setThread(null)
      setMessages([])
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)
    try {
      const data = await messagesApi.byConversation(conversationId)
      setThread(data)
      setMessages(data.messages || [])
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load conversation")
      setThread(null)
      setMessages([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false
    async function load() {
      await loadThread()
    }
    load()
    return () => {
      cancelled = true
    }
  }, [conversationId, user])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages.length])

  const headerName = useMemo(() => {
    if (!thread) return ""
    const otherId = thread.otherUser?.id
    if (!otherId) return "Conversation"
    return thread.otherUser.isListingOwner ? "Listing owner" : "Buyer"
  }, [thread])

  const listingTitle = thread?.conversation?.listingTitle || "Listing"
  const isBuyerView = thread ? !thread.currentUserIsOwner : false
  const hasPendingPaymentRequest = messages.some((msg) => msg.type === "payment_request" && msg.paymentRequest?.status === "pending")

  const handleSend = async () => {
    if (!user || !thread) return
    const text = message.trim()
    if (!text) return
    setMessage("")
    try {
      const sent = await messagesApi.send({
        content: text,
        receiverId: thread.otherUser.id,
        listingId: thread.conversation.listingId,
      })
      setMessages((prev) => [...prev, sent])
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to send")
      setMessage(text)
    }
  }

  const handleRequestPayment = async () => {
    if (!thread) return
    setPaymentLoading(true)
    setError(null)
    try {
      await messagesApi.requestPayment(thread.conversation.listingId)
      await loadThread()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to request payment")
    } finally {
      setPaymentLoading(false)
    }
  }

  const handleAcceptPayment = async (messageId: string) => {
    setError(null)
    try {
      await messagesApi.acceptPaymentRequest(messageId)
      await loadThread()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to accept payment request")
    }
  }

  const handleRejectPayment = async (messageId: string) => {
    setError(null)
    try {
      await messagesApi.rejectPaymentRequest(messageId)
      await loadThread()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to reject payment request")
    }
  }

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b">
        <div className="flex items-center gap-3">
          <Avatar className="h-10 w-10">
            <AvatarImage src="/placeholder.svg" />
            <AvatarFallback>{headerName ? headerName.charAt(0) : "U"}</AvatarFallback>
          </Avatar>
          <div>
            <p className="font-semibold">{headerName || "Conversation"}</p>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-xs">
                {listingTitle}
              </Badge>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="icon" variant="ghost">
                <MoreVertical className="h-5 w-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem>
                <Archive className="h-4 w-4 mr-2" />
                Archive
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Flag className="h-4 w-4 mr-2" />
                Report
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {loading ? (
          <div className="text-sm text-muted-foreground">Loading…</div>
        ) : error ? (
          <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm">{error}</div>
        ) : (
          messages.map((msg) => (
            <MessageBubble
              key={msg.id}
              message={msg}
              isOwn={user?.id === msg.senderId}
              listingOwnerId={thread?.listingOwnerId}
              onAcceptPayment={handleAcceptPayment}
              onRejectPayment={handleRejectPayment}
            />
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {thread && isBuyerView ? (
        <div className="border-t p-4 bg-muted/20">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium">Purchase request</p>
              <p className="text-xs text-muted-foreground">Send a full payment request to the listing owner.</p>
            </div>
            <Button onClick={handleRequestPayment} disabled={paymentLoading || hasPendingPaymentRequest}>
              <Coins className="h-4 w-4 mr-2" />
              {hasPendingPaymentRequest ? "Request pending" : paymentLoading ? "Sending..." : "Request full purchase"}
            </Button>
          </div>
        </div>
      ) : null}

      {/* Input */}
      <div className="p-4 border-t">
        <div className="flex gap-2">
          <Input
            placeholder="Type a message..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
          />
          <Button onClick={handleSend}>
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}

function cn(...classes: string[]) {
  return classes.filter(Boolean).join(" ")
}

function MessageBubble({
  message,
  isOwn,
  listingOwnerId,
  onAcceptPayment,
  onRejectPayment,
}: {
  message: Message
  isOwn: boolean
  listingOwnerId?: string | null
  onAcceptPayment: (messageId: string) => Promise<void>
  onRejectPayment: (messageId: string) => Promise<void>
}) {
  const isPaymentRequest = message.type === "payment_request"
  const isPaymentCard = message.type === "payment_card"
  const isSystem = message.type === "system"
  const isPending = message.paymentRequest?.status === "pending"
  const isAccepted = message.paymentRequest?.status === "accepted"

  const senderIsOwner = listingOwnerId != null && message.senderId === listingOwnerId

  if (isSystem) {
    return (
      <div className="text-center">
        <span className="bg-muted text-muted-foreground text-xs px-3 py-1 rounded-full">{message.content}</span>
      </div>
    )
  }

  if (isPaymentRequest) {
    const paymentAmount = message.paymentRequest?.checkoutAmount ?? message.paymentRequest?.amount

    return (
      <div className={`flex ${isOwn ? "justify-end" : "justify-start"}`}>
        <div className={`max-w-[70%] ${isOwn ? "order-2" : "order-1"}`}>
          <div className={`rounded-2xl px-4 py-3 ${isOwn ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
            <div className="flex items-center gap-2 mb-2">
              <CreditCard className="h-4 w-4" />
              <span className="font-semibold">Payment request</span>
            </div>
            <p className="text-sm mb-2">{message.content}</p>
            <div className="rounded-lg border bg-background/80 p-3 text-sm space-y-1">
              <p>
                <strong>Mode:</strong> Full purchase
              </p>
              <p>
                <strong>Amount:</strong> {paymentAmount?.toLocaleString?.() ?? paymentAmount} ETB
              </p>
              <p>
                <strong>Status:</strong>{" "}
                <span className={isPending ? "text-amber-600" : isAccepted ? "text-green-600" : "text-red-600"}>
                  {message.paymentRequest?.status}
                </span>
              </p>
            </div>

            {!isOwn && isPending ? (
              <div className="flex gap-2 mt-3">
                <Button size="sm" className="flex-1" onClick={() => onAcceptPayment(message.id)}>
                  Accept
                </Button>
                <Button size="sm" variant="destructive" className="flex-1" onClick={() => onRejectPayment(message.id)}>
                  Reject
                </Button>
              </div>
            ) : null}
          </div>
          <div className={`text-xs text-muted-foreground mt-1 ${isOwn ? "text-right" : ""}`}>
            {message.sentAt ? new Date(message.sentAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}
          </div>
        </div>
      </div>
    )
  }

  if (isPaymentCard) {
    const paymentAmount = message.paymentRequest?.checkoutAmount ?? message.paymentRequest?.amount

    return (
      <div className={`flex ${isOwn ? "justify-end" : "justify-start"}`}>
        <div className={`max-w-[70%] ${isOwn ? "order-2" : "order-1"}`}>
          <div
            className={`rounded-2xl px-4 py-3 ${
              isOwn ? "bg-primary text-primary-foreground" : "border border-green-200 bg-green-50"
            }`}
          >
            <div className="flex items-center gap-2 mb-2">
              <CreditCard className="h-4 w-4" />
              <span className="font-semibold">Payment ready</span>
            </div>
            <p className="text-sm mb-3">{message.content}</p>

            {message.paymentRequest?.checkoutUrl && !isOwn ? (
              <a
                href={message.paymentRequest.checkoutUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="block w-full rounded-lg bg-green-600 px-4 py-2 text-center font-medium text-white"
              >
                Pay now ({paymentAmount?.toLocaleString?.() ?? paymentAmount} ETB)
              </a>
            ) : null}

            {isOwn ? <p className="text-sm opacity-90">Payment link sent to buyer</p> : null}
          </div>
          <div className={`text-xs text-muted-foreground mt-1 ${isOwn ? "text-right" : ""}`}>
            {message.sentAt ? new Date(message.sentAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={`flex ${isOwn ? "justify-end" : "justify-start"}`}>
      <div className={`max-w-[70%] ${isOwn ? "order-2" : "order-1"}`}>
        {!isOwn ? (
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-medium text-muted-foreground">{senderIsOwner ? "Owner" : "Buyer"}</span>
          </div>
        ) : null}
        <div className={`rounded-2xl px-4 py-3 ${isOwn ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        </div>
        <div className={`text-xs text-muted-foreground mt-1 ${isOwn ? "text-right" : ""}`}>
          {message.sentAt ? new Date(message.sentAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}
        </div>
      </div>
    </div>
  )
}
