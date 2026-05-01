"use client"

import { AdminLayout } from "@/components/admin/admin-layout"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { useToast } from "@/hooks/use-toast"
import { useState } from "react"

export default function AdminSettingsPage() {
  const { toast } = useToast()
  const [autoVerification, setAutoVerification] = useState(false)
  const [emailNotifications, setEmailNotifications] = useState(true)
  const [requirePhoneVerification, setRequirePhoneVerification] = useState(true)

  const handleSave = () => {
    toast({
      title: "Settings saved",
      description: "Your admin settings have been updated successfully.",
    })
  }

  return (
    <AdminLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Admin Settings</h1>
          <p className="text-muted-foreground mt-1">Configure platform verification and notification settings</p>
        </div>

        <div className="space-y-6">
          {/* Verification Settings */}
          <Card>
            <CardHeader>
              <CardTitle>Property Verification Settings</CardTitle>
              <CardDescription>Control how properties are verified before publishing</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-base">Manual Verification Required</Label>
                  <p className="text-sm text-muted-foreground mt-1">
                    All properties must be approved before going public
                  </p>
                </div>
                <Switch checked={true} disabled />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-base">Phone Verification for Owners</Label>
                  <p className="text-sm text-muted-foreground mt-1">Require owners to verify their phone number</p>
                </div>
                <Switch checked={requirePhoneVerification} onCheckedChange={setRequirePhoneVerification} />
              </div>
            </CardContent>
          </Card>

          {/* Notification Settings */}
          <Card>
            <CardHeader>
              <CardTitle>Notification Settings</CardTitle>
              <CardDescription>Manage how you receive notifications</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-base">Email Notifications</Label>
                  <p className="text-sm text-muted-foreground mt-1">Receive emails for new pending properties</p>
                </div>
                <Switch checked={emailNotifications} onCheckedChange={setEmailNotifications} />
              </div>
            </CardContent>
          </Card>

          {/* Verification Limits */}
          <Card>
            <CardHeader>
              <CardTitle>Verification Limits</CardTitle>
              <CardDescription>Set limits for property verification processing</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="verification-timeout">Verification Timeout (hours)</Label>
                <Input id="verification-timeout" type="number" placeholder="48" defaultValue="48" className="mt-2" />
                <p className="text-sm text-muted-foreground mt-1">
                  Auto-reject properties if not verified within this time
                </p>
              </div>
              <div>
                <Label htmlFor="max-images">Maximum Images per Property</Label>
                <Input id="max-images" type="number" placeholder="20" defaultValue="20" className="mt-2" />
                <p className="text-sm text-muted-foreground mt-1">Maximum number of images allowed per listing</p>
              </div>
            </CardContent>
          </Card>

          <Button onClick={handleSave} className="w-full sm:w-auto">
            Save Settings
          </Button>
        </div>
      </div>
    </AdminLayout>
  )
}
