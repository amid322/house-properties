"use client"

import { useEffect, useMemo, useState } from "react"
import { useAuth } from "@/contexts/auth-context"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { useRouter } from "next/navigation"

export function VerifyEmailClient({ token }: { token?: string }) {
  const { registerVerify } = useAuth()
  const router = useRouter()
  const [status, setStatus] = useState<"verifying" | "success" | "error">("verifying")
  const [error, setError] = useState<string | null>(null)

  const normalizedToken = useMemo(() => (token ? String(token) : ""), [token])

  useEffect(() => {
    let cancelled = false
    async function run() {
      if (!normalizedToken) {
        setStatus("error")
        setError("No verification token found.")
        return
      }
      try {
        await registerVerify(normalizedToken)
        if (cancelled) return
        setStatus("success")
      } catch (e) {
        if (cancelled) return
        setStatus("error")
        setError(e instanceof Error ? e.message : "Verification failed")
      }
    }
    run()
    return () => {
      cancelled = true
    }
  }, [normalizedToken, registerVerify])

  if (status === "verifying") {
    return (
      <div className="rounded-lg border bg-card p-6 text-center">
        <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        <p className="text-sm text-muted-foreground">Verifying your email…</p>
      </div>
    )
  }

  if (status === "error") {
    return (
      <div className="rounded-lg border bg-card p-6 text-center space-y-4">
        <div>
          <h2 className="text-lg font-semibold">Verification failed</h2>
          <p className="mt-1 text-sm text-muted-foreground">{error}</p>
        </div>
        <div className="flex gap-2 justify-center">
          <Button asChild>
            <Link href="/register">Try again</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/login">Log in</Link>
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-lg border bg-card p-6 text-center space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Email verified</h2>
        <p className="mt-1 text-sm text-muted-foreground">Your account has been created successfully.</p>
      </div>
      <div className="flex gap-2 justify-center">
        <Button onClick={() => router.push("/verify-phone")}>Next: Verify Phone Number</Button>
        <Button variant="outline" asChild>
          <Link href="/">Skip for now</Link>
        </Button>
      </div>
    </div>
  )
}

