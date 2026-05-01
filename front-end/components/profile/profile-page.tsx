"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useAuth } from "@/contexts/auth-context"
import { authApi, apiFetch, type Listing } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { LayoutDashboard, MessageSquare, Bell, Phone, Edit2, Save, X, User, Home } from "lucide-react"

export function ProfilePage() {
  const { user, logout, refreshUser, updateProfile } = useAuth()
  const [tab, setTab] = useState<"overview" | "edit" | "listings" | "phone">("overview")
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [phone, setPhone] = useState("")
  const [code, setCode] = useState("")
  const [showCodeInput, setShowCodeInput] = useState(false)
  const [stats, setStats] = useState({ unread: 0, listings: 0 })
  const [listings, setListings] = useState<Listing[]>([])
  const [loadingListings, setLoadingListings] = useState(false)
  const [savingProfile, setSavingProfile] = useState(false)
  const [phoneLoading, setPhoneLoading] = useState(false)
  const [cooldown, setCooldown] = useState(0)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  useEffect(() => {
    setFirstName(user?.firstName || "")
    setLastName(user?.lastName || "")
    setPhone(user?.phone || "")
  }, [user])

  useEffect(() => {
    if (!user) return
    Promise.all([apiFetch<{ unreadCount: number }>("/notifications/unread-count"), apiFetch<Listing[]>("/listings/mine")])
      .then(([unread, mine]) => {
        const mineList = Array.isArray(mine) ? mine : []
        setStats({ unread: unread?.unreadCount ?? 0, listings: mineList.length })
      })
      .catch(() => setStats({ unread: 0, listings: 0 }))
  }, [user])

  useEffect(() => {
    if (tab !== "listings" || !user) return
    setLoadingListings(true)
    apiFetch<Listing[]>("/listings/mine")
      .then((mine) => setListings(Array.isArray(mine) ? mine : []))
      .catch(() => setListings([]))
      .finally(() => setLoadingListings(false))
  }, [tab, user])

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = window.setInterval(() => {
      setCooldown((current) => {
        if (current <= 1) {
          window.clearInterval(timer)
          return 0
        }
        return current - 1
      })
    }, 1000)
    return () => window.clearInterval(timer)
  }, [cooldown])

  if (!user) {
    return (
      <div className="rounded-lg border bg-card p-6 text-center">
        <p className="text-sm text-muted-foreground">Please sign in to view your profile.</p>
        <Button className="mt-4" asChild>
          <Link href="/login">Log in</Link>
        </Button>
      </div>
    )
  }

  const initials = `${user.firstName?.[0] || ""}${user.lastName?.[0] || ""}`.toUpperCase() || user.email?.[0]?.toUpperCase() || "U"

  async function handleSaveProfile(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError("")
    setMessage("")
    setSavingProfile(true)
    try {
      await updateProfile({ firstName, lastName })
      await refreshUser()
      setMessage("Profile updated successfully.")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update profile")
    } finally {
      setSavingProfile(false)
    }
  }

  async function handleSendCode() {
    setError("")
    setMessage("")
    setPhoneLoading(true)
    try {
      await authApi.phoneInitiate(phone)
      setShowCodeInput(true)
      setMessage("Verification code sent.")
      setCooldown(60)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send code")
    } finally {
      setPhoneLoading(false)
    }
  }

  async function handleVerifyCode() {
    setError("")
    setMessage("")
    setPhoneLoading(true)
    try {
      await authApi.phoneConfirm(code)
      await refreshUser()
      setShowCodeInput(false)
      setCode("")
      setMessage("Phone verified successfully.")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to verify code")
    } finally {
      setPhoneLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">My Profile</h1>
        <p className="text-muted-foreground">Manage your account, listings, and verification settings.</p>
      </div>

      {message ? <div className="rounded-md border border-primary/30 bg-primary/10 px-4 py-3 text-sm">{message}</div> : null}
      {error ? <div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</div> : null}

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <Card className="h-fit">
          <CardContent className="p-6 space-y-6">
            <div className="flex items-center gap-4">
              <Avatar className="h-16 w-16">
                <AvatarFallback className="text-lg">{initials}</AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="font-semibold truncate">{user.firstName} {user.lastName}</p>
                <p className="text-sm text-muted-foreground truncate">{user.email}</p>
              </div>
            </div>

            <div className="space-y-2">
              <Button variant={tab === "overview" ? "default" : "outline"} className="w-full justify-start" onClick={() => setTab("overview")}>
                <LayoutDashboard className="mr-2 h-4 w-4" />
                Overview
              </Button>
              <Button variant={tab === "edit" ? "default" : "outline"} className="w-full justify-start" onClick={() => setTab("edit")}>
                <Edit2 className="mr-2 h-4 w-4" />
                Edit profile
              </Button>
              <Button variant={tab === "listings" ? "default" : "outline"} className="w-full justify-start" onClick={() => setTab("listings")}>
                <Home className="mr-2 h-4 w-4" />
                My listings
              </Button>
              <Button variant={tab === "phone" ? "default" : "outline"} className="w-full justify-start" onClick={() => setTab("phone")}>
                <Phone className="mr-2 h-4 w-4" />
                Phone & security
              </Button>
            </div>

            <Button variant="outline" className="w-full" onClick={logout}>
              Sign out
            </Button>
          </CardContent>
        </Card>

        <div className="space-y-6">
          {tab === "overview" ? (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <Card>
                  <CardContent className="p-5">
                    <p className="text-sm text-muted-foreground">My listings</p>
                    <p className="mt-2 text-3xl font-bold">{stats.listings}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-5">
                    <p className="text-sm text-muted-foreground">Unread alerts</p>
                    <p className="mt-2 text-3xl font-bold">{stats.unread}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-5">
                    <p className="text-sm text-muted-foreground">Messages</p>
                    <Button variant="link" className="mt-2 h-auto p-0" asChild>
                      <Link href="/messages">
                        Open inbox
                        <MessageSquare className="ml-2 h-4 w-4" />
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Quick actions</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-3">
                  <Button asChild>
                    <Link href="/dashboard/properties/new">List property</Link>
                  </Button>
                  <Button variant="outline" asChild>
                    <Link href="/dashboard/properties">Manage properties</Link>
                  </Button>
                  <Button variant="outline" asChild>
                    <Link href="/notifications">
                      <Bell className="mr-2 h-4 w-4" />
                      Notifications
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            </>
          ) : null}

          {tab === "edit" ? (
            <Card>
              <CardHeader>
                <CardTitle>Edit profile</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSaveProfile} className="space-y-4 max-w-md">
                  <div className="grid gap-2">
                    <label className="text-sm font-medium">First name</label>
                    <Input value={firstName} onChange={(e) => setFirstName(e.target.value)} />
                  </div>
                  <div className="grid gap-2">
                    <label className="text-sm font-medium">Last name</label>
                    <Input value={lastName} onChange={(e) => setLastName(e.target.value)} />
                  </div>
                  <div className="grid gap-2">
                    <label className="text-sm font-medium">Email</label>
                    <Input value={user.email} readOnly disabled />
                  </div>
                  <div className="flex gap-3">
                    <Button type="submit" disabled={savingProfile}>
                      <Save className="mr-2 h-4 w-4" />
                      {savingProfile ? "Saving..." : "Save changes"}
                    </Button>
                    <Button type="button" variant="outline" onClick={() => {
                      setFirstName(user.firstName || "")
                      setLastName(user.lastName || "")
                    }}>
                      <X className="mr-2 h-4 w-4" />
                      Reset
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          ) : null}

          {tab === "listings" ? (
            <Card>
              <CardHeader>
                <CardTitle>My listings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {loadingListings ? <p className="text-sm text-muted-foreground">Loading...</p> : null}
                {!loadingListings && listings.length === 0 ? <p className="text-sm text-muted-foreground">You have no listings yet.</p> : null}
                <div className="space-y-3">
                  {listings.map((listing) => (
                    <div key={listing.id} className="flex items-center justify-between gap-3 rounded-lg border p-4">
                      <div>
                        <p className="font-medium">{listing.title}</p>
                        <p className="text-sm text-muted-foreground">ETB {Number(listing.price || 0).toLocaleString()} · {listing.status}</p>
                      </div>
                      <Badge variant="secondary">{listing.category}</Badge>
                    </div>
                  ))}
                </div>
                <div>
                  <Button asChild variant="outline">
                    <Link href="/dashboard/properties">Open property manager</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : null}

          {tab === "phone" ? (
            <Card>
              <CardHeader>
                <CardTitle>Phone & security</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 max-w-md">
                {user.isPhoneVerified ? (
                  <div className="rounded-lg border p-4">
                    <p className="font-medium">Phone verified</p>
                    <p className="text-sm text-muted-foreground">{user.phone}</p>
                  </div>
                ) : (
                  <>
                    <div className="grid gap-2">
                      <label className="text-sm font-medium">Phone number</label>
                      <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+251912345678" />
                    </div>
                    {!showCodeInput ? (
                      <Button onClick={handleSendCode} disabled={phoneLoading || !phone}>
                        {phoneLoading ? "Sending..." : "Send verification code"}
                      </Button>
                    ) : (
                      <>
                        <div className="grid gap-2">
                          <label className="text-sm font-medium">Verification code</label>
                          <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Enter code" />
                        </div>
                        <div className="flex gap-3">
                          <Button onClick={handleVerifyCode} disabled={phoneLoading || !code}>
                            {phoneLoading ? "Verifying..." : "Verify"}
                          </Button>
                          <Button type="button" variant="outline" disabled={cooldown > 0} onClick={handleSendCode}>
                            {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
                          </Button>
                        </div>
                      </>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  )
}

export default ProfilePage
