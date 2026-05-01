"use client"

import { createContext, useContext, useState, type ReactNode } from "react"

type UserRole = "seeker" | "owner" | "admin"

interface RoleContextType {
  currentRole: UserRole
  switchRole: (role: UserRole) => void
  userRoles: UserRole[]
}

const RoleContext = createContext<RoleContextType | undefined>(undefined)

export function RoleProvider({ children }: { children: ReactNode }) {
  const [currentRole, setCurrentRole] = useState<UserRole>("seeker")
  const userRoles: UserRole[] = ["seeker", "owner"] // User can be both

  return (
    <RoleContext.Provider
      value={{
        currentRole,
        switchRole: setCurrentRole,
        userRoles,
      }}
    >
      {children}
    </RoleContext.Provider>
  )
}

export function useRole() {
  const context = useContext(RoleContext)
  if (!context) {
    throw new Error("useRole must be used within RoleProvider")
  }
  return context
}
