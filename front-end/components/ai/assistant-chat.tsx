"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { API_BASE, type Listing } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { ArrowRight, Bot, ChevronDown, Loader2, MessageCircle, Search, Send, Sparkles, X } from "lucide-react"

type BotResult = Pick<Listing, "id" | "title" | "price" | "category" | "purpose" | "size"> & {
  city?: string | null
  subcity?: string | null
  kebele?: string | null
  bedrooms?: number | null
  url?: string
}

type BotMessage = {
  id: number
  role: "user" | "bot"
  content: string
  timestamp: Date
  results?: BotResult[]
  streaming?: boolean
}

type FaqItem = {
  id: string
  question: string
}

function mergeStreamChunk(previous: string, incoming: string) {
  const prev = String(previous || "")
  const next = String(incoming || "")
  if (!next) return prev
  if (!prev) return next
  if (prev.endsWith(next)) return prev

  const maxOverlap = Math.min(prev.length, next.length, 400)
  for (let i = maxOverlap; i > 0; i -= 1) {
    if (prev.slice(-i) === next.slice(0, i)) {
      return prev + next.slice(i)
    }
  }

  return prev + next
}

function normalizeBotText(text: string) {
  return String(text || "")
    .replace(/https?:\/\/[^\s]+/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim()
}

function getToken() {
  if (typeof window === "undefined") return null
  return window.localStorage.getItem("token")
}

function initialMessages(): BotMessage[] {
  return [
    {
      id: 1,
      role: "bot",
      content:
        "Ask me about property search, listings, locations, reviews, payments, favorites, or how to use Hawassa Homes.",
      timestamp: new Date(),
    },
  ]
}

function SuggestionChip({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-2 rounded-full border border-light-200 bg-white px-4 py-2 text-sm text-dark-700 transition-colors hover:border-primary-300 hover:text-primary-700"
    >
      <Sparkles className="h-3.5 w-3.5" />
      {label}
    </button>
  )
}

function MessageCard({ message }: { message: BotMessage }) {
  const isUser = message.role === "user"

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div className={`max-w-[90%] sm:max-w-[78%] ${isUser ? "order-2" : "order-1"}`}>
        {!isUser ? (
          <div className="flex items-center gap-2 mb-2">
            <Avatar className="h-8 w-8 border border-light-200">
              <AvatarFallback className="bg-primary text-primary-foreground">
                <Bot className="h-4 w-4" />
              </AvatarFallback>
            </Avatar>
            <span className="text-sm font-medium text-dark-600">Assistant</span>
          </div>
        ) : null}

        <div
          className={`rounded-2xl px-4 py-3 shadow-sm ${
            isUser
              ? "bg-primary text-primary-foreground"
              : "border border-light-200 bg-white text-dark-800"
          }`}
        >
          <p className="whitespace-pre-wrap wrap-break-word text-sm leading-relaxed">
            {message.content || (message.streaming ? "Thinking..." : "")}
            {message.streaming ? <span className="ml-1 inline-block h-4 w-1.5 animate-pulse bg-current align-middle" /> : null}
          </p>
        </div>

        {!isUser && message.results && message.results.length > 0 ? (
          <div className="mt-4 space-y-3">
            <p className="text-sm font-medium text-dark-600 flex items-center gap-2">
              <Search className="h-4 w-4" />
              Found {message.results.length} propert{message.results.length === 1 ? "y" : "ies"}:
            </p>
            <div className="grid gap-3">
              {message.results.map((result) => (
                <Link
                  key={result.id}
                  href={`/properties/${result.id}`}
                  className="block rounded-2xl border border-light-200 bg-white p-4 transition-all hover:-translate-y-0.5 hover:border-primary-300 hover:shadow-soft"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <h4 className="font-semibold text-dark-800 line-clamp-1">{result.title}</h4>
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                        <span className="font-semibold text-primary-700">{Number(result.price || 0).toLocaleString()} ETB</span>
                        <span className="text-dark-400">•</span>
                        <span className="capitalize text-dark-600">{result.category}</span>
                        <span className="text-dark-400">•</span>
                        <span className="text-dark-600">{result.subcity || result.city || "Hawassa"}</span>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-2 text-xs text-muted-foreground">
                        {result.purpose ? <Badge variant="secondary" className="capitalize">{result.purpose}</Badge> : null}
                        {result.bedrooms != null ? <Badge variant="outline">{result.bedrooms} bedrooms</Badge> : null}
                        {result.size != null ? <Badge variant="outline">{result.size} m²</Badge> : null}
                      </div>
                    </div>
                    <ArrowRight className="mt-1 h-5 w-5 shrink-0 text-primary" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        ) : null}

        <div className={`mt-1 text-xs ${isUser ? "text-right text-primary-foreground/70" : "text-muted-foreground"}`}>
          {message.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
        </div>
      </div>
    </div>
  )
}

function AssistantPanel({ compact = false }: { compact?: boolean }) {
  const [messages, setMessages] = useState<BotMessage[]>(initialMessages)
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const [streaming, setStreaming] = useState(false)
  const [faqItems, setFaqItems] = useState<FaqItem[]>([])
  const messagesEndRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    let cancelled = false
    async function loadFaq() {
      try {
        const res = await fetch(`${API_BASE}/bot/faq`, { cache: "no-store" })
        if (!res.ok) return
        const data = await res.json()
        if (cancelled) return
        setFaqItems(Array.isArray(data?.items) ? data.items : [])
      } catch {
        if (!cancelled) setFaqItems([])
      }
    }
    loadFaq()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  async function sendMessage(messageText: string) {
    const content = messageText.trim()
    if (!content || loading) return

    const userMessage: BotMessage = {
      id: Date.now(),
      role: "user",
      content,
      timestamp: new Date(),
    }
    const botMessage: BotMessage = {
      id: Date.now() + 1,
      role: "bot",
      content: "",
      timestamp: new Date(),
      streaming: true,
      results: [],
    }

    setMessages((prev) => [...prev, userMessage, botMessage])
    setInput("")
    setLoading(true)
    setStreaming(true)

    try {
      const token = getToken()
      const response = await fetch(`${API_BASE}/bot/chat/stream`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ message: content }),
      })

      if (!response.ok || !response.body) {
        throw new Error(`Streaming request failed: ${response.status}`)
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ""
      let fullResponse = ""

      const updateBotMessage = (updater: (message: BotMessage) => BotMessage) => {
        setMessages((prev) => prev.map((message) => (message.id === botMessage.id ? updater(message) : message)))
      }

      const handleEvent = (payload: any) => {
        if (payload.type === "token") {
          fullResponse = mergeStreamChunk(fullResponse, payload.content)
          updateBotMessage((message) => ({ ...message, content: normalizeBotText(fullResponse) }))
          return
        }

        if (payload.type === "results") {
          updateBotMessage((message) => ({ ...message, results: payload.results || [] }))
          return
        }

        if (payload.type === "error") {
          updateBotMessage((message) => ({
            ...message,
            content: payload.message || "Something went wrong.",
            streaming: false,
          }))
          return
        }

        if (payload.type === "done") {
          updateBotMessage((message) => ({ ...message, streaming: false }))
        }
      }

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const events = buffer.split("\n\n")
        buffer = events.pop() || ""

        for (const eventChunk of events) {
          const lines = eventChunk.split("\n")
          for (const line of lines) {
            if (!line.startsWith("data: ")) continue
            try {
              handleEvent(JSON.parse(line.slice(6)))
            } catch {
              // ignore malformed chunks
            }
          }
        }
      }

      if (buffer.trim().startsWith("data: ")) {
        try {
          handleEvent(JSON.parse(buffer.trim().slice(6)))
        } catch {
          // ignore
        }
      }

      setMessages((prev) => prev.map((message) => (message.id === botMessage.id ? { ...message, streaming: false } : message)))
    } catch {
      setMessages((prev) =>
        prev.map((message) =>
          message.id === botMessage.id
            ? { ...message, content: "The assistant is temporarily unavailable. Please try again.", streaming: false }
            : message,
        ),
      )
    } finally {
      setLoading(false)
      setStreaming(false)
    }
  }

  const suggestionPrompts = faqItems.length > 0 ? faqItems.map((item) => item.question) : [
    "Show me houses for sale in Tabor",
    "Find land under 2 million ETB",
    "Apartments for rent in Hawassa",
    "How do I post a listing?",
  ]

  const panel = (
    <div className="space-y-6">
      <div className="rounded-3xl border border-light-200 bg-white/90 p-5 shadow-soft backdrop-blur">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-linear-to-br from-primary to-cyan-500 text-white shadow-vibrant">
              <Bot className="h-7 w-7" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-dark-800">AI Property Assistant</h1>
              <p className="text-sm text-muted-foreground">Search listings, explain platform steps, and answer property questions.</p>
            </div>
          </div>
          <Badge variant="secondary" className="hidden sm:inline-flex gap-1">
            <Sparkles className="h-3.5 w-3.5" />
            Live backend
          </Badge>
        </div>
      </div>

      <Card className="border-light-200 shadow-soft">
        <CardContent className="p-0">
          <div className={`flex flex-col ${compact ? "h-[70vh]" : "min-h-[72vh]"}`}>
            <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4 bg-[radial-gradient(circle_at_top,rgba(2,132,199,0.06),transparent_40%),linear-gradient(to_bottom,rgba(255,255,255,0.9),rgba(248,250,252,0.95))]">
              {messages.map((message) => (
                <MessageCard key={message.id} message={message} />
              ))}
              <div ref={messagesEndRef} />
            </div>

            <div className="border-t border-light-200 bg-white p-4 md:p-5 space-y-4">
              <div>
                <p className="text-sm font-medium text-dark-600 mb-3">Quick prompts</p>
                <div className="flex flex-wrap gap-2">
                  {suggestionPrompts.slice(0, 6).map((prompt) => (
                    <SuggestionChip key={prompt} label={prompt} onClick={() => sendMessage(prompt)} />
                  ))}
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  sendMessage(input)
                }}
                className="flex gap-3"
              >
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about listings, locations, reviews, or payments..."
                  disabled={loading}
                  className="h-12"
                />
                <Button type="submit" size="lg" disabled={streaming || !input.trim()} className="h-12 px-5">
                  {streaming ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  <span className="ml-2 hidden sm:inline">Send</span>
                </Button>
              </form>
            </div>
          </div>
        </CardContent>
      </Card>

      {!compact ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="border-light-200 shadow-soft">
            <CardHeader>
              <CardTitle className="text-lg">How it works</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <p>Ask naturally for a property type, budget, subcity, or purpose.</p>
              <p>The assistant streams a response and shows matching approved listings from the backend.</p>
              <p>You can jump directly to a listing from the result cards.</p>
            </CardContent>
          </Card>

          <Card className="border-light-200 shadow-soft">
            <CardHeader>
              <CardTitle className="text-lg">More options</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <Link href="/properties" className="flex items-center justify-between rounded-xl border border-light-200 px-4 py-3 hover:border-primary-300 hover:bg-light-50">
                <span>Browse properties</span>
                <ArrowRight className="h-4 w-4 text-primary" />
              </Link>
              <Link href="/messages" className="flex items-center justify-between rounded-xl border border-light-200 px-4 py-3 hover:border-primary-300 hover:bg-light-50">
                <span>Open inbox</span>
                <ArrowRight className="h-4 w-4 text-primary" />
              </Link>
              <Link href="/dashboard" className="flex items-center justify-between rounded-xl border border-light-200 px-4 py-3 hover:border-primary-300 hover:bg-light-50">
                <span>Open dashboard</span>
                <ArrowRight className="h-4 w-4 text-primary" />
              </Link>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  )

  return panel
}

export function AssistantChatPage() {
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,rgba(2,132,199,0.08),transparent_35%),linear-gradient(to_bottom,#f8fbff,#f8fafc)]">
      <div className="container py-6 md:py-10">
        <AssistantPanel compact={false} />
      </div>
    </div>
  )
}

export function AssistantChatWidget() {
  const [isOpen, setIsOpen] = useState(false)

  if (!isOpen) {
    return (
      <Button
        size="icon"
        className="fixed bottom-6 right-6 z-50 h-14 w-14 rounded-full shadow-lg"
        onClick={() => setIsOpen(true)}
        aria-label="Open AI assistant"
      >
        <MessageCircle className="h-6 w-6" />
      </Button>
    )
  }

  return (
    <div className="fixed bottom-6 right-6 z-50 w-[26rem] max-w-[calc(100vw-1.5rem)]">
      <div className="mb-2 flex items-center justify-end gap-2">
        <Button variant="secondary" size="sm" asChild className="shadow-lg">
          <Link href="/bot">Open full AI page</Link>
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setIsOpen(false)}
          aria-label="Close AI assistant"
          className="bg-white shadow-lg"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
      <AssistantPanel compact />
    </div>
  )
}
