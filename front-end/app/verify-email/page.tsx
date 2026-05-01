import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { VerifyEmailClient } from "@/components/auth/verify-email-client"

export default function VerifyEmailPage({
  searchParams,
}: {
  searchParams: { token?: string }
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 flex items-center justify-center py-12 px-4">
        <div className="w-full max-w-md">
          <VerifyEmailClient token={searchParams?.token} />
        </div>
      </main>
      <Footer />
    </div>
  )
}

