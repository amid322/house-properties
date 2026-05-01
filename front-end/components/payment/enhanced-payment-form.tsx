"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { CreditCard, Building2, Smartphone, Lock, CheckCircle2, AlertCircle } from "lucide-react"

export function EnhancedPaymentForm() {
  const [paymentMethod, setPaymentMethod] = useState("card")
  const [isProcessing, setIsProcessing] = useState(false)
  const { toast } = useToast()

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setIsProcessing(true)

    // Simulate payment processing
    await new Promise((resolve) => setTimeout(resolve, 2000))

    setIsProcessing(false)
    toast({
      title: "Payment Successful!",
      description: "Your transaction has been processed successfully.",
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Select Payment Method</CardTitle>
          <CardDescription>Choose your preferred payment option</CardDescription>
        </CardHeader>
        <CardContent>
          <RadioGroup value={paymentMethod} onValueChange={setPaymentMethod} className="space-y-3">
            <Card
              className={`cursor-pointer transition-all ${
                paymentMethod === "card" ? "border-primary ring-2 ring-primary" : "border-border"
              }`}
              onClick={() => setPaymentMethod("card")}
            >
              <CardContent className="flex items-center gap-4 p-4">
                <RadioGroupItem value="card" id="card" />
                <CreditCard className="h-8 w-8 text-primary" />
                <div className="flex-1">
                  <Label htmlFor="card" className="text-base font-semibold cursor-pointer">
                    Credit / Debit Card
                  </Label>
                  <p className="text-sm text-muted-foreground">Visa, Mastercard, American Express</p>
                </div>
              </CardContent>
            </Card>

            <Card
              className={`cursor-pointer transition-all ${
                paymentMethod === "bank" ? "border-primary ring-2 ring-primary" : "border-border"
              }`}
              onClick={() => setPaymentMethod("bank")}
            >
              <CardContent className="flex items-center gap-4 p-4">
                <RadioGroupItem value="bank" id="bank" />
                <Building2 className="h-8 w-8 text-primary" />
                <div className="flex-1">
                  <Label htmlFor="bank" className="text-base font-semibold cursor-pointer">
                    Bank Transfer
                  </Label>
                  <p className="text-sm text-muted-foreground">Direct bank transfer</p>
                </div>
              </CardContent>
            </Card>

            <Card
              className={`cursor-pointer transition-all ${
                paymentMethod === "mobile" ? "border-primary ring-2 ring-primary" : "border-border"
              }`}
              onClick={() => setPaymentMethod("mobile")}
            >
              <CardContent className="flex items-center gap-4 p-4">
                <RadioGroupItem value="mobile" id="mobile" />
                <Smartphone className="h-8 w-8 text-primary" />
                <div className="flex-1">
                  <Label htmlFor="mobile" className="text-base font-semibold cursor-pointer">
                    Mobile Money
                  </Label>
                  <p className="text-sm text-muted-foreground">Telebirr, M-Pesa, CBE Birr</p>
                </div>
              </CardContent>
            </Card>
          </RadioGroup>
        </CardContent>
      </Card>

      {paymentMethod === "card" && (
        <Card>
          <CardHeader>
            <CardTitle>Card Information</CardTitle>
            <CardDescription>Enter your card details</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="cardName">Cardholder Name</Label>
              <Input id="cardName" placeholder="JOHN DOE" required />
            </div>

            <div className="space-y-2">
              <Label htmlFor="cardNumber">Card Number</Label>
              <Input id="cardNumber" placeholder="1234 5678 9012 3456" maxLength={19} required />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="expiry">Expiry Date</Label>
                <Input id="expiry" placeholder="MM/YY" maxLength={5} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cvv">CVV</Label>
                <Input id="cvv" placeholder="123" maxLength={4} type="password" required />
              </div>
            </div>

            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Lock className="h-4 w-4" />
              <span>Your payment information is encrypted and secure</span>
            </div>
          </CardContent>
        </Card>
      )}

      {paymentMethod === "bank" && (
        <Card>
          <CardHeader>
            <CardTitle>Bank Transfer Details</CardTitle>
            <CardDescription>Select your bank and enter account details</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="bank">Select Bank</Label>
              <Select required>
                <SelectTrigger id="bank">
                  <SelectValue placeholder="Choose your bank" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cbe">Commercial Bank of Ethiopia</SelectItem>
                  <SelectItem value="dashen">Dashen Bank</SelectItem>
                  <SelectItem value="awash">Bank of Awash</SelectItem>
                  <SelectItem value="abyssinia">Abyssinia Bank</SelectItem>
                  <SelectItem value="wegagen">Wegagen Bank</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="accountNumber">Account Number</Label>
              <Input id="accountNumber" placeholder="1234567890" required />
            </div>

            <div className="space-y-2">
              <Label htmlFor="accountName">Account Holder Name</Label>
              <Input id="accountName" placeholder="Enter account holder name" required />
            </div>

            <Card className="bg-secondary/10 border-secondary">
              <CardContent className="p-4 flex items-start gap-2">
                <AlertCircle className="h-5 w-5 text-secondary shrink-0 mt-0.5" />
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Bank transfers may take 1-3 business days to process. You will receive a confirmation email once the
                  payment is verified.
                </p>
              </CardContent>
            </Card>
          </CardContent>
        </Card>
      )}

      {paymentMethod === "mobile" && (
        <Card>
          <CardHeader>
            <CardTitle>Mobile Money</CardTitle>
            <CardDescription>Choose your mobile money provider</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="provider">Provider</Label>
              <Select required>
                <SelectTrigger id="provider">
                  <SelectValue placeholder="Select provider" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="telebirr">Telebirr</SelectItem>
                  <SelectItem value="mpesa">M-Pesa</SelectItem>
                  <SelectItem value="cbe-birr">CBE Birr</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="mobileNumber">Mobile Number</Label>
              <Input id="mobileNumber" placeholder="+251 91 234 5678" type="tel" required />
            </div>

            <div className="space-y-2">
              <Label htmlFor="accountName">Account Name</Label>
              <Input id="accountName" placeholder="Enter your name" required />
            </div>

            <Card className="bg-secondary/10 border-secondary">
              <CardContent className="p-4 flex items-start gap-2">
                <CheckCircle2 className="h-5 w-5 text-secondary shrink-0 mt-0.5" />
                <p className="text-sm text-muted-foreground leading-relaxed">
                  You will receive a payment request on your mobile device. Approve it to complete the transaction.
                </p>
              </CardContent>
            </Card>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Billing Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email Address</Label>
            <Input id="email" type="email" placeholder="your@email.com" required />
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone">Phone Number</Label>
            <Input id="phone" type="tel" placeholder="+251 91 234 5678" required />
          </div>

          <div className="space-y-2">
            <Label htmlFor="address">Billing Address</Label>
            <Input id="address" placeholder="Enter your address" required />
          </div>
        </CardContent>
      </Card>

      <Button type="submit" className="w-full" size="lg" disabled={isProcessing}>
        {isProcessing ? (
          <>
            <div className="h-5 w-5 mr-2 animate-spin rounded-full border-2 border-background border-t-transparent" />
            Processing Payment...
          </>
        ) : (
          <>
            <Lock className="h-5 w-5 mr-2" />
            Complete Secure Payment
          </>
        )}
      </Button>
    </form>
  )
}
