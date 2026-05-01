"use client"

import { useEffect, useState } from "react"
import { paymentsApi, type PaymentHistoryRow } from "@/lib/api"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

export default function PaymentsPage() {
  const [items, setItems] = useState<PaymentHistoryRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError(null)
      try {
        const data = await paymentsApi.history()
        if (!cancelled) setItems(data || [])
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load payments")
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Payments</h1>
          <p className="text-muted-foreground mt-1">Your recent payment history</p>
        </div>

        {error ? (
          <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm">{error}</div>
        ) : null}

        <Card>
          <CardHeader>
            <CardTitle>History</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-sm text-muted-foreground">Loading…</div>
            ) : items.length === 0 ? (
              <div className="text-sm text-muted-foreground">No payments yet.</div>
            ) : (
              <div className="space-y-3">
                {items.map((p) => (
                  <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 border-b py-3 last:border-0">
                    <div className="min-w-0">
                      <div className="font-medium truncate">{p.txRef}</div>
                      <div className="text-xs text-muted-foreground">
                        {p.createdAt ? new Date(p.createdAt).toLocaleString() : ""}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{p.mode}</Badge>
                      <Badge variant={p.status === "success" ? "default" : p.status === "pending" ? "secondary" : "destructive"}>
                        {p.status}
                      </Badge>
                      <div className="font-semibold">{Number(p.amount || 0).toLocaleString()} ETB</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
    </div>
  )
}

