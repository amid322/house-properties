import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { PropertyDetailClient } from "@/components/properties/property-detail-client"

export default async function PropertyDetailPage({ params }: { params: { id: string } | Promise<{ id: string }> }) {
  const resolvedParams = await params
  const id = String(resolvedParams?.id ?? "")

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        <PropertyDetailClient id={id} />
      </main>
      <Footer />
    </div>
  )
}
