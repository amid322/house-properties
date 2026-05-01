import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { ResetPasswordForm } from "@/components/auth/reset-password-form"

export default function ResetPasswordPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 flex items-center justify-center py-12 px-4">
        <div className="w-full max-w-md space-y-6">
          <div className="text-center space-y-2">
            <h1 className="text-3xl font-bold tracking-tight">Set New Password</h1>
            <p className="text-muted-foreground">Enter your new password to complete reset.</p>
          </div>
          <ResetPasswordForm />
        </div>
      </main>
      <Footer />
    </div>
  )
}
