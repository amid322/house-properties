"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Settings, Edit2 } from "lucide-react"
import Link from "next/link"

interface UserProfile {
  name: string
  email: string
  phone: string
  location: string
  joinedDate: string
  role: string
  avatar?: string
  verification: "verified" | "pending" | "unverified"
}

interface UserProfileCardProps {
  profile: UserProfile
}

export function UserProfileCard({ profile }: UserProfileCardProps) {
  return (
    <Card className="mb-6">
      <CardContent className="pt-6">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-4">
            <Avatar className="h-16 w-16">
              <AvatarImage src={profile.avatar || "/placeholder.svg"} />
              <AvatarFallback>{profile.name.charAt(0)}</AvatarFallback>
            </Avatar>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h2 className="text-xl font-bold">{profile.name}</h2>
                <Badge
                  variant={
                    profile.verification === "verified"
                      ? "default"
                      : profile.verification === "pending"
                        ? "secondary"
                        : "outline"
                  }
                >
                  {profile.verification}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">{profile.email}</p>
              <p className="text-sm text-muted-foreground">{profile.phone}</p>
              <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                <span>{profile.location}</span>
                <span>Joined {profile.joinedDate}</span>
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" asChild className="bg-transparent">
              <Link href="/dashboard/profile">
                <Edit2 className="h-4 w-4 mr-2" />
                Edit Profile
              </Link>
            </Button>
            <Button variant="outline" size="sm" asChild className="bg-transparent">
              <Link href="/dashboard/settings">
                <Settings className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
