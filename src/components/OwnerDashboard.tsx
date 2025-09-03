import React, { useState, useEffect } from 'react'
import { Building, Plus, Users, IndianRupee, AlertCircle, LogOut, Eye, Settings } from 'lucide-react'
import { Button } from './ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card'
import { Badge } from './ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs'
import { projectId } from '../utils/supabase/info'
import { BranchManager } from './BranchManager'
import { RentCollectionDashboard } from './RentCollectionDashboard'
import { ComplaintManager } from './ComplaintManager'

export function OwnerDashboard({ userData, accessToken, onSignOut }) {
  const [branches, setBranches] = useState([])
  const [selectedBranch, setSelectedBranch] = useState(null)
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    totalBranches: 0,
    totalRooms: 0,
    occupiedBeds: 0,
    totalBeds: 0,
    monthlyRevenue: 0,
    pendingComplaints: 0
  })

  useEffect(() => {
    fetchBranches()
  }, [])

  const fetchBranches = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-b5fd307c/branches`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          }
        }
      )

      if (response.ok) {
        const { branches: fetchedBranches } = await response.json()
        setBranches(fetchedBranches)
        
        // Calculate stats
        let totalRooms = 0
        let totalBeds = 0
        let occupiedBeds = 0

        for (const branch of fetchedBranches) {
          const roomsResponse = await fetch(
            `https://${projectId}.supabase.co/functions/v1/make-server-b5fd307c/rooms/${branch.id}`,
            {
              headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
              }
            }
          )

          if (roomsResponse.ok) {
            const { rooms } = await roomsResponse.json()
            totalRooms += rooms.length
            
            rooms.forEach(room => {
              totalBeds += room.totalBeds
              occupiedBeds += room.occupiedBeds
            })
          }
        }

        setStats(prev => ({
          ...prev,
          totalBranches: fetchedBranches.length,
          totalRooms,
          totalBeds,
          occupiedBeds
        }))
      }
    } catch (error) {
      console.error('Error fetching branches:', error)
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
              <p className="text-blue-100 text-sm font-medium">{title}</p>
              <p className="text-2xl font-bold text-white">{value}</p>
              {subtitle && <p className="text-blue-100 text-xs mt-1">{subtitle}</p>}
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-blue-50">
      {/* Header */}
      <div className="bg-white/90 backdrop-blur-md shadow-sm border-b border-white/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600">
                <Building className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-semibold bg-gradient-to-r from-slate-800 to-slate-600 bg-clip-text text-transparent">Owner Dashboard</h1>
                <p className="text-sm text-slate-600">Welcome back, {userData.name}</p>
              </div>
            </div>
            <Button variant="outline" onClick={onSignOut} className="flex items-center space-x-2 bg-white/60 hover:bg-white/90 border-white/40 text-slate-700">
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            title="Total Branches"
            value={stats.totalBranches}
            icon={Building}
            gradient="from-blue-500 to-blue-600"
          />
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
            subtitle={`${stats.occupiedBeds}/${stats.totalBeds} beds`}
            icon={Users}
            gradient="from-blue-500 to-blue-600"
          />
          <StatCard
            title="Pending Issues"
            value={stats.pendingComplaints}
            subtitle="Complaints to resolve"
            icon={AlertCircle}
            gradient="from-blue-500 to-blue-600"
          />
        </div>

        {/* Main Content */}
        <Tabs defaultValue="branches" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 bg-blue-100 p-1 rounded-lg">
            <TabsTrigger value="branches" className="flex items-center space-x-2 data-[state=active]:bg-blue-600 data-[state=active]:text-white">
              <Building className="w-4 h-4" />
              <span>Branches</span>
            </TabsTrigger>
            <TabsTrigger value="rent" className="flex items-center space-x-2 data-[state=active]:bg-blue-600 data-[state=active]:text-white">
              <IndianRupee className="w-4 h-4" />
              <span>Rent Collection</span>
            </TabsTrigger>
            <TabsTrigger value="complaints" className="flex items-center space-x-2 data-[state=active]:bg-blue-600 data-[state=active]:text-white">
              <AlertCircle className="w-4 h-4" />
              <span>Complaints</span>
            </TabsTrigger>
            <TabsTrigger value="settings" className="flex items-center space-x-2 data-[state=active]:bg-blue-600 data-[state=active]:text-white">
              <Settings className="w-4 h-4" />
              <span>Settings</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="branches" className="space-y-6">
            <BranchManager 
              branches={branches}
              accessToken={accessToken}
              onBranchesUpdate={fetchBranches}
            />
          </TabsContent>

          <TabsContent value="rent" className="space-y-6">
            <RentCollectionDashboard 
              accessToken={accessToken}
              branches={branches}
            />
          </TabsContent>

          <TabsContent value="complaints" className="space-y-6">
            <ComplaintManager 
              accessToken={accessToken}
              userRole="owner"
            />
          </TabsContent>

          <TabsContent value="settings" className="space-y-6">
            <Card className="border-0 shadow-lg bg-blue-100 rounded-lg">
              <CardHeader className="bg-blue-600 text-white rounded-t-lg">
                <CardTitle className="text-white">Account Settings</CardTitle>
                <CardDescription className="text-blue-100">Manage your account preferences and settings</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6 p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="p-4 rounded-lg bg-blue-50 border border-blue-200">
                    <label className="text-sm font-medium text-slate-700 block mb-2">Name</label>
                    <p className="text-slate-900 font-medium">{userData.name}</p>
                  </div>
                  <div className="p-4 rounded-lg bg-blue-50 border border-blue-200">
                    <label className="text-sm font-medium text-slate-700 block mb-2">Email</label>
                    <p className="text-slate-900 font-medium">{userData.email}</p>
                  </div>
                  <div className="p-4 rounded-lg bg-blue-50 border border-blue-200">
                    <label className="text-sm font-medium text-slate-700 block mb-2">Phone</label>
                    <p className="text-slate-900 font-medium">{userData.phone}</p>
                  </div>
                  <div className="p-4 rounded-lg bg-blue-50 border border-blue-200">
                    <label className="text-sm font-medium text-slate-700 block mb-2">Role</label>
                    <Badge className="bg-blue-600 text-white">{userData.role}</Badge>
                  </div>
                </div>
                
                <div className="pt-4 border-t border-blue-200">
                  <h3 className="text-lg font-medium text-slate-900 mb-4">Quick Actions</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Button className="bg-blue-600 hover:bg-blue-700 text-white">
                      <Settings className="w-4 h-4 mr-2" />
                      Update Profile
                    </Button>
                    <Button variant="outline" className="border-blue-200 hover:bg-blue-50 text-slate-700">
                      <Eye className="w-4 h-4 mr-2" />
                      View Activity Log
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}