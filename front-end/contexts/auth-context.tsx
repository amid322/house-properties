'use client'

import React, { createContext, useContext, useEffect, useState } from 'react'
import { ApiError, authApi, type BackendUser } from '@/lib/api'
import { useRouter } from "next/navigation"

interface AuthContextType {
  user: BackendUser | null
  loading: boolean
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<BackendUser>
  registerInitiate: (payload: { email: string; password: string; firstName: string; lastName: string }) => Promise<void>
  registerVerify: (token: string) => Promise<BackendUser>
  refreshUser: () => Promise<BackendUser | null>
  logout: () => void
  updateProfile: (profileData: { firstName?: string; lastName?: string }) => Promise<BackendUser>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<BackendUser | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  const isAuthFailure = (error: unknown) => {
    if (error instanceof ApiError) {
      return error.status === 401 || error.status === 403
    }
    const message = error instanceof Error ? error.message.toLowerCase() : ""
    return (
      message.includes("invalid token") ||
      message.includes("expired token") ||
      message.includes("authorization") ||
      message.includes("user not found") ||
      message.includes("account suspended")
    )
  }

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const token = localStorage.getItem('token')
        if (token) {
          const me = await authApi.me()
          setUser(me)
        }
      } catch (error) {
        if (isAuthFailure(error)) {
          localStorage.removeItem('token')
        }
        setUser(null)
      } finally {
        setLoading(false)
      }
    }

    checkAuth()
  }, [])

  const login = async (email: string, password: string) => {
    try {
      const { token, user } = await authApi.login(email, password)
      localStorage.setItem('token', token)
      setUser(user)
      return user
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Login failed'
      throw new Error(message)
    }
  }

  const registerInitiate = async (payload: { email: string; password: string; firstName: string; lastName: string }) => {
    try {
      await authApi.registerInitiate(payload)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Registration failed'
      throw new Error(message)
    }
  }

  const registerVerify = async (token: string) => {
    try {
      const data = await authApi.registerVerify(token)
      localStorage.setItem("token", data.token)
      setUser(data.user)
      return data.user
    } catch (error) {
      const message = error instanceof Error ? error.message : "Verification failed"
      throw new Error(message)
    }
  }

  const refreshUser = async () => {
    try {
      const token = localStorage.getItem('token')
      if (!token) {
        setUser(null)
        return null
      }
      const me = await authApi.me()
      setUser(me)
      return me
    } catch (error) {
      if (isAuthFailure(error)) {
        localStorage.removeItem('token')
      }
      setUser(null)
      return null
    }
  }

  const logout = () => {
    localStorage.removeItem('token')
    setUser(null)
    router.push("/login")
  }

  const updateProfile = async (profileData: { firstName?: string; lastName?: string }) => {
    try {
      const updated = await authApi.updateProfile(profileData)
      setUser(updated)
      return updated
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Profile update failed'
      throw new Error(message)
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: !!user,
        login,
        registerInitiate,
        registerVerify,
        refreshUser,
        logout,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}
