"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { Eye, EyeOff } from "lucide-react"
import { useAuth } from "@/contexts/auth-context"
import { useRouter, useSearchParams } from "next/navigation"
import { authApi } from "@/lib/api"

export function LoginForm() {
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showForgotPassword, setShowForgotPassword] = useState(false)
  const [resetLoading, setResetLoading] = useState(false)
  const [resetMessage, setResetMessage] = useState<string | null>(null)
  const { login } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const form = new FormData(e.currentTarget)
      const email = String(form.get("email") || "").trim()
      const password = String(form.get("password") || "")
      const user = await login(email, password)
      const next = searchParams.get("next")
      const safeNext = next && next.startsWith("/") ? next : null
      router.push(safeNext || (user.isAdmin ? "/admin" : "/"))
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed")
    } finally {
      setLoading(false)
    }
  }

  const handleForgotPassword = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)
    setResetMessage(null)
    setResetLoading(true)
    try {
      const form = new FormData(e.currentTarget)
      const email = String(form.get("resetEmail") || "").trim()
      if (!email) throw new Error("Please enter your email")
      const data = await authApi.forgotPassword(email)
      setResetMessage(data.message || "Password reset email sent! Check your inbox.")
      window.setTimeout(() => {
        setShowForgotPassword(false)
        setResetMessage(null)
      }, 3000)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send reset email")
    } finally {
      setResetLoading(false)
    }
  }

  if (showForgotPassword) {
    return (
      <Card>
        <form onSubmit={handleForgotPassword}>
          <CardContent className="pt-6 space-y-4">
            <button
              type="button"
              onClick={() => setShowForgotPassword(false)}
              className="text-sm text-muted-foreground hover:text-foreground"
            >
              ← Back to Login
            </button>
            <div>
              <h2 className="text-2xl font-bold tracking-tight">Reset Password</h2>
              <p className="text-sm text-muted-foreground">Enter your email and we'll send you a reset link</p>
            </div>
            {resetMessage ? (
              <div className="rounded-md border border-primary/30 bg-primary/10 px-3 py-2 text-sm">{resetMessage}</div>
            ) : null}
            {error ? (
              <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </div>
            ) : null}
            <div className="space-y-2">
              <Label htmlFor="resetEmail">Email Address</Label>
              <Input id="resetEmail" name="resetEmail" type="email" placeholder="you@example.com" required />
            </div>
          </CardContent>
          <CardFooter>
            <Button type="submit" className="w-full" disabled={resetLoading}>
              {resetLoading ? "Sending..." : "Send Reset Link"}
            </Button>
          </CardFooter>
        </form>
      </Card>
    )
  }

  return (
    <Card>
      <form onSubmit={handleSubmit}>
        <CardContent className="pt-6 space-y-4">
          {error ? (
            <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </div>
          ) : null}
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" placeholder="you@example.com" required />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                required
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <Eye className="h-4 w-4 text-muted-foreground" />
                )}
              </Button>
            </div>
          </div>
          <div className="text-right">
            <button
              type="button"
              onClick={() => {
                setError(null)
                setShowForgotPassword(true)
              }}
              className="text-sm text-primary hover:underline"
            >
              Forgot password?
            </button>
          </div>
        </CardContent>

        <CardFooter>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Logging in..." : "Log In"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  )
}
