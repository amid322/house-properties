"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { authApi } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent } from "@/components/ui/card"

export function VerifyPhoneForm() {
  const { user } = useAuth()
  const router = useRouter()
  const [phone, setPhone] = useState("")
  const [code, setCode] = useState("")
  const [step, setStep] = useState<"phone" | "code">("phone")
  const [loading, setLoading] = useState(false)
  const [cooldown, setCooldown] = useState(0)
  const [error, setError] = useState<string | null>(null)

  const startCooldown = () => {
    setCooldown(60)
    const timer = window.setInterval(() => {
      setCooldown((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer)
          return 0
        }
        return prev - 1
      })
    }, 1000)
  }

  const handleSendCode = async () => {
    if (!phone) return
    setError(null)
    setLoading(true)
    try {
      await authApi.phoneInitiate(phone)
      setStep("code")
      startCooldown()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send code")
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyCode = async () => {
    if (!code) return
    setError(null)
    setLoading(true)
    try {
      await authApi.phoneConfirm(code)
      router.push("/")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification failed")
    } finally {
      setLoading(false)
    }
  }

  if (!user) {
    return (
      <Card>
        <CardContent className="pt-6 text-center space-y-4">
          <p className="text-muted-foreground">Please log in first.</p>
          <Button asChild>
            <Link href="/login">Go to Login</Link>
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardContent className="pt-6 space-y-4">
        <div>
          <h2 className="text-xl font-semibold">Verify Your Phone</h2>
          <p className="text-sm text-muted-foreground">Add your phone number to unlock all features</p>
        </div>

        {error ? (
          <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </div>
        ) : null}

        {step === "phone" ? (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number</Label>
              <Input
                id="phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+251912345678"
                autoFocus
              />
              <p className="text-xs text-muted-foreground">Format: +251XXXXXXXXX</p>
            </div>
            <Button onClick={handleSendCode} disabled={loading || !phone} className="w-full">
              {loading ? "Sending..." : "Send Code"}
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Code sent to <span className="font-medium text-foreground">{phone}</span>
            </p>
            <Input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              className="text-center text-2xl font-mono tracking-widest"
              placeholder="HH123456"
              maxLength={8}
              autoFocus
            />
            <Button onClick={handleVerifyCode} disabled={loading || !code} className="w-full">
              {loading ? "Verifying..." : "Verify & Continue"}
            </Button>
            <button
              type="button"
              onClick={handleSendCode}
              disabled={cooldown > 0 || loading}
              className="w-full text-sm text-primary disabled:opacity-50"
            >
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend Code"}
            </button>
          </div>
        )}

        <div className="pt-4 border-t space-y-2">
          <Button asChild variant="outline" className="w-full">
            <Link href="/">Skip for Now</Link>
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            You can verify later from your profile. Required for posting listings.
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
