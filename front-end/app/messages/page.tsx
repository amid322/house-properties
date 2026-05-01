import { DashboardLayout } from "@/components/dashboard/dashboard-layout"
import { MessageList } from "@/components/messages/message-list"
import { MessagesPageClient } from "@/components/messages/messages-page-client"

export default function MessagesPage() {
  return (
    <DashboardLayout>
      <MessagesPageClient />
      <div className="h-[calc(100vh-8rem)] border rounded-lg overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-[350px_1fr] h-full">
          <MessageList />
          <div className="hidden lg:flex items-center justify-center bg-muted/30">
            <div className="text-center text-muted-foreground">
              <p className="text-lg font-medium">Select a conversation</p>
              <p className="text-sm">Choose a message to view the conversation</p>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
