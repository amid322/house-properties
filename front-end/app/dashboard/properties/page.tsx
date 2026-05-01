import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Eye, MessageSquare, MoreVertical, Plus, Pencil, Trash2 } from "lucide-react"
import Link from "next/link"

export default function PropertiesPage() {
  const properties = [
    {
      id: 1,
      title: "Modern 3BR House",
      location: "Menaharia, Hawassa",
      price: "2,500,000 ETB",
      status: "active",
      views: 234,
      inquiries: 12,
      image: "/modern-house.png",
    },
    {
      id: 2,
      title: "Luxury Villa",
      location: "Haile Resort Area",
      price: "8,500,000 ETB",
      status: "active",
      views: 456,
      inquiries: 8,
      image: "/luxury-villa.png",
    },
    {
      id: 3,
      title: "Commercial Building",
      location: "Main Street",
      price: "15,000,000 ETB",
      status: "pending",
      views: 89,
      inquiries: 3,
      image: "/commercial.png",
    },
    {
      id: 4,
      title: "Studio Apartment",
      location: "City Center",
      price: "4,500 ETB/month",
      status: "active",
      views: 167,
      inquiries: 15,
      image: "/studio.png",
    },
  ]

  return (
    <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">My Properties</h1>
            <p className="text-muted-foreground mt-1">Manage and track your property listings</p>
          </div>
          <Button asChild>
            <Link href="/dashboard/properties/new">
              <Plus className="h-4 w-4 mr-2" />
              Add Property
            </Link>
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {properties.map((property) => (
            <Card key={property.id} className="overflow-hidden">
              <div className="aspect-[4/3] bg-muted relative">
                <img
                  src={`/placeholder.svg?height=300&width=400&query=property`}
                  alt={property.title}
                  className="object-cover w-full h-full"
                />
                <Badge
                  variant={property.status === "active" ? "default" : "secondary"}
                  className="absolute top-3 left-3"
                >
                  {property.status === "active" ? "Active" : "Pending"}
                </Badge>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button size="icon" variant="secondary" className="absolute top-3 right-3">
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem asChild>
                      <Link href={`/dashboard/properties/${property.id}/edit`}>
                        <Pencil className="h-4 w-4 mr-2" />
                        Edit
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href={`/properties/${property.id}`}>
                        <Eye className="h-4 w-4 mr-2" />
                        View Public
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem className="text-destructive">
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              <CardContent className="p-4 space-y-3">
                <div>
                  <h3 className="font-semibold line-clamp-1">{property.title}</h3>
                  <p className="text-sm text-muted-foreground line-clamp-1">{property.location}</p>
                </div>

                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Eye className="h-4 w-4" />
                    {property.views}
                  </span>
                  <span className="flex items-center gap-1">
                    <MessageSquare className="h-4 w-4" />
                    {property.inquiries}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-2 border-t">
                  <div className="font-bold text-primary">{property.price}</div>
                  <Button size="sm" variant="outline" asChild className="bg-transparent">
                    <Link href={`/dashboard/properties/${property.id}`}>Details</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
    </div>
  )
}
