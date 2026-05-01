import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { AssistantChatPage } from "@/components/ai/assistant-chat"

export default function BotPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        <AssistantChatPage />
      </main>
      <Footer />
    </div>
  )
}
