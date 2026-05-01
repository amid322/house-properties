import { Header } from "@/components/header"
import { Footer } from "@/components/footer"

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        <section className="container py-16 md:py-24">
          <div className="mx-auto max-w-3xl space-y-6">
            <h1 className="text-3xl font-bold tracking-tight md:text-4xl">About Hawassa Homes</h1>
            <p className="text-muted-foreground leading-7">
              Hawassa Homes connects property owners and buyers with a clear, trusted, and easy-to-use platform.
              Our mission is to make property discovery and listing simple for everyone.
            </p>
            <p className="text-muted-foreground leading-7">
              You can browse available properties, contact owners directly, save favorites, and securely manage your
              own listings from one place.
            </p>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
