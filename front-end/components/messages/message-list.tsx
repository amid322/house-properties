"use client"

import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Search } from "lucide-react"
import Link from "next/link"
import { cn } from "@/lib/utils"
import { useEffect, useMemo, useState } from "react"
import { messagesApi, type Conversation, type PartnerProfile } from "@/lib/api"
import { useAuth } from "@/contexts/auth-context"

interface MessageListProps {
  activeId?: string
}

type ConversationVm = Conversation & { partner?: PartnerProfile | null; unread?: number }

export function MessageList({ activeId }: MessageListProps) {
  const { user } = useAuth()
  const [items, setItems] = useState<ConversationVm[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState("")

  useEffect(() => {
    let cancelled = false
    async function load() {
      if (!user) {
        setItems([])
        setLoading(false)
        return
      }
      setLoading(true)
      try {
        const conversations = await messagesApi.conversations()
        const withPartners = await Promise.all(
          (conversations || []).map(async (c) => {
            const otherUserId = user.id === c.buyerId ? c.ownerId : c.buyerId
            try {
              const partner = await messagesApi.partner(otherUserId, c.listingId)
              return { ...c, partner, unread: 0 }
            } catch {
              return { ...c, partner: null, unread: 0 }
            }
          }),
        )
        if (!cancelled) setItems(withPartners)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [user])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return items
    return items.filter((c) => {
      const name = c.partner ? `${c.partner.firstName} ${c.partner.lastName}`.toLowerCase() : ""
      const title = (c.listingTitle || "").toLowerCase()
      const last = (c.lastMessage?.content || "").toLowerCase()
      return name.includes(q) || title.includes(q) || last.includes(q)
    })
  }, [items, query])

  return (
    <div className="flex flex-col h-full border-r bg-background">
      <div className="p-4 border-b">
        <h2 className="text-lg font-semibold mb-3">Messages</h2>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search messages..."
            className="pl-10"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="p-4 text-sm text-muted-foreground">Loading…</div>
        ) : filtered.length === 0 ? (
          <div className="p-4 text-sm text-muted-foreground">No conversations yet.</div>
        ) : (
          filtered.map((conversation) => {
            const name = conversation.partner
              ? `${conversation.partner.firstName} ${conversation.partner.lastName}`.trim()
              : "User"
            const time = conversation.lastMessageAt ? new Date(conversation.lastMessageAt).toLocaleString() : ""
            const lastMessage = conversation.lastMessage?.content || ""
            return (
          <Link
            key={conversation.id}
            href={`/messages/${conversation.id}`}
            className={cn(
              "flex items-start gap-3 p-4 border-b hover:bg-muted/50 transition-colors",
              activeId === conversation.id && "bg-muted",
            )}
          >
            <Avatar className="h-10 w-10 shrink-0">
              <AvatarImage src="/placeholder.svg" />
              <AvatarFallback>{name.charAt(0)}</AvatarFallback>
            </Avatar>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2 mb-1">
                <p className="font-semibold text-sm truncate">{name}</p>
                <span className="text-xs text-muted-foreground shrink-0">{time}</span>
              </div>
              <p className="text-xs text-muted-foreground mb-1 truncate">{conversation.listingTitle}</p>
              <p className="text-sm text-muted-foreground line-clamp-1">{lastMessage}</p>
            </div>

            {(conversation.unread || 0) > 0 && (
              <Badge variant="default" className="shrink-0 h-5 min-w-5 flex items-center justify-center px-1.5">
                {conversation.unread}
              </Badge>
            )}
          </Link>
            )
          })
        )}
      </div>
    </div>
  )
}
