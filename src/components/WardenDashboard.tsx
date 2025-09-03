import React, { useState, useEffect } from 'react'
import { Shield, Users, IndianRupee, MessageSquare, LogOut, CheckCircle, Clock, AlertCircle } from 'lucide-react'
import { Button } from './ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card'
import { Badge } from './ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs'
import { projectId } from '../utils/supabase/info'
import { ComplaintManager } from './ComplaintManager'

export function WardenDashboard({ userData, accessToken, onSignOut }) {
  const [branch, setBranch] = useState(null)
  const [rooms, setRooms] = useState([])
  const [payments, setPayments] = useState([])
  const [complaints, setComplaints] = useState([])
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    totalRooms: 0,
    occupiedBeds: 0,
    totalBeds: 0,
    pendingPayments: 0,
    openComplaints: 0
  })

  useEffect(() => {
    fetchBranchData()
  }, [])

  const fetchBranchData = async () => {
    try {
      // Fetch branch details
      const branchResponse = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-b5fd307c/branches`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          }
        }
      )

      if (branchResponse.ok) {
        const { branches } = await branchResponse.json()
        const userBranch = branches[0] // Warden has access to only one branch
        setBranch(userBranch)

        if (userBranch) {
          // Fetch rooms for the branch
          const roomsResponse = await fetch(
            `https://${projectId}.supabase.co/functions/v1/make-server-b5fd307c/rooms/${userBranch.id}`,
            {
              headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
              }
            }
          )

          if (roomsResponse.ok) {
            const { rooms: fetchedRooms } = await roomsResponse.json()
            setRooms(fetchedRooms)

            // Calculate stats
            const totalRooms = fetchedRooms.length
            const totalBeds = fetchedRooms.reduce((sum, room) => sum + room.totalBeds, 0)
            const occupiedBeds = fetchedRooms.reduce((sum, room) => sum + room.occupiedBeds, 0)

            setStats(prev => ({
              ...prev,
              totalRooms,
              totalBeds,
              occupiedBeds
            }))
          }
        }
      }

      // Fetch payments
      const paymentsResponse = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-b5fd307c/rent-payments`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          }
        }
      )

      if (paymentsResponse.ok) {
        const { payments: fetchedPayments } = await paymentsResponse.json()
        setPayments(fetchedPayments)
        
        const pendingPayments = fetchedPayments.filter(p => p.status === 'pending').length
        setStats(prev => ({ ...prev, pendingPayments }))
      }

      // Fetch complaints
      const complaintsResponse = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-b5fd307c/complaints`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          }
        }
      )

      if (complaintsResponse.ok) {
        const { complaints: fetchedComplaints } = await complaintsResponse.json()
        setComplaints(fetchedComplaints)
        
        const openComplaints = fetchedComplaints.filter(c => c.status === 'open').length
        setStats(prev => ({ ...prev, openComplaints }))
      }
    } catch (error) {
      console.error('Error fetching branch data:', error)
    } finally {
      setLoading(false)
    }
  }

  const getOccupancyRate = () => {
    if (stats.totalBeds === 0) return 0
    return Math.round((stats.occupiedBeds / stats.totalBeds) * 100)
  }

  const StatCard = ({ title, value, subtitle, icon: Icon, gradient = "from-blue-500 to-blue-600" }) => (
    <Card className="overflow-hidden border-0 shadow-lg hover:shadow-xl transition-all duration-300">
      <CardContent className="p-0">
        <div className={`bg-gradient-to-br ${gradient} p-6 text-white`}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/80 text-sm font-medium">{title}</p>
              <p className="text-2xl font-bold text-white">{value}</p>
              {subtitle && <p className="text-white/80 text-xs mt-1">{subtitle}</p>}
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
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (!branch) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="max-w-md w-full">
          <CardContent className="text-center py-12">
            <AlertCircle className="w-12 h-12 text-orange-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">No Branch Assigned</h2>
            <p className="text-gray-600 mb-6">
              You haven't been assigned to any branch yet. Please contact your admin.
            </p>
            <Button onClick={onSignOut}>Sign Out</Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-green-50/30 to-emerald-50">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-md shadow-sm border-b border-white/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-xl bg-gradient-to-br from-green-500 to-emerald-600">
                <Shield className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-semibold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">Warden Dashboard</h1>
                <p className="text-sm text-gray-600">{branch.name} - {userData.name}</p>
              </div>
            </div>
            <Button variant="outline" onClick={onSignOut} className="flex items-center space-x-2 bg-white/50 hover:bg-white/80 border-white/30">
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Branch Info */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Shield className="w-5 h-5" />
              <span>{branch.name}</span>
            </CardTitle>
            <CardDescription>{branch.address}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <h4 className="font-medium text-gray-900 mb-2">Branch Details</h4>
                <p className="text-sm text-gray-600">Total Rooms: {branch.totalRooms}</p>
                <p className="text-sm text-gray-600">Created: {new Date(branch.createdAt).toLocaleDateString()}</p>
              </div>
              <div>
                <h4 className="font-medium text-gray-900 mb-2">Occupancy</h4>
                <p className="text-lg font-semibold text-blue-600">{getOccupancyRate()}%</p>
                <p className="text-sm text-gray-600">{stats.occupiedBeds}/{stats.totalBeds} beds occupied</p>
              </div>
              <div>
                <h4 className="font-medium text-gray-900 mb-2">Amenities</h4>
                <div className="flex flex-wrap gap-1">
                  {branch.amenities && branch.amenities.slice(0, 4).map(amenity => (
                    <Badge key={amenity} variant="secondary" className="text-xs">
                      {amenity}
                    </Badge>
                  ))}
                  {branch.amenities && branch.amenities.length > 4 && (
                    <Badge variant="secondary" className="text-xs">
                      +{branch.amenities.length - 4}
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            title="Total Rooms"
            value={stats.totalRooms}
            subtitle={`${stats.totalBeds} beds total`}
            icon={Users}
            gradient="from-blue-500 to-blue-600"
          />
          <StatCard
            title="Occupancy Rate"
            value={`${getOccupancyRate()}%`}
            subtitle={`${stats.occupiedBeds} occupied`}
            icon={Users}
            gradient="from-emerald-500 to-emerald-600"
          />
          <StatCard
            title="Pending Payments"
            value={stats.pendingPayments}
            subtitle="Awaiting approval"
            icon={IndianRupee}
            gradient="from-amber-500 to-orange-500"
          />
          <StatCard
            title="Open Complaints"
            value={stats.openComplaints}
            subtitle="Need attention"
            icon={MessageSquare}
            gradient="from-red-500 to-red-600"
          />
        </div>

        {/* Main Content */}
        <Tabs defaultValue="rooms" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3 bg-white/70 backdrop-blur-sm border border-white/30 shadow-lg">
            <TabsTrigger value="rooms" className="flex items-center space-x-2 data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-blue-600 data-[state=active]:text-white">
              <Users className="w-4 h-4" />
              <span>Rooms</span>
            </TabsTrigger>
            <TabsTrigger value="payments" className="flex items-center space-x-2 data-[state=active]:bg-gradient-to-r data-[state=active]:from-emerald-500 data-[state=active]:to-emerald-600 data-[state=active]:text-white">
              <IndianRupee className="w-4 h-4" />
              <span>Payments</span>
            </TabsTrigger>
            <TabsTrigger value="complaints" className="flex items-center space-x-2 data-[state=active]:bg-gradient-to-r data-[state=active]:from-orange-500 data-[state=active]:to-red-500 data-[state=active]:text-white">
              <MessageSquare className="w-4 h-4" />
              <span>Complaints</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="rooms" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Room Management</CardTitle>
                <CardDescription>Manage beds and tenant check-in/check-out</CardDescription>
              </CardHeader>
              <CardContent>
                {rooms.length === 0 ? (
                  <div className="text-center py-8">
                    <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No rooms found</h3>
                    <p className="text-gray-600">Rooms will appear here once they are added to your branch</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {rooms.map(room => (
                      <RoomCard key={room.id} room={room} />
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="payments" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Payment Management</CardTitle>
                <CardDescription>Approve cash payments and track rent collection</CardDescription>
              </CardHeader>
              <CardContent>
                {payments.length === 0 ? (
                  <div className="text-center py-8">
                    <IndianRupee className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No payments yet</h3>
                    <p className="text-gray-600">Payment records will appear here</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {payments.map(payment => (
                      <PaymentCard key={payment.id} payment={payment} />
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="complaints" className="space-y-6">
            <ComplaintManager 
              accessToken={accessToken}
              userRole="warden"
            />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}

function RoomCard({ room }) {
  const getBedStatusColor = (isOccupied) => {
    return isOccupied ? 'bg-red-100 text-red-800 border-red-200' : 'bg-green-100 text-green-800 border-green-200'
  }

  return (
    <Card className="hover:shadow-lg transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Room {room.roomNumber}</CardTitle>
          <Badge variant="outline">{room.type}</Badge>
        </div>
        <CardDescription>₹{room.rent.toLocaleString()}/month</CardDescription>
      </CardHeader>

      <CardContent className="space-y-3">
        {/* Bed Status */}
        <div>
          <div className="text-sm font-medium text-gray-700 mb-2">Bed Status</div>
          <div className="grid grid-cols-2 gap-2">
            {room.beds && room.beds.map((bed) => (
              <div
                key={bed.id}
                className={`p-2 rounded-lg border text-center text-xs font-medium ${getBedStatusColor(bed.isOccupied)}`}
              >
                Bed {bed.bedNumber}: {bed.isOccupied ? 'Occupied' : 'Vacant'}
              </div>
            ))}
          </div>
        </div>

        {/* Amenities */}
        {room.amenities && room.amenities.length > 0 && (
          <div>
            <div className="text-sm font-medium text-gray-700 mb-2">Amenities</div>
            <div className="flex flex-wrap gap-1">
              {room.amenities.slice(0, 3).map(amenity => (
                <Badge key={amenity} variant="secondary" className="text-xs">
                  {amenity}
                </Badge>
              ))}
              {room.amenities.length > 3 && (
                <Badge variant="secondary" className="text-xs">
                  +{room.amenities.length - 3}
                </Badge>
              )}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="pt-2">
          <Button variant="outline" size="sm" className="w-full">
            Manage Tenants
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

function PaymentCard({ payment }) {
  const getPaymentStatusBadge = (status) => {
    switch (status) {
      case 'paid':
        return <Badge className="bg-green-100 text-green-800">Paid</Badge>
      case 'pending':
        return <Badge className="bg-yellow-100 text-yellow-800">Pending Approval</Badge>
      default:
        return <Badge variant="secondary">{status}</Badge>
    }
  }

  return (
    <div className="flex items-center justify-between p-4 border rounded-lg">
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
        {payment.status === 'pending' && payment.paymentMethod === 'cash' && (
          <Button size="sm" className="mt-2">
            Approve
          </Button>
        )}
      </div>
    </div>
  )
}