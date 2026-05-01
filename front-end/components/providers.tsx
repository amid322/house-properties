"use client"

import { RoleProvider } from "@/contexts/role-context"
import { AuthProvider } from "@/contexts/auth-context"
import type { ReactNode } from "react"

export function Providers({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <RoleProvider>{children}</RoleProvider>
    </AuthProvider>
  )
}
