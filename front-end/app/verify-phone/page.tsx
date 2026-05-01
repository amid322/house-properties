import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { VerifyPhoneForm } from "@/components/auth/verify-phone-form"

export default function VerifyPhonePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 flex items-center justify-center py-12 px-4">
        <div className="w-full max-w-md">
          <VerifyPhoneForm />
        </div>
      </main>
      <Footer />
    </div>
  )
}
