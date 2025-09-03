import React, { useState, useEffect } from 'react'
import { IndianRupee, TrendingUp, Clock, CheckCircle, AlertCircle, Filter, Download } from 'lucide-react'
import { Button } from './ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card'
import { Badge } from './ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { projectId } from '../utils/supabase/info'

export function RentCollectionDashboard({ accessToken, branches }) {
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState({
    branch: 'all',
    status: 'all',
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear()
  })

  useEffect(() => {
    fetchPayments()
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
    } finally {
      setLoading(false)
    }
  }

  const getFilteredPayments = () => {
    return payments.filter(payment => {
      const matchesBranch = filter.branch === 'all' || payment.branchId === filter.branch
      const matchesStatus = filter.status === 'all' || payment.status === filter.status
      const matchesMonth = filter.month === 'all' || payment.month === filter.month
      const matchesYear = filter.year === 'all' || payment.year === filter.year
      
      return matchesBranch && matchesStatus && matchesMonth && matchesYear
    })
  }

  const getStats = () => {
    const currentMonth = new Date().getMonth() + 1
    const currentYear = new Date().getFullYear()
    
    const currentMonthPayments = payments.filter(p => p.month === currentMonth && p.year === currentYear)
    const totalCurrentMonth = currentMonthPayments.reduce((sum, p) => sum + p.amount, 0)
    const paidCurrentMonth = currentMonthPayments.filter(p => p.status === 'paid').reduce((sum, p) => sum + p.amount, 0)
    const pendingCurrentMonth = currentMonthPayments.filter(p => p.status === 'pending').length
    
    const allPaidPayments = payments.filter(p => p.status === 'paid')
    const totalRevenue = allPaidPayments.reduce((sum, p) => sum + p.amount, 0)
    
    const collectionRate = totalCurrentMonth > 0 ? Math.round((paidCurrentMonth / totalCurrentMonth) * 100) : 0
    
    return {
      totalRevenue,
      currentMonthCollection: paidCurrentMonth,
      pendingPayments: pendingCurrentMonth,
      collectionRate,
      totalCurrentMonth
    }
  }

  const getPaymentsByMethod = () => {
    const currentMonth = new Date().getMonth() + 1
    const currentYear = new Date().getFullYear()
    
    const currentMonthPayments = payments.filter(p => 
      p.month === currentMonth && 
      p.year === currentYear && 
      p.status === 'paid'
    )
    
    const online = currentMonthPayments.filter(p => p.paymentMethod === 'online').reduce((sum, p) => sum + p.amount, 0)
    const cash = currentMonthPayments.filter(p => p.paymentMethod === 'cash').reduce((sum, p) => sum + p.amount, 0)
    
    return { online, cash }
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

  const getMethodBadge = (method) => {
    switch (method) {
      case 'online':
        return <Badge className="bg-blue-100 text-blue-800">Online</Badge>
      case 'cash':
        return <Badge className="bg-purple-100 text-purple-800">Cash</Badge>
      default:
        return <Badge variant="secondary">{method}</Badge>
    }
  }

  const stats = getStats()
  const paymentMethods = getPaymentsByMethod()
  const filteredPayments = getFilteredPayments()

  const StatCard = ({ title, value, subtitle, icon: Icon, gradient = "from-blue-500 to-blue-600", trend }) => (
    <Card className="overflow-hidden border-0 shadow-lg hover:shadow-xl transition-all duration-300">
      <CardContent className="p-0">
        <div className={`bg-gradient-to-br ${gradient} p-6 text-white`}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/80 text-sm font-medium">{title}</p>
              <p className="text-2xl font-bold text-white">{value}</p>
              {subtitle && <p className="text-white/80 text-xs mt-1">{subtitle}</p>}
              {trend && (
                <div className="flex items-center mt-2">
                  <TrendingUp className="w-3 h-3 text-green-200 mr-1" />
                  <span className="text-xs text-green-200">{trend}</span>
                </div>
              )}
            </div>
            <div className="p-3 rounded-xl bg-white/20 backdrop-blur-sm">
              <Icon className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Revenue"
          value={`₹${stats.totalRevenue.toLocaleString()}`}
          subtitle="All time earnings"
          icon={IndianRupee}
          gradient="from-emerald-500 to-emerald-600"
        />
        <StatCard
          title="This Month"
          value={`₹${stats.currentMonthCollection.toLocaleString()}`}
          subtitle={`of ₹${stats.totalCurrentMonth.toLocaleString()}`}
          icon={TrendingUp}
          gradient="from-blue-500 to-blue-600"
          trend={`${stats.collectionRate}% collected`}
        />
        <StatCard
          title="Pending Payments"
          value={stats.pendingPayments}
          subtitle="Awaiting approval"
          icon={Clock}
          gradient="from-amber-500 to-orange-500"
        />
        <StatCard
          title="Collection Rate"
          value={`${stats.collectionRate}%`}
          subtitle="This month"
          icon={CheckCircle}
          gradient={stats.collectionRate >= 80 ? "from-emerald-500 to-emerald-600" : stats.collectionRate >= 60 ? "from-amber-500 to-orange-500" : "from-red-500 to-red-600"}
        />
      </div>

      {/* Payment Method Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="border-0 shadow-lg bg-white/70 backdrop-blur-sm">
          <CardHeader className="bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-t-lg">
            <CardTitle className="text-lg text-white">Payment Methods (This Month)</CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 rounded-lg bg-gradient-to-r from-blue-50 to-blue-100 border border-blue-200">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full"></div>
                  <span className="text-sm font-medium">Online Payments</span>
                </div>
                <span className="font-bold text-blue-600">₹{paymentMethods.online.toLocaleString()}</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-gradient-to-r from-purple-50 to-purple-100 border border-purple-200">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-gradient-to-r from-purple-500 to-purple-600 rounded-full"></div>
                  <span className="text-sm font-medium">Cash Payments</span>
                </div>
                <span className="font-bold text-purple-600">₹{paymentMethods.cash.toLocaleString()}</span>
              </div>
              <div className="pt-3 border-t border-gray-200">
                <div className="flex items-center justify-between font-bold p-3 rounded-lg bg-gradient-to-r from-gray-50 to-gray-100 border border-gray-200">
                  <span>Total</span>
                  <span className="bg-gradient-to-r from-gray-700 to-gray-900 bg-clip-text text-transparent">₹{(paymentMethods.online + paymentMethods.cash).toLocaleString()}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-white/70 backdrop-blur-sm">
          <CardHeader className="bg-gradient-to-r from-emerald-500 to-emerald-600 text-white rounded-t-lg">
            <CardTitle className="text-lg text-white">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 p-6">
            <Button className="w-full justify-start bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white">
              <Download className="w-4 h-4 mr-2" />
              Export Payment Report
            </Button>
            <Button className="w-full justify-start bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white">
              <AlertCircle className="w-4 h-4 mr-2" />
              Send Rent Reminders
            </Button>
            <Button className="w-full justify-start bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white">
              <CheckCircle className="w-4 h-4 mr-2" />
              Bulk Approve Payments
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Payments Table */}
      <Card className="border-0 shadow-lg bg-white/70 backdrop-blur-sm">
        <CardHeader className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-t-lg">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-white">Payment Records</CardTitle>
              <CardDescription className="text-indigo-100">Detailed view of all rent payments</CardDescription>
            </div>
            <div className="flex items-center space-x-2">
              <Select 
                value={filter.status} 
                onValueChange={(value) => setFilter(prev => ({ ...prev, status: value }))}
              >
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                </SelectContent>
              </Select>
              
              <Select 
                value={filter.month.toString()} 
                onValueChange={(value) => setFilter(prev => ({ ...prev, month: value === 'all' ? 'all' : parseInt(value) }))}
              >
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Months</SelectItem>
                  {Array.from({ length: 12 }, (_, i) => (
                    <SelectItem key={i + 1} value={(i + 1).toString()}>
                      {new Date(0, i).toLocaleDateString('en', { month: 'long' })}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select 
                value={filter.year.toString()} 
                onValueChange={(value) => setFilter(prev => ({ ...prev, year: value === 'all' ? 'all' : parseInt(value) }))}
              >
                <SelectTrigger className="w-24">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="2024">2024</SelectItem>
                  <SelectItem value="2025">2025</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredPayments.length === 0 ? (
            <div className="text-center py-8">
              <IndianRupee className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No payments found</h3>
              <p className="text-gray-600">No payments match your current filters</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredPayments.map(payment => (
                <PaymentRecord key={payment.id} payment={payment} />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function PaymentRecord({ payment }) {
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

  const getMethodBadge = (method) => {
    switch (method) {
      case 'online':
        return <Badge className="bg-blue-100 text-blue-800">Online</Badge>
      case 'cash':
        return <Badge className="bg-purple-100 text-purple-800">Cash</Badge>
      default:
        return <Badge variant="secondary">{method}</Badge>
    }
  }

  return (
    <div className="flex items-center justify-between p-4 border rounded-lg hover:shadow-md transition-all duration-300 bg-gradient-to-r from-white to-gray-50 hover:from-gray-50 hover:to-gray-100">
      <div className="flex items-center space-x-4">
        <div className={`p-2 rounded-lg ${payment.status === 'paid' ? 'bg-gradient-to-r from-green-100 to-green-200 border border-green-300' : 'bg-gradient-to-r from-yellow-100 to-yellow-200 border border-yellow-300'}`}>
          {payment.status === 'paid' ? (
            <CheckCircle className="w-5 h-5 text-green-600" />
          ) : (
            <Clock className="w-5 h-5 text-yellow-600" />
          )}
        </div>
        <div>
          <div className="flex items-center space-x-2 mb-1">
            <h4 className="font-medium text-gray-900">
              {new Date(0, payment.month - 1).toLocaleDateString('en', { month: 'long' })} {payment.year}
            </h4>
            {getPaymentStatusBadge(payment.status)}
            {getMethodBadge(payment.paymentMethod)}
          </div>
          <div className="flex items-center space-x-4 text-sm text-gray-600">
            <span>Tenant ID: {payment.tenantId.substring(0, 8)}...</span>
            <span>Room: {payment.roomId?.split('_').pop() || 'N/A'}</span>
            <span>Submitted: {new Date(payment.createdAt).toLocaleDateString()}</span>
          </div>
        </div>
      </div>
      
      <div className="text-right">
        <div className="font-semibold text-lg text-gray-900">
          ₹{payment.amount.toLocaleString()}
        </div>
        {payment.receiptUrl && (
          <Button variant="outline" size="sm" className="mt-2 bg-gradient-to-r from-white to-gray-50 hover:from-blue-50 hover:to-blue-100 border-blue-200">
            View Receipt
          </Button>
        )}
      </div>
    </div>
  )
}