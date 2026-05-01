"use client"

import { useEffect, useMemo, useState } from "react"
import { AdminLayout } from "@/components/admin/admin-layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Search, Lock, Unlock } from "lucide-react"
import { adminApi, type AdminUser } from "@/lib/api"

export default function AdminUsersPage() {
  const [items, setItems] = useState<AdminUser[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState("")

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError(null)
      try {
        const res = await adminApi.users({ page: 1, limit: 50, search: search || undefined })
        if (!cancelled) setItems(res.users || [])
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load users")
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [search])

  const rows = useMemo(() => items, [items])

  async function toggleSuspend(u: AdminUser) {
    try {
      if (u.isSuspended) {
        await adminApi.unsuspendUser(u.id)
        setItems((prev) => prev.map((x) => (x.id === u.id ? { ...x, isSuspended: false } : x)))
      } else {
        await adminApi.suspendUser(u.id)
        setItems((prev) => prev.map((x) => (x.id === u.id ? { ...x, isSuspended: true } : x)))
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Action failed")
    }
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Users Management</h1>
          <p className="text-muted-foreground mt-1">Manage user accounts and permissions</p>
        </div>

        {/* Search */}
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search users..."
            className="pl-10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {error ? (
          <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm">{error}</div>
        ) : null}

        {/* Users Table */}
        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Properties</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-muted-foreground">
                    Loading…
                  </TableCell>
                </TableRow>
              ) : rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-muted-foreground">
                    No users found.
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((user) => {
                  const name = `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.email
                  const status = user.isSuspended ? "blocked" : "active"
                  const joined = user.createdAt ? new Date(user.createdAt).toLocaleDateString() : "-"
                  const role = user.isAdmin ? "admin" : "user"
                  return (
                <TableRow key={user.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src="/placeholder.svg" />
                        <AvatarFallback>{name.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <span className="font-medium">{name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{user.email}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{role}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={status === "active" ? "default" : "destructive"}>{status}</Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{joined}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant={status === "active" ? "outline" : "default"}
                      className={status === "active" ? "bg-transparent" : ""}
                      onClick={() => toggleSuspend(user)}
                    >
                      {status === "active" ? (
                        <>
                          <Lock className="h-4 w-4 mr-2" />
                          Block
                        </>
                      ) : (
                        <>
                          <Unlock className="h-4 w-4 mr-2" />
                          Unblock
                        </>
                      )}
                    </Button>
                  </TableCell>
                </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </AdminLayout>
  )
}
