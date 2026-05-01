"use client"

import type React from "react"

import { useState } from "react"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { useToast } from "@/hooks/use-toast"
import { MessageSquare, Star, Send } from "lucide-react"

export default function FeedbackPage() {
  const [rating, setRating] = useState<number>(0)
  const [hoveredRating, setHoveredRating] = useState<number>(0)
  const { toast } = useToast()

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)

    toast({
      title: "Feedback submitted!",
      description: "Thank you for your feedback. We'll review it shortly.",
    })

    // Reset form
    e.currentTarget.reset()
    setRating(0)
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="flex-1 py-12 bg-muted/30">
        <div className="container max-w-3xl">
          <div className="text-center mb-8">
            <div className="bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <MessageSquare className="h-8 w-8 text-primary" />
            </div>
            <h1 className="text-3xl font-bold tracking-tight mb-2">Feedback & Complaints</h1>
            <p className="text-muted-foreground">
              We value your opinion. Help us improve our service by sharing your experience.
            </p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Submit Your Feedback</CardTitle>
              <CardDescription>Your feedback helps us create a better experience for everyone</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="name">Full Name</Label>
                  <Input id="name" name="name" placeholder="Enter your full name" required />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <Input id="email" name="email" type="email" placeholder="your@email.com" required />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number (Optional)</Label>
                  <Input id="phone" name="phone" type="tel" placeholder="+251 91 234 5678" />
                </div>

                <div className="space-y-2">
                  <Label>Feedback Type</Label>
                  <RadioGroup defaultValue="feedback" name="type">
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="feedback" id="feedback" />
                      <Label htmlFor="feedback" className="font-normal cursor-pointer">
                        General Feedback
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="complaint" id="complaint" />
                      <Label htmlFor="complaint" className="font-normal cursor-pointer">
                        Complaint
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="suggestion" id="suggestion" />
                      <Label htmlFor="suggestion" className="font-normal cursor-pointer">
                        Suggestion
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="bug" id="bug" />
                      <Label htmlFor="bug" className="font-normal cursor-pointer">
                        Report a Bug
                      </Label>
                    </div>
                  </RadioGroup>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="category">Category</Label>
                  <Select name="category" required>
                    <SelectTrigger id="category">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="property-search">Property Search</SelectItem>
                      <SelectItem value="property-listing">Property Listing</SelectItem>
                      <SelectItem value="payment">Payment & Transactions</SelectItem>
                      <SelectItem value="messaging">Messaging System</SelectItem>
                      <SelectItem value="user-interface">User Interface</SelectItem>
                      <SelectItem value="customer-service">Customer Service</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Overall Experience Rating</Label>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        onMouseEnter={() => setHoveredRating(star)}
                        onMouseLeave={() => setHoveredRating(0)}
                        className="focus:outline-none"
                      >
                        <Star
                          className={`h-8 w-8 transition-colors ${
                            star <= (hoveredRating || rating) ? "fill-primary text-primary" : "text-muted-foreground"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                  <input type="hidden" name="rating" value={rating} />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="subject">Subject</Label>
                  <Input id="subject" name="subject" placeholder="Brief summary of your feedback" required />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="message">Detailed Message</Label>
                  <Textarea
                    id="message"
                    name="message"
                    placeholder="Please provide as much detail as possible..."
                    className="min-h-[150px] resize-none"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="propertyId">Related Property ID (Optional)</Label>
                  <Input id="propertyId" name="propertyId" placeholder="e.g., HP-001" className="font-mono" />
                </div>

                <Button type="submit" className="w-full" size="lg">
                  <Send className="h-5 w-5 mr-2" />
                  Submit Feedback
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="mt-6">
            <CardContent className="p-6">
              <h3 className="font-semibold mb-4">Need Immediate Assistance?</h3>
              <div className="space-y-3 text-sm">
                <div>
                  <p className="text-muted-foreground">Email Support</p>
                  <p className="font-medium">support@hawassaproperties.com</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Phone Support</p>
                  <p className="font-medium">+251 46 220 1234</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Business Hours</p>
                  <p className="font-medium">Monday - Friday, 8:00 AM - 6:00 PM EAT</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      <Footer />
    </div>
  )
}
