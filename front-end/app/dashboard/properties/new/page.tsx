import { PropertyForm } from "@/components/dashboard/property-form"

export default function NewPropertyPage() {
  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">List New Property</h1>
        <p className="text-muted-foreground mt-1">Fill in the details to create your property listing</p>
      </div>

      <PropertyForm />
    </div>
  )
}
