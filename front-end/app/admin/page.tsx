"use client"

import { useEffect, useMemo, useState } from "react"
import { AdminLayout } from "@/components/admin/admin-layout"
import { UserProfileCard } from "@/components/profile/user-profile-card"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Home,
  Users,
  DollarSign,
  TrendingUp,
  AlertTriangle,
  ChevronRight,
  CheckCircle,
  XCircle,
  Clock,
} from "lucide-react"
import Link from "next/link"
import { useToast } from "@/hooks/use-toast"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { adminApi, type AdminAnalytics, type Listing } from "@/lib/api"
import { useAuth } from "@/contexts/auth-context"

export default function AdminDashboardPage() {
  const { toast } = useToast()
  const [actionDialogOpen, setActionDialogOpen] = useState(false)
  const [actionData, setActionData] = useState<{ type: "approve" | "reject"; id: string; title: string } | null>(null)
  const { user } = useAuth()
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null)
  const [pendingListings, setPendingListings] = useState<Listing[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const adminProfile = useMemo(() => {
    const name = user ? `${user.firstName} ${user.lastName}`.trim() : "Admin"
    return {
      name,
      email: user?.email || "",
      phone: user?.phone || "",
      location: "Hawassa",
      joinedDate: "",
      role: "admin",
      verification: "verified" as const,
    }
  }, [user])

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError(null)
      try {
        const [a, l] = await Promise.all([
          adminApi.analytics(),
          adminApi.listings({ status: "pending", page: 1, limit: 10 }),
        ])
        if (cancelled) return
        setAnalytics(a)
        setPendingListings((l.listings || []) as any)
      } catch (e) {
        if (cancelled) return
        setError(e instanceof Error ? e.message : "Failed to load admin data")
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [])

  const handlePropertyAction = (type: "approve" | "reject", id: number, title: string) => {
    setActionData({ type, id: String(id), title })
    setActionDialogOpen(true)
  }

  const confirmPropertyAction = async () => {
    if (actionData) {
      try {
        if (actionData.type === "approve") await adminApi.approveListing(actionData.id)
        else await adminApi.rejectListing(actionData.id)
        setPendingListings((prev) => prev.filter((x) => x.id !== actionData.id))
        toast({
          title: actionData.type === "approve" ? "Property approved" : "Property rejected",
          description: `${actionData.title} has been ${actionData.type === "approve" ? "approved" : "rejected"}.`,
        })
      } finally {
        setActionDialogOpen(false)
        setActionData(null)
      }
    }
  }

  const stats = useMemo(() => {
    return {
      totalProperties: analytics?.listings.total ?? 0,
      pendingProperties: analytics?.listings.pending ?? 0,
      totalUsers: analytics?.users.total ?? 0,
      totalTransactions: analytics?.payments.total ?? 0,
      pendingReports: analytics?.complaints.open ?? 0,
    }
  }, [analytics])

  return (
    <AdminLayout>
      <div className="space-y-8">
        <UserProfileCard profile={adminProfile} />

        <div>
          <h1 className="text-3xl font-bold tracking-tight">Admin Dashboard</h1>
          <p className="text-muted-foreground mt-1">Platform overview and property verification management</p>
        </div>

        {/* Stats Grid - Now clickable for navigation */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card
            className="hover:shadow-lg transition-shadow cursor-pointer"
            onClick={() => (window.location.href = "/admin/properties")}
          >
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Properties</CardTitle>
              <Home className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalProperties}</div>
              <p className="text-xs text-primary mt-1 flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {stats.pendingProperties} pending verification
              </p>
            </CardContent>
          </Card>

          <Card
            className="hover:shadow-lg transition-shadow cursor-pointer"
            onClick={() => (window.location.href = "/admin/users")}
          >
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Users</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalUsers.toLocaleString()}</div>
              <p className="text-xs text-secondary mt-1 flex items-center gap-1">
                <TrendingUp className="h-3 w-3" />
                +123 this month
              </p>
            </CardContent>
          </Card>

          <Card
            className="hover:shadow-lg transition-shadow cursor-pointer"
            onClick={() => (window.location.href = "/admin/transactions")}
          >
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Transactions</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalTransactions}</div>
              <p className="text-xs text-secondary mt-1 flex items-center gap-1">
                <TrendingUp className="h-3 w-3" />
                +12 this month
              </p>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow border-destructive/20">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Pending Reports</CardTitle>
              <AlertTriangle className="h-4 w-4 text-destructive" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-destructive">{stats.pendingReports}</div>
              <p className="text-xs text-destructive mt-1">Requires attention</p>
            </CardContent>
          </Card>
        </div>

        {/* Recent Activity - Now with interactive approval/rejection */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Pending Property Verification</CardTitle>
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/admin/properties">
                    View All
                    <ChevronRight className="h-4 w-4 ml-1" />
                  </Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {loading ? (
                  <div className="text-sm text-muted-foreground">Loading…</div>
                ) : error ? (
                  <div className="text-sm text-destructive">{error}</div>
                ) : pendingListings.length === 0 ? (
                  <div className="text-center py-6 text-muted-foreground">
                    <CheckCircle className="h-12 w-12 mx-auto mb-2 opacity-30" />
                    <p>All properties verified!</p>
                  </div>
                ) : (
                  <>
                    {pendingListings.map((property) => (
                        <div
                          key={property.id}
                          className="flex items-center justify-between py-3 border-b last:border-0 group"
                        >
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <p className="font-semibold text-sm">{property.title}</p>
                              <Badge variant="secondary" className="text-xs">
                                Pending
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground">Owner: {property.owner}</p>
                            <p className="text-xs text-muted-foreground">
                              {property.images?.length || 0} images •{" "}
                              {property.createdAt ? new Date(property.createdAt).toLocaleString() : ""}
                            </p>
                          </div>
                          <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Button
                              size="sm"
                              variant="outline"
                              className="bg-transparent text-secondary hover:text-secondary"
                              onClick={() => handlePropertyAction("approve", property.id as any, property.title)}
                            >
                              <CheckCircle className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="bg-transparent text-destructive hover:text-destructive"
                              onClick={() => handlePropertyAction("reject", property.id as any, property.title)}
                            >
                              <XCircle className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                  </>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Recent Reports</CardTitle>
                <Button variant="ghost" size="sm">
                  View All
                  <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="text-sm text-muted-foreground">
                  Reports are backed by backend complaints. We’ll wire this page to `/api/admin/complaints` next.
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Action Confirmation Dialog */}
        <AlertDialog open={actionDialogOpen} onOpenChange={setActionDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {actionData?.type === "approve" ? "Approve property?" : "Reject property?"}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {actionData?.type === "approve"
                  ? `This will make "${actionData.title}" visible to all seekers on the platform. Property will move from private to public.`
                  : `This will reject "${actionData?.title}" and the owner will be notified. The property will remain private.`}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={confirmPropertyAction}
                className={
                  actionData?.type === "reject"
                    ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    : ""
                }
              >
                {actionData?.type === "approve" ? "Approve" : "Reject"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </AdminLayout>
  )
}
