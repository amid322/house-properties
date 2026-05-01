import Link from "next/link"
import { Home } from "lucide-react"

export function Footer() {
  return (
    <footer className="border-t bg-muted/50">
      <div className="container py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-4">
            <Link href="/" className="flex items-center gap-2 font-bold text-lg">
              <div className="bg-primary text-primary-foreground p-2 rounded-lg">
                <Home className="h-4 w-4" />
              </div>
              <span>Hawassa Homes</span>
            </Link>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Your trusted platform for broker-free property listings in Hawassa City.
            </p>
          </div>

          <div>
            <h3 className="font-semibold mb-4">For Buyers</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/properties?type=sale" className="hover:text-primary transition-colors">
                  Buy Property
                </Link>
              </li>
              <li>
                <Link href="/properties?type=rent" className="hover:text-primary transition-colors">
                  Rent Property
                </Link>
              </li>
              <li>
                <Link href="/saved" className="hover:text-primary transition-colors">
                  Saved Properties
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold mb-4">For Owners</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/list-property" className="hover:text-primary transition-colors">
                  List Property
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-primary transition-colors">
                  Manage Listings
                </Link>
              </li>
              <li>
                <Link href="/inquiries" className="hover:text-primary transition-colors">
                  View Inquiries
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold mb-4">Company</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/about" className="hover:text-primary transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/feedback" className="hover:text-primary transition-colors">
                  Feedback
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-primary transition-colors">
                  Contact
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-primary transition-colors">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-primary transition-colors">
                  Privacy Policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t text-center text-sm text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} Hawassa Homes. All rights reserved.</p>
        </div>
      </div>
    </footer>
  )
}
