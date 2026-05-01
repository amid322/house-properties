import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { HomeClient } from "@/components/home/home-client"

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="flex-1 container">
        <HomeClient />
      </main>

      <Footer />
    </div>
  )
}
