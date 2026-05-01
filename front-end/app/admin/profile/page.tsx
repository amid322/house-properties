"use client"

import { useEffect, useMemo, useState } from "react"
import { AdminLayout } from "@/components/admin/admin-layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Search, Check, X, Eye, Clock } from "lucide-react"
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
import { adminApi, type Listing } from "@/lib/api"

export default function AdminPropertiesPage() {
  const { toast } = useToast()
  const [actionDialogOpen, setActionDialogOpen] = useState(false)
  const [actionData, setActionData] = useState<{ type: "approve" | "reject"; id: string; title: string } | null>(null)
  const [filterStatus, setFilterStatus] = useState("all")
  const [search, setSearch] = useState("")
  const [items, setItems] = useState<Listing[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError(null)
      try {
        const res = await adminApi.listings({
          page: 1,
          limit: 50,
          status: filterStatus === "all" ? undefined : filterStatus,
          search: search || undefined,
        })
        if (!cancelled) setItems(res.listings || [])
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load listings")
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [filterStatus, search])

  const handlePropertyAction = (type: "approve" | "reject", id: string, title: string) => {
    setActionData({ type, id, title })
    setActionDialogOpen(true)
  }

  const confirmPropertyAction = async () => {
    if (actionData) {
      if (actionData.type === "approve") await adminApi.approveListing(actionData.id)
      else await adminApi.rejectListing(actionData.id)
      setItems((prev) =>
        prev.map((x) =>
          x.id === actionData.id ? { ...x, status: actionData.type === "approve" ? "approved" : "rejected" } : x,
        ),
      )
      toast({
        title: actionData.type === "approve" ? "Property approved" : "Property rejected",
        description: `${actionData.title} has been ${actionData.type === "approve" ? "approved and is now visible to all seekers" : "rejected"}.`,
        variant: actionData.type === "approve" ? "default" : "destructive",
      })
      setActionDialogOpen(false)
      setActionData(null)
    }
  }

  const stats = useMemo(() => {
    return {
      total: items.length,
      pending: items.filter((p) => p.status === "pending").length,
      approved: items.filter((p) => p.status === "approved").length,
      rejected: items.filter((p) => p.status === "rejected").length,
    }
  }, [items])

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Properties Management</h1>
          <p className="text-muted-foreground mt-1">Review and verify all property listings before they go public</p>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-card border rounded-lg p-4">
            <p className="text-sm text-muted-foreground">Total</p>
            <p className="text-2xl font-bold">{stats.total}</p>
          </div>
          <div className="bg-card border rounded-lg p-4">
            <p className="text-sm text-muted-foreground flex items-center gap-1">
              <Clock className="h-4 w-4" />
              Pending
            </p>
            <p className="text-2xl font-bold text-secondary">{stats.pending}</p>
          </div>
          <div className="bg-card border rounded-lg p-4">
            <p className="text-sm text-muted-foreground">Approved</p>
            <p className="text-2xl font-bold text-primary">{stats.approved}</p>
          </div>
          <div className="bg-card border rounded-lg p-4">
            <p className="text-sm text-muted-foreground">Rejected</p>
            <p className="text-2xl font-bold text-destructive">{stats.rejected}</p>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search properties..."
              className="pl-10"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-full sm:w-[180px]">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Properties Table */}
        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Property</TableHead>
                <TableHead>Owner</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Verified</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {error ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-destructive">
                    {error}
                  </TableCell>
                </TableRow>
              ) : loading ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-muted-foreground">
                    Loading…
                  </TableCell>
                </TableRow>
              ) : items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-muted-foreground">
                    No listings found.
                  </TableCell>
                </TableRow>
              ) : (
                items.map((property) => (
                <TableRow key={property.id} className="hover:bg-muted/50">
                  <TableCell className="font-medium">{property.title}</TableCell>
                  <TableCell>{property.ownerId}</TableCell>
                  <TableCell>{property.location?.subcity || property.location?.city || "-"}</TableCell>
                  <TableCell>{Number(property.price || 0).toLocaleString()} ETB</TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        property.status === "approved"
                          ? "default"
                          : property.status === "pending"
                            ? "secondary"
                            : "destructive"
                      }
                    >
                      {property.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={property.status === "approved" ? "default" : "outline"}>
                      {property.status === "approved" ? "Verified" : "Not Verified"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {property.createdAt ? new Date(property.createdAt).toLocaleDateString() : "-"}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button size="icon" variant="ghost" asChild>
                        <Link href={`/admin/properties/${property.id}`}>
                          <Eye className="h-4 w-4" />
                        </Link>
                      </Button>
                      {property.status === "pending" && (
                        <>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="text-secondary hover:text-secondary"
                            onClick={() => handlePropertyAction("approve", String(property.id), property.title)}
                            title="Approve property"
                          >
                            <Check className="h-4 w-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="text-destructive hover:text-destructive"
                            onClick={() => handlePropertyAction("reject", String(property.id), property.title)}
                            title="Reject property"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
              )}
            </TableBody>
          </Table>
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
                  ? `"${actionData.title}" will be published to the public marketplace and visible to all seekers searching for properties.`
                  : `"${actionData?.title}" will be rejected. The owner will be notified and can make corrections before resubmitting.`}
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
                {actionData?.type === "approve" ? "Approve & Publish" : "Reject"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </AdminLayout>
  )
}
