"use client"

import { useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { messagesApi } from "@/lib/api"
import { useAuth } from "@/contexts/auth-context"

export function MessagesPageClient() {
  const params = useSearchParams()
  const router = useRouter()
  const { user } = useAuth()

  useEffect(() => {
    const listing = params.get("listing")
    const owner = params.get("owner")
    if (!listing || !owner) return
    if (!user) {
      router.replace("/login")
      return
    }
    let cancelled = false
    async function go() {
      try {
        const thread = await messagesApi.getOrCreateByListing(listing)
        if (cancelled) return
        router.replace(`/messages/${thread.conversation.id}`)
      } catch {
        // leave user on messages page
      }
    }
    go()
    return () => {
      cancelled = true
    }
  }, [params, router, user])

  return null
}

