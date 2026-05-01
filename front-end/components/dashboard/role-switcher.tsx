"use client"
import { useRole } from "@/contexts/role-context"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { Home, ShoppingBag } from "lucide-react"

export function RoleSwitcher() {
  const { currentRole, switchRole, userRoles } = useRole()

  if (userRoles.length <= 1) {
    return null
  }

  return (
    <div className="mb-6 flex items-center gap-2">
      <span className="text-sm text-muted-foreground">Switch Role:</span>
      <ToggleGroup type="single" value={currentRole} onValueChange={(value) => value && switchRole(value as any)}>
        {userRoles.includes("seeker") && (
          <ToggleGroupItem value="seeker" aria-label="Toggle seeker mode" className="gap-2">
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">Seeker</span>
          </ToggleGroupItem>
        )}
        {userRoles.includes("owner") && (
          <ToggleGroupItem value="owner" aria-label="Toggle owner mode" className="gap-2">
            <Home className="h-4 w-4" />
            <span className="hidden sm:inline">Owner</span>
          </ToggleGroupItem>
        )}
      </ToggleGroup>
    </div>
  )
}
