import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { PropertiesBrowser } from "@/components/properties/properties-browser"

export default function PropertiesPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="flex-1">
        <section className="border-b bg-muted/30">
          <div className="container py-8">
            <h1 className="text-3xl font-bold tracking-tight">Browse Properties</h1>
            <p className="text-muted-foreground mt-2">Search and filter approved listings in Hawassa.</p>
          </div>
        </section>

        <PropertiesBrowser />
      </main>

      <Footer />
    </div>
  )
}
