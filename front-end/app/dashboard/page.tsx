"use client"

import { useEffect, useMemo, useState } from "react"
import { useRole } from "@/contexts/role-context"
import { UserProfileCard } from "@/components/profile/user-profile-card"
import { RoleSwitcher } from "@/components/dashboard/role-switcher"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Home,
  MessageSquare,
  Eye,
  Heart,
  TrendingUp,
  Plus,
  ChevronRight,
  Trash2,
  ShoppingBag,
  MapPin,
} from "lucide-react"
import Link from "next/link"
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
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/contexts/auth-context"
import { favoritesApi, listingsApi, messagesApi, type Conversation, type FavoriteRow, type Listing } from "@/lib/api"

export default function DashboardPage() {
  const { toast } = useToast()
  const { currentRole } = useRole()
  const { user } = useAuth()

  const userProfile = useMemo(
    () => ({
      name: `${user?.firstName || "User"} ${user?.lastName || ""}`.trim(),
      email: user?.email || "",
      phone: user?.phone || "Not provided",
      location: "Hawassa City",
      joinedDate: "Recently",
      role: currentRole,
      verification: user?.isEmailVerified ? ("verified" as const) : ("pending" as const),
    }),
    [user, currentRole],
  )

  const [inquiries, setInquiries] = useState<Array<Conversation & { partnerName: string; unread: boolean }>>([])

  const [ownerProperties, setOwnerProperties] = useState<Listing[]>([])

  const [savedProperties, setSavedProperties] = useState<FavoriteRow[]>([])

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [propertyToDelete, setPropertyToDelete] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      if (!user) return
      try {
        const [mine, saved, convos] = await Promise.all([
          listingsApi.mine(),
          favoritesApi.list().catch(() => [] as FavoriteRow[]),
          messagesApi.conversations().catch(() => [] as Conversation[]),
        ])
        if (cancelled) return
        setOwnerProperties(Array.isArray(mine) ? mine : [])
        setSavedProperties(Array.isArray(saved) ? saved : [])
        setInquiries(
          (Array.isArray(convos) ? convos : []).map((conversation) => ({
            ...conversation,
            partnerName: conversation.lastMessage?.senderId || conversation.listingTitle || "Conversation",
            unread: false,
          })),
        )
      } catch {
        if (cancelled) return
        setOwnerProperties([])
        setSavedProperties([])
        setInquiries([])
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [user])

  const handleDeleteProperty = (propertyId: string) => {
    setPropertyToDelete(propertyId)
    setDeleteDialogOpen(true)
  }

  const confirmDeleteProperty = () => {
    if (propertyToDelete) {
      setOwnerProperties((prev) => prev.filter((prop) => prop.id !== propertyToDelete))
      toast({
        title: "Property deleted",
        description: "The property has been removed from your listings.",
        variant: "destructive",
      })
      setDeleteDialogOpen(false)
      setPropertyToDelete(null)
    }
  }

  const removeSavedProperty = (favoriteId: string) => {
    setSavedProperties((prev) => prev.filter((prop) => prop.favoriteId !== favoriteId))
    toast({
      title: "Removed",
      description: "Property removed from your saved list.",
    })
  }

  const ownerStats = {
    activeListings: ownerProperties.filter((p) => p.status === "approved").length,
    pendingListings: ownerProperties.filter((p) => p.status === "pending" || p.status === "pending_verification").length,
    totalViews: ownerProperties.length * 12,
    totalInquiries: inquiries.length,
  }

  const seekerStats = {
    savedProperties: savedProperties.length,
    viewedProperties: 24,
    inquiresSent: inquiries.length,
    favoriteAreas: ["Menaharia", "Piassa", "Haile Resort"],
  }

  return (
    <div className="space-y-8">
        <UserProfileCard profile={userProfile} />

        <RoleSwitcher />

        {currentRole === "owner" && (
          <>
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold tracking-tight">Owner Dashboard</h1>
                <p className="text-muted-foreground mt-1">Manage your property listings</p>
              </div>
              <Button asChild>
                <Link href="/dashboard/properties/new">
                  <Plus className="h-4 w-4 mr-2" />
                  List Property
                </Link>
              </Button>
            </div>

            {/* Owner Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Active Listings</CardTitle>
                  <Home className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{ownerStats.activeListings}</div>
                  <p className="text-xs text-primary mt-1">{ownerStats.pendingListings} pending admin approval</p>
                </CardContent>
              </Card>

              <Card className="hover:shadow-lg transition-shadow">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Total Views</CardTitle>
                  <Eye className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{ownerStats.totalViews.toLocaleString()}</div>
                  <p className="text-xs text-secondary mt-1 flex items-center gap-1">
                    <TrendingUp className="h-3 w-3" />
                    +12% from last month
                  </p>
                </CardContent>
              </Card>

              <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Inquiries</CardTitle>
                  <MessageSquare className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{ownerStats.totalInquiries}</div>
                  <p className="text-xs text-muted-foreground mt-1">From interested buyers</p>
                </CardContent>
              </Card>

              <Card className="hover:shadow-lg transition-shadow">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Saved by Users</CardTitle>
                  <Heart className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">87</div>
                  <p className="text-xs text-muted-foreground mt-1">Across all properties</p>
                </CardContent>
              </Card>
            </div>

            {/* Recent Inquiries */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Recent Inquiries</CardTitle>
                  <Button variant="ghost" size="sm" asChild>
                    <Link href="/dashboard/inquiries">
                      View All
                      <ChevronRight className="h-4 w-4 ml-1" />
                    </Link>
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {inquiries.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <MessageSquare className="h-12 w-12 mx-auto mb-3 opacity-30" />
                    <p>No inquiries yet</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {inquiries.map((inquiry) => (
                      <div
                        key={inquiry.id}
                        className={`flex items-start gap-4 p-4 border rounded-lg transition-all ${
                          inquiry.unread ? "bg-primary/5 border-primary/20 hover:bg-primary/10" : "hover:bg-muted/50"
                        }`}
                      >
                        <div className="bg-primary/10 text-primary w-10 h-10 rounded-full flex items-center justify-center font-semibold shrink-0">
                          {inquiry.name.charAt(0)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="font-semibold">{inquiry.partnerName}</p>
                            {inquiry.unread && (
                              <Badge variant="secondary" className="text-xs">
                                New
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground mb-1">{inquiry.listingTitle}</p>
                          <p className="text-sm line-clamp-1">{inquiry.lastMessage?.content || "No messages yet"}</p>
                          <p className="text-xs text-muted-foreground mt-2">
                            {inquiry.lastMessageAt ? new Date(inquiry.lastMessageAt).toLocaleString() : ""}
                          </p>
                        </div>
                        <div className="flex gap-2 shrink-0">
                          <Button size="sm" variant="outline" asChild className="bg-transparent">
                            <Link href={`/messages/${inquiry.id}`}>Open</Link>
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* My Properties */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>My Properties</CardTitle>
                <Button variant="outline" size="sm" asChild className="bg-transparent">
                  <Link href="/dashboard/properties">View All</Link>
                </Button>
              </CardHeader>
              <CardContent>
                {ownerProperties.length === 0 ? (
                  <div className="text-center py-8">
                    <Home className="h-12 w-12 mx-auto mb-3 opacity-30 text-muted-foreground" />
                    <p className="text-muted-foreground mb-4">You haven't listed any properties yet</p>
                    <Button asChild>
                      <Link href="/dashboard/properties/new">
                        <Plus className="h-4 w-4 mr-2" />
                        List Your First Property
                      </Link>
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {ownerProperties.map((property) => (
                      <div
                        key={property.id}
                        className="flex items-center gap-4 p-4 border rounded-lg hover:bg-muted/30 transition-colors group"
                      >
                        <div className="w-20 h-20 bg-muted rounded-lg shrink-0 flex items-center justify-center text-muted-foreground">
                          <Home className="h-8 w-8 opacity-40" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-semibold line-clamp-1">{property.title}</h3>
                            <Badge
                              variant={
                                property.status === "approved"
                                  ? "default"
                                  : property.status === "pending" || property.status === "pending_verification"
                                    ? "secondary"
                                    : "outline"
                              }
                            >
                              {property.status === "approved" ? "Active" : "Pending"}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground mb-2">{property.location?.subcity || property.location?.city || "Hawassa"}</p>
                          <div className="flex items-center gap-4 text-sm text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Eye className="h-4 w-4" />
                              views
                            </span>
                            <span className="flex items-center gap-1">
                              <MessageSquare className="h-4 w-4" />
                              inquiries
                            </span>
                          </div>
                        </div>
                        <div className="text-right shrink-0 space-y-2">
                          <div className="font-bold text-primary">ETB {Number(property.price || 0).toLocaleString()}</div>
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline" asChild className="bg-transparent">
                              <Link href={`/dashboard/properties/${property.id}`}>Manage</Link>
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive"
                              onClick={() => handleDeleteProperty(property.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}

        {currentRole === "seeker" && (
          <>
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold tracking-tight">Seeker Dashboard</h1>
                <p className="text-muted-foreground mt-1">Browse and manage your property interests</p>
              </div>
              <Button asChild>
                <Link href="/properties">
                  <ShoppingBag className="h-4 w-4 mr-2" />
                  Browse Properties
                </Link>
              </Button>
            </div>

            {/* Seeker Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card className="hover:shadow-lg transition-shadow">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Saved Properties</CardTitle>
                  <Heart className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{seekerStats.savedProperties}</div>
                  <p className="text-xs text-muted-foreground mt-1">In your collection</p>
                </CardContent>
              </Card>

              <Card className="hover:shadow-lg transition-shadow">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Viewed Properties</CardTitle>
                  <Eye className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{seekerStats.viewedProperties}</div>
                  <p className="text-xs text-secondary mt-1 flex items-center gap-1">
                    <TrendingUp className="h-3 w-3" />
                    +6 this week
                  </p>
                </CardContent>
              </Card>

              <Card className="hover:shadow-lg transition-shadow">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Inquiries Sent</CardTitle>
                  <MessageSquare className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{seekerStats.inquiresSent}</div>
                  <p className="text-xs text-muted-foreground mt-1">Active conversations</p>
                </CardContent>
              </Card>

              <Card className="hover:shadow-lg transition-shadow">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Favorite Areas</CardTitle>
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-sm font-bold">{seekerStats.favoriteAreas.length}</div>
                  <p className="text-xs text-muted-foreground mt-1">{seekerStats.favoriteAreas.join(", ")}</p>
                </CardContent>
              </Card>
            </div>

            {/* Saved Properties */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Saved Properties</CardTitle>
                <Button variant="outline" size="sm" asChild className="bg-transparent">
                  <Link href="/properties">Browse More</Link>
                </Button>
              </CardHeader>
              <CardContent>
                {savedProperties.length === 0 ? (
                  <div className="text-center py-8">
                    <Heart className="h-12 w-12 mx-auto mb-3 opacity-30 text-muted-foreground" />
                    <p className="text-muted-foreground mb-4">You haven't saved any properties yet</p>
                    <Button asChild>
                      <Link href="/properties">
                        <ShoppingBag className="h-4 w-4 mr-2" />
                        Start Browsing
                      </Link>
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {savedProperties.map((property) => (
                      <div
                        key={property.favoriteId}
                        className="flex items-center gap-4 p-4 border rounded-lg hover:bg-muted/30 transition-colors group"
                      >
                        <div className="w-20 h-20 bg-muted rounded-lg shrink-0 flex items-center justify-center text-muted-foreground">
                          <Home className="h-8 w-8 opacity-40" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold line-clamp-1 mb-1">{property.listing.title}</h3>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                            <MapPin className="h-4 w-4" />
                            {property.listing.location?.subcity || property.listing.location?.city || "Hawassa"}
                          </div>
                          <div className="grid grid-cols-3 gap-4 text-sm text-muted-foreground mb-2">
                            <span>
                              <strong className="text-foreground">{property.listing.residential?.bedrooms ?? 0}</strong> BR
                            </span>
                            <span>
                              <strong className="text-foreground">{property.listing.residential?.bathrooms ?? 0}</strong> BA
                            </span>
                            <span>Saved</span>
                          </div>
                        </div>
                        <div className="text-right shrink-0 space-y-2">
                          <div className="font-bold text-primary text-lg">ETB {Number(property.listing.price || 0).toLocaleString()}</div>
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline" asChild className="bg-transparent">
                              <Link href={`/properties/${property.listing.id}`}>View</Link>
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive"
                              onClick={() => removeSavedProperty(property.favoriteId)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}

        {/* Delete Confirmation Dialog */}
        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you sure?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone. This will permanently delete your property listing.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={confirmDeleteProperty}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
    </div>
  )
}
