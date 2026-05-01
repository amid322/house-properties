"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Search, MessageSquare, ArrowRight } from "lucide-react"
import { messagesApi, type Conversation, type PartnerProfile } from "@/lib/api"
import { useAuth } from "@/contexts/auth-context"

export default function InquiriesPage() {
  const { user } = useAuth()
  const [searchTerm, setSearchTerm] = useState("")
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [partners, setPartners] = useState<Record<string, PartnerProfile | null>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    let cancelled = false
    async function load() {
      if (!user) {
        setLoading(false)
        setConversations([])
        return
      }
      setLoading(true)
      setError("")
      try {
        const data = await messagesApi.conversations()
        const items = Array.isArray(data) ? data : []
        if (cancelled) return
        setConversations(items)

        const partnerEntries = await Promise.all(
          items.map(async (conversation) => {
            const otherUserId = user.id === conversation.buyerId ? conversation.ownerId : conversation.buyerId
            try {
              const partner = await messagesApi.partner(otherUserId, conversation.listingId)
              return [conversation.id, partner] as const
            } catch {
              return [conversation.id, null] as const
            }
          }),
        )

        if (cancelled) return
        setPartners(Object.fromEntries(partnerEntries))
      } catch (e) {
        if (cancelled) return
        setError(e instanceof Error ? e.message : "Failed to load conversations")
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [user])

  const filteredConversations = useMemo(() => {
    const query = searchTerm.trim().toLowerCase()
    if (!query) return conversations
    return conversations.filter((conversation) => {
      const partner = partners[conversation.id]
      const partnerName = partner ? `${partner.firstName} ${partner.lastName}`.toLowerCase() : ""
      const listingTitle = (conversation.listingTitle || "").toLowerCase()
      const lastMessage = (conversation.lastMessage?.content || "").toLowerCase()
      return partnerName.includes(query) || listingTitle.includes(query) || lastMessage.includes(query)
    })
  }, [conversations, partners, searchTerm])

  return (
    <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Inquiries</h1>
            <p className="text-muted-foreground mt-1">Messages from buyers and listing owners</p>
          </div>
          <Button asChild>
            <Link href="/messages">
              <MessageSquare className="h-4 w-4 mr-2" />
              Open inbox
            </Link>
          </Button>
        </div>

        <Card>
          <CardContent className="p-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                className="pl-10"
                placeholder="Search by person, property, or message"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        {error ? <div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</div> : null}

        {loading ? (
          <Card>
            <CardContent className="p-6 text-sm text-muted-foreground">Loading...</CardContent>
          </Card>
        ) : filteredConversations.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <MessageSquare className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-30" />
              <p className="text-muted-foreground text-lg">No inquiries found</p>
              <p className="text-sm text-muted-foreground mt-1">New inquiries will appear here once users start messaging your listings.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredConversations.map((conversation) => {
              const partner = partners[conversation.id]
              const partnerName = partner ? `${partner.firstName} ${partner.lastName}`.trim() : "Conversation"
              const initials = partnerName.charAt(0).toUpperCase() || "U"
              const lastMessage = conversation.lastMessage?.content || "No messages yet"
              const lastMessageAt = conversation.lastMessageAt ? new Date(conversation.lastMessageAt).toLocaleString() : ""

              return (
                <Card key={conversation.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4">
                      <Avatar className="h-12 w-12 shrink-0">
                        <AvatarImage src="/placeholder.svg" />
                        <AvatarFallback>{initials}</AvatarFallback>
                      </Avatar>

                      <div className="flex-1 min-w-0 space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <p className="font-semibold truncate">{partnerName}</p>
                              <Badge variant="secondary" className="text-xs">Message</Badge>
                            </div>
                            <p className="text-sm text-muted-foreground truncate">{conversation.listingTitle}</p>
                          </div>
                          <span className="text-sm text-muted-foreground shrink-0">{lastMessageAt}</span>
                        </div>

                        <p className="text-sm leading-relaxed line-clamp-2">{lastMessage}</p>

                        <div className="flex flex-wrap gap-2 pt-2">
                          <Button size="sm" asChild>
                            <Link href={`/messages/${conversation.id}`}>
                              Open thread
                              <ArrowRight className="h-4 w-4 ml-2" />
                            </Link>
                          </Button>
                          <Button size="sm" variant="outline" asChild className="bg-transparent">
                            <Link href={`/properties/${conversation.listingId}`}>View property</Link>
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
    </div>
  )
}
