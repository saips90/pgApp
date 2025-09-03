import React, { useState, useEffect } from 'react'
import { Home, IndianRupee, MessageSquare, FileText, LogOut, Calendar, Upload, CheckCircle, Clock, AlertCircle } from 'lucide-react'
import { Button } from './ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card'
import { Badge } from './ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { Textarea } from './ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog'
import { projectId } from '../utils/supabase/info'

export function TenantDashboard({ userData, accessToken, onSignOut }) {
  const [payments, setPayments] = useState([])
  const [complaints, setComplaints] = useState([])
  const [loading, setLoading] = useState(true)
  const [isPaymentOpen, setIsPaymentOpen] = useState(false)
  const [isComplaintOpen, setIsComplaintOpen] = useState(false)
  const [paymentForm, setPaymentForm] = useState({
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear(),
    amount: '',
    paymentMethod: 'online',
    receiptFile: null
  })
  const [complaintForm, setComplaintForm] = useState({
    title: '',
    description: '',
    category: 'maintenance'
  })

  // Mock room data - in real app this would come from backend
  const roomData = {
    roomNumber: '204',
    bedNumber: '2',
    branchName: 'Downtown Boys PG',
    branchAddress: '123 MG Road, Bangalore',
    roomType: '2-sharing',
    monthlyRent: 12000,
    amenities: ['AC', 'WiFi', 'TV', 'Cupboard', 'Study Table'],
    checkinDate: '2024-01-15'
  }

  useEffect(() => {
    fetchPayments()
    fetchComplaints()
  }, [])

  const fetchPayments = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-b5fd307c/rent-payments`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          }
        }
      )

      if (response.ok) {
        const { payments: fetchedPayments } = await response.json()
        setPayments(fetchedPayments)
      }
    } catch (error) {
      console.error('Error fetching payments:', error)
    }
  }

  const fetchComplaints = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-b5fd307c/complaints`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          }
        }
      )

      if (response.ok) {
        const { complaints: fetchedComplaints } = await response.json()
        setComplaints(fetchedComplaints)
      }
    } catch (error) {
      console.error('Error fetching complaints:', error)
    } finally {
      setLoading(false)
    }
  }

  const handlePaymentSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)

    try {
      let receiptUrl = null

      // Upload receipt if payment method is cash
      if (paymentForm.paymentMethod === 'cash' && paymentForm.receiptFile) {
        const formData = new FormData()
        formData.append('file', paymentForm.receiptFile)
        formData.append('category', 'payment-receipt')

        const uploadResponse = await fetch(
          `https://${projectId}.supabase.co/functions/v1/make-server-b5fd307c/upload`,
          {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${accessToken}`
            },
            body: formData
          }
        )

        if (uploadResponse.ok) {
          const { fileUrl } = await uploadResponse.json()
          receiptUrl = fileUrl
        }
      }

      // Submit payment
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-b5fd307c/rent-payment`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            ...paymentForm,
            amount: parseFloat(paymentForm.amount),
            receiptUrl,
            roomId: `room_branch_${roomData.roomNumber}` // Mock room ID
          })
        }
      )

      if (response.ok) {
        setIsPaymentOpen(false)
        setPaymentForm({
          month: new Date().getMonth() + 1,
          year: new Date().getFullYear(),
          amount: '',
          paymentMethod: 'online',
          receiptFile: null
        })
        fetchPayments()
        alert('Payment submitted successfully!')
      } else {
        const { error } = await response.json()
        alert('Payment failed: ' + error)
      }
    } catch (error) {
      console.error('Error submitting payment:', error)
      alert('An error occurred while submitting payment')
    } finally {
      setLoading(false)
    }
  }

  const handleComplaintSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)

    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-b5fd307c/complaints`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            ...complaintForm,
            roomId: `room_branch_${roomData.roomNumber}` // Mock room ID
          })
        }
      )

      if (response.ok) {
        setIsComplaintOpen(false)
        setComplaintForm({
          title: '',
          description: '',
          category: 'maintenance'
        })
        fetchComplaints()
        alert('Complaint submitted successfully!')
      } else {
        const { error } = await response.json()
        alert('Failed to submit complaint: ' + error)
      }
    } catch (error) {
      console.error('Error submitting complaint:', error)
      alert('An error occurred while submitting complaint')
    } finally {
      setLoading(false)
    }
  }

  const getPaymentStatusBadge = (status) => {
    switch (status) {
      case 'paid':
        return <Badge className="bg-green-100 text-green-800">Paid</Badge>
      case 'pending':
        return <Badge className="bg-yellow-100 text-yellow-800">Pending</Badge>
      default:
        return <Badge variant="secondary">{status}</Badge>
    }
  }

  const getComplaintStatusBadge = (status) => {
    switch (status) {
      case 'open':
        return <Badge className="bg-red-100 text-red-800">Open</Badge>
      case 'in-progress':
        return <Badge className="bg-yellow-100 text-yellow-800">In Progress</Badge>
      case 'resolved':
        return <Badge className="bg-green-100 text-green-800">Resolved</Badge>
      default:
        return <Badge variant="secondary">{status}</Badge>
    }
  }

  const getCurrentMonthPayment = () => {
    const currentMonth = new Date().getMonth() + 1
    const currentYear = new Date().getFullYear()
    return payments.find(p => p.month === currentMonth && p.year === currentYear)
  }

  const currentPayment = getCurrentMonthPayment()

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3">
              <Home className="w-8 h-8 text-blue-600" />
              <div>
                <h1 className="text-xl font-semibold text-gray-900">Tenant Dashboard</h1>
                <p className="text-sm text-gray-600">Welcome, {userData.name}</p>
              </div>
            </div>
            <Button variant="outline" onClick={onSignOut} className="flex items-center space-x-2">
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Room Info Card */}
        <Card className="mb-8">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center space-x-2">
                  <Home className="w-5 h-5" />
                  <span>Room {roomData.roomNumber} - Bed {roomData.bedNumber}</span>
                </CardTitle>
                <CardDescription>{roomData.branchName}</CardDescription>
              </div>
              <Badge variant="outline" className="text-sm">
                {roomData.roomType}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <h4 className="font-medium text-gray-900 mb-2">Branch Details</h4>
                <p className="text-sm text-gray-600">{roomData.branchAddress}</p>
                <p className="text-sm text-gray-600 mt-1">
                  Check-in: {new Date(roomData.checkinDate).toLocaleDateString()}
                </p>
              </div>
              <div>
                <h4 className="font-medium text-gray-900 mb-2">Rent Details</h4>
                <p className="text-lg font-semibold text-blue-600">
                  ₹{roomData.monthlyRent.toLocaleString()}/month
                </p>
                <p className="text-sm text-gray-600">Next due: {new Date(new Date().getFullYear(), new Date().getMonth() + 1, 5).toLocaleDateString()}</p>
              </div>
              <div>
                <h4 className="font-medium text-gray-900 mb-2">Amenities</h4>
                <div className="flex flex-wrap gap-1">
                  {roomData.amenities.map(amenity => (
                    <Badge key={amenity} variant="secondary" className="text-xs">
                      {amenity}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          <Card className={`cursor-pointer hover:shadow-lg transition-shadow ${currentPayment ? 'border-green-200' : 'border-orange-200'}`}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  {currentPayment ? (
                    <CheckCircle className="w-8 h-8 text-green-600" />
                  ) : (
                    <Clock className="w-8 h-8 text-orange-600" />
                  )}
                  <div>
                    <h3 className="font-semibold text-gray-900">
                      {currentPayment ? 'Rent Paid' : 'Pay Rent'}
                    </h3>
                    <p className="text-sm text-gray-600">
                      {currentPayment ? 'This month\'s rent is paid' : 'Pay your monthly rent'}
                    </p>
                  </div>
                </div>
                {!currentPayment && (
                  <Dialog open={isPaymentOpen} onOpenChange={setIsPaymentOpen}>
                    <DialogTrigger asChild>
                      <Button>Pay Now</Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-md">
                      <DialogHeader>
                        <DialogTitle>Pay Rent</DialogTitle>
                        <DialogDescription>
                          Submit your monthly rent payment
                        </DialogDescription>
                      </DialogHeader>

                      <form onSubmit={handlePaymentSubmit} className="space-y-4">
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-2">
                            <Label htmlFor="month">Month</Label>
                            <Select 
                              value={paymentForm.month.toString()} 
                              onValueChange={(value) => setPaymentForm(prev => ({ ...prev, month: parseInt(value) }))}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {Array.from({ length: 12 }, (_, i) => (
                                  <SelectItem key={i + 1} value={(i + 1).toString()}>
                                    {new Date(0, i).toLocaleDateString('en', { month: 'long' })}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor="year">Year</Label>
                            <Select 
                              value={paymentForm.year.toString()} 
                              onValueChange={(value) => setPaymentForm(prev => ({ ...prev, year: parseInt(value) }))}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="2024">2024</SelectItem>
                                <SelectItem value="2025">2025</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="amount">Amount (₹)</Label>
                          <Input
                            id="amount"
                            type="number"
                            placeholder="Enter amount"
                            value={paymentForm.amount}
                            onChange={(e) => setPaymentForm(prev => ({ ...prev, amount: e.target.value }))}
                            required
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="paymentMethod">Payment Method</Label>
                          <Select 
                            value={paymentForm.paymentMethod} 
                            onValueChange={(value) => setPaymentForm(prev => ({ ...prev, paymentMethod: value }))}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="online">Online Payment</SelectItem>
                              <SelectItem value="cash">Cash to Warden</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        {paymentForm.paymentMethod === 'cash' && (
                          <div className="space-y-2">
                            <Label htmlFor="receipt">Upload Receipt</Label>
                            <Input
                              id="receipt"
                              type="file"
                              accept="image/*,.pdf"
                              onChange={(e) => setPaymentForm(prev => ({ ...prev, receiptFile: e.target.files[0] }))}
                              required
                            />
                          </div>
                        )}

                        <div className="flex space-x-3 pt-4">
                          <Button 
                            type="button" 
                            variant="outline" 
                            onClick={() => setIsPaymentOpen(false)}
                            className="flex-1"
                          >
                            Cancel
                          </Button>
                          <Button type="submit" disabled={loading} className="flex-1">
                            {loading ? 'Processing...' : 'Submit Payment'}
                          </Button>
                        </div>
                      </form>
                    </DialogContent>
                  </Dialog>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <MessageSquare className="w-8 h-8 text-blue-600" />
                  <div>
                    <h3 className="font-semibold text-gray-900">Raise Complaint</h3>
                    <p className="text-sm text-gray-600">Report maintenance issues</p>
                  </div>
                </div>
                <Dialog open={isComplaintOpen} onOpenChange={setIsComplaintOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline">New Complaint</Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-md">
                    <DialogHeader>
                      <DialogTitle>Raise Complaint</DialogTitle>
                      <DialogDescription>
                        Report any issues or maintenance requests
                      </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleComplaintSubmit} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="category">Category</Label>
                        <Select 
                          value={complaintForm.category} 
                          onValueChange={(value) => setComplaintForm(prev => ({ ...prev, category: value }))}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="maintenance">Maintenance</SelectItem>
                            <SelectItem value="cleaning">Cleaning</SelectItem>
                            <SelectItem value="electrical">Electrical</SelectItem>
                            <SelectItem value="plumbing">Plumbing</SelectItem>
                            <SelectItem value="other">Other</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="title">Title</Label>
                        <Input
                          id="title"
                          placeholder="Brief description"
                          value={complaintForm.title}
                          onChange={(e) => setComplaintForm(prev => ({ ...prev, title: e.target.value }))}
                          required
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="description">Description</Label>
                        <Textarea
                          id="description"
                          placeholder="Detailed description of the issue"
                          value={complaintForm.description}
                          onChange={(e) => setComplaintForm(prev => ({ ...prev, description: e.target.value }))}
                          rows={4}
                          required
                        />
                      </div>

                      <div className="flex space-x-3 pt-4">
                        <Button 
                          type="button" 
                          variant="outline" 
                          onClick={() => setIsComplaintOpen(false)}
                          className="flex-1"
                        >
                          Cancel
                        </Button>
                        <Button type="submit" disabled={loading} className="flex-1">
                          {loading ? 'Submitting...' : 'Submit Complaint'}
                        </Button>
                      </div>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs for detailed views */}
        <Tabs defaultValue="payments" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="payments" className="flex items-center space-x-2">
              <IndianRupee className="w-4 h-4" />
              <span>Payment History</span>
            </TabsTrigger>
            <TabsTrigger value="complaints" className="flex items-center space-x-2">
              <MessageSquare className="w-4 h-4" />
              <span>My Complaints</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="payments" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Payment History</CardTitle>
                <CardDescription>Your rent payment records</CardDescription>
              </CardHeader>
              <CardContent>
                {payments.length === 0 ? (
                  <div className="text-center py-8">
                    <IndianRupee className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No payments yet</h3>
                    <p className="text-gray-600">Your payment history will appear here</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {payments.map(payment => (
                      <div key={payment.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div>
                          <p className="font-medium">
                            {new Date(0, payment.month - 1).toLocaleDateString('en', { month: 'long' })} {payment.year}
                          </p>
                          <p className="text-sm text-gray-600">₹{payment.amount.toLocaleString()}</p>
                          <p className="text-sm text-gray-600 capitalize">{payment.paymentMethod} payment</p>
                        </div>
                        <div className="text-right">
                          {getPaymentStatusBadge(payment.status)}
                          <p className="text-sm text-gray-600 mt-1">
                            {new Date(payment.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="complaints" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>My Complaints</CardTitle>
                <CardDescription>Track your complaints and requests</CardDescription>
              </CardHeader>
              <CardContent>
                {complaints.length === 0 ? (
                  <div className="text-center py-8">
                    <MessageSquare className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No complaints yet</h3>
                    <p className="text-gray-600">Your complaints will appear here</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {complaints.map(complaint => (
                      <div key={complaint.id} className="p-4 border rounded-lg">
                        <div className="flex items-start justify-between mb-2">
                          <h4 className="font-medium">{complaint.title}</h4>
                          {getComplaintStatusBadge(complaint.status)}
                        </div>
                        <p className="text-sm text-gray-600 mb-2">{complaint.description}</p>
                        <div className="flex items-center justify-between">
                          <Badge variant="outline" className="text-xs">
                            {complaint.category}
                          </Badge>
                          <p className="text-sm text-gray-600">
                            {new Date(complaint.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}