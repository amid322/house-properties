import { DashboardLayout } from "@/components/dashboard/dashboard-layout"
import { MessageList } from "@/components/messages/message-list"
import { MessageThread } from "@/components/messages/message-thread"

export default async function MessageThreadPage({ params }: { params: Promise<{ id: string }> | { id: string } }) {
  const resolvedParams = await params
  const conversationId = resolvedParams?.id

  return (
    <DashboardLayout>
      <div className="h-[calc(100vh-8rem)] border rounded-lg overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-[350px_1fr] h-full">
          <MessageList activeId={conversationId} />
          <MessageThread conversationId={conversationId} />
        </div>
      </div>
    </DashboardLayout>
  )
}
