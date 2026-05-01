"use client"

import { useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { paymentsApi, type PaymentVerifyResponse } from "@/lib/api"
import { Button } from "@/components/ui/button"
import Link from "next/link"

export default function PaymentResultPage() {
  const sp = useSearchParams()
  const txRef = sp.get("tx_ref") || ""
  const [state, setState] = useState<"verifying" | "success" | "failed">("verifying")
  const [data, setData] = useState<PaymentVerifyResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    async function run() {
      if (!txRef) {
        setState("failed")
        setError("Missing tx_ref")
        return
      }
      try {
        const res = await paymentsApi.verify(txRef)
        if (cancelled) return
        setData(res)
        setState(res.status === "success" ? "success" : "failed")
      } catch (e) {
        if (cancelled) return
        setState("failed")
        setError(e instanceof Error ? e.message : "Verification failed")
      }
    }
    run()
    return () => {
      cancelled = true
    }
  }, [txRef])

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        <div className="container py-12 max-w-2xl">
          <h1 className="text-3xl font-bold tracking-tight mb-4">Payment Result</h1>
          {state === "verifying" ? (
            <p className="text-muted-foreground">Verifying payment…</p>
          ) : state === "success" ? (
            <div className="rounded-lg border bg-card p-6 space-y-3">
              <p className="font-medium text-primary">Payment successful.</p>
              <div className="text-sm text-muted-foreground">
                Mode: <span className="font-medium text-foreground">{data?.mode}</span> • Amount:{" "}
                <span className="font-medium text-foreground">{Number(data?.amount || 0).toLocaleString()} ETB</span>
              </div>
              <div className="flex gap-2 pt-2">
                <Button asChild>
                  <Link href="/dashboard/payments">View history</Link>
                </Button>
                <Button variant="outline" className="bg-transparent" asChild>
                  <Link href="/properties">Browse properties</Link>
                </Button>
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-6 space-y-3">
              <p className="font-medium text-destructive">Payment failed.</p>
              <p className="text-sm text-muted-foreground">{error || "Unknown error"}</p>
              <div className="flex gap-2 pt-2">
                <Button variant="outline" className="bg-transparent" asChild>
                  <Link href="/dashboard/payments">Open history</Link>
                </Button>
                <Button asChild>
                  <Link href="/properties">Back to properties</Link>
                </Button>
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  )
}

