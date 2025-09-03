import React, { useState, useEffect } from 'react'
import { Plus, Building, MapPin, Bed, Users, Eye, Settings, UserPlus, Shield } from 'lucide-react'
import { Button } from './ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { Textarea } from './ui/textarea'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog'
import { Badge } from './ui/badge'
import { Checkbox } from './ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import { projectId } from '../utils/supabase/info'
import { RoomManager } from './RoomManager'

export function BranchManager({ branches, accessToken, onBranchesUpdate }) {
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [isAssignWardenOpen, setIsAssignWardenOpen] = useState(false)
  const [selectedBranch, setSelectedBranch] = useState(null)
  const [selectedBranchForWarden, setSelectedBranchForWarden] = useState(null)
  const [availableWardens, setAvailableWardens] = useState([])
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    address: '',
    totalRooms: '',
    amenities: []
  })
  const [wardenAssignment, setWardenAssignment] = useState({
    wardenId: '',
    wardenEmail: ''
  })

  const availableAmenities = [
    'WiFi', 'AC', 'TV', 'Laundry', 'Kitchen', 'Parking', 'Security', 'CCTV',
    'Power Backup', 'Water Purifier', 'Mess', 'Gym', 'Common Area'
  ]

  useEffect(() => {
    if (isAssignWardenOpen) {
      fetchAvailableWardens()
    }
  }, [isAssignWardenOpen])

  const fetchAvailableWardens = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-b5fd307c/users/wardens`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          }
        }
      )

      if (response.ok) {
        const { wardens } = await response.json()
        setAvailableWardens(wardens || [])
      }
    } catch (error) {
      console.error('Error fetching wardens:', error)
    }
  }

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const toggleAmenity = (amenity) => {
    setFormData(prev => ({
      ...prev,
      amenities: prev.amenities.includes(amenity)
        ? prev.amenities.filter(a => a !== amenity)
        : [...prev.amenities, amenity]
    }))
  }

  const handleCreateBranch = async (e) => {
    e.preventDefault()
    setLoading(true)

    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-b5fd307c/branches`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            ...formData,
            totalRooms: parseInt(formData.totalRooms)
          })
        }
      )

      if (response.ok) {
        setIsCreateOpen(false)
        setFormData({
          name: '',
          address: '',
          totalRooms: '',
          amenities: []
        })
        onBranchesUpdate()
        alert('Branch created successfully!')
      } else {
        const { error } = await response.json()
        alert('Failed to create branch: ' + error)
      }
    } catch (error) {
      console.error('Error creating branch:', error)
      alert('An error occurred while creating the branch')
    } finally {
      setLoading(false)
    }
  }

  const handleAssignWarden = async (e) => {
    e.preventDefault()
    setLoading(true)

    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-b5fd307c/branches/${selectedBranchForWarden.id}/assign-warden`,
        {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            wardenId: wardenAssignment.wardenId,
            wardenEmail: wardenAssignment.wardenEmail
          })
        }
      )

      if (response.ok) {
        setIsAssignWardenOpen(false)
        setWardenAssignment({ wardenId: '', wardenEmail: '' })
        setSelectedBranchForWarden(null)
        onBranchesUpdate()
        alert('Warden assigned successfully!')
      } else {
        const { error } = await response.json()
        alert('Failed to assign warden: ' + error)
      }
    } catch (error) {
      console.error('Error assigning warden:', error)
      alert('An error occurred while assigning the warden')
    } finally {
      setLoading(false)
    }
  }

  if (selectedBranch) {
    return (
      <RoomManager 
        branch={selectedBranch}
        accessToken={accessToken}
        onBack={() => setSelectedBranch(null)}
      />
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Branch Management</h2>
          <p className="text-gray-600">Manage your PG branches and properties</p>
        </div>

        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white shadow-lg">
              <Plus className="w-4 h-4" />
              <span>Add Branch</span>
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Create New Branch</DialogTitle>
              <DialogDescription>
                Add a new PG branch to your portfolio
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleCreateBranch} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Branch Name</Label>
                <Input
                  id="name"
                  placeholder="e.g., Downtown Boys PG"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">Address</Label>
                <Textarea
                  id="address"
                  placeholder="Enter complete address"
                  value={formData.address}
                  onChange={(e) => handleInputChange('address', e.target.value)}
                  rows={3}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="totalRooms">Total Rooms</Label>
                <Input
                  id="totalRooms"
                  type="number"
                  placeholder="Number of rooms"
                  value={formData.totalRooms}
                  onChange={(e) => handleInputChange('totalRooms', e.target.value)}
                  min="1"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label>Amenities</Label>
                <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto">
                  {availableAmenities.map(amenity => (
                    <div key={amenity} className="flex items-center space-x-2">
                      <Checkbox
                        id={amenity}
                        checked={formData.amenities.includes(amenity)}
                        onCheckedChange={() => toggleAmenity(amenity)}
                      />
                      <Label htmlFor={amenity} className="text-sm">{amenity}</Label>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex space-x-3 pt-4">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsCreateOpen(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={loading} className="flex-1">
                  {loading ? 'Creating...' : 'Create Branch'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog open={isAssignWardenOpen} onOpenChange={setIsAssignWardenOpen}>
          <DialogTrigger asChild>
            <Button className="hidden" />
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Assign Warden</DialogTitle>
              <DialogDescription>
                Assign a warden to the selected branch
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleAssignWarden} className="space-y-4">
              <div className="space-y-2">
                <Label>Warden</Label>
                <Select value={wardenAssignment.wardenId} onValueChange={(value) => setWardenAssignment({ wardenId: value, wardenEmail: availableWardens.find(warden => warden.id === value)?.email || '' })}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {availableWardens.map(warden => (
                      <SelectItem key={warden.id} value={warden.id}>
                        {warden.name} ({warden.email})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex space-x-3 pt-4">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsAssignWardenOpen(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={loading} className="flex-1">
                  {loading ? 'Assigning...' : 'Assign Warden'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Branches Grid */}
      {branches.length === 0 ? (
        <Card className="border-0 shadow-lg bg-white">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <div className="p-4 rounded-full bg-blue-600 mb-4">
              <Building className="w-12 h-12 text-white" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No branches yet</h3>
            <p className="text-gray-600 text-center mb-6 max-w-sm">
              Get started by creating your first PG branch. You can add rooms and manage tenants after creation.
            </p>
            <Button onClick={() => setIsCreateOpen(true)} className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white">
              <Plus className="w-4 h-4" />
              <span>Create Your First Branch</span>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {branches.map(branch => (
            <BranchCard 
              key={branch.id}
              branch={branch}
              onViewDetails={() => setSelectedBranch(branch)}
              onAssignWarden={(branch) => {
                setSelectedBranchForWarden(branch)
                setIsAssignWardenOpen(true)
              }}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function BranchCard({ branch, onViewDetails, onAssignWarden }) {
  return (
    <Card className="hover:shadow-xl transition-all duration-300 border-0 shadow-lg bg-white">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg text-gray-800">{branch.name}</CardTitle>
          <div className="p-2 rounded-lg bg-blue-600">
            <Building className="w-5 h-5 text-white" />
          </div>
        </div>
        <div className="flex items-start space-x-2">
          <MapPin className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
          <CardDescription className="text-sm text-gray-600">{branch.address}</CardDescription>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Warden Status */}
        <div className="flex items-center justify-between p-3 rounded-lg bg-gray-50 border border-gray-200">
          <div className="flex items-center space-x-2">
            <Shield className="w-4 h-4 text-gray-600" />
            <span className="text-sm font-medium text-gray-700">Warden</span>
          </div>
          {branch.wardenName ? (
            <Badge className="bg-green-600 text-white text-xs">
              {branch.wardenName}
            </Badge>
          ) : (
            <Badge variant="outline" className="text-xs border-orange-300 text-orange-700 bg-orange-50">
              Not Assigned
            </Badge>
          )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4">
          <div className="text-center p-3 rounded-lg bg-blue-50 border border-blue-200">
            <div className="text-2xl font-bold text-blue-600">{branch.totalRooms}</div>
            <div className="text-xs text-gray-600">Total Rooms</div>
          </div>
          <div className="text-center p-3 rounded-lg bg-green-50 border border-green-200">
            <div className="text-2xl font-bold text-green-600">85%</div>
            <div className="text-xs text-gray-600">Occupancy</div>
          </div>
        </div>

        {/* Amenities */}
        {branch.amenities && branch.amenities.length > 0 && (
          <div>
            <div className="text-sm font-medium text-gray-700 mb-2">Amenities</div>
            <div className="flex flex-wrap gap-1">
              {branch.amenities.slice(0, 4).map(amenity => (
                <Badge key={amenity} variant="secondary" className="text-xs bg-gray-200 text-gray-700 hover:bg-gray-300">
                  {amenity}
                </Badge>
              ))}
              {branch.amenities.length > 4 && (
                <Badge variant="secondary" className="text-xs bg-gray-200 text-gray-700">
                  +{branch.amenities.length - 4} more
                </Badge>
              )}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="pt-2 space-y-2">
          <Button 
            variant="outline" 
            size="sm" 
            className="w-full flex items-center space-x-2 bg-white hover:bg-blue-50 border-blue-200 hover:border-blue-300 text-gray-700"
            onClick={(e) => {
              e.stopPropagation()
              onViewDetails()
            }}
          >
            <Eye className="w-4 h-4" />
            <span>Manage Rooms</span>
          </Button>
          
          {!branch.wardenName && (
            <Button 
              variant="outline" 
              size="sm" 
              className="w-full flex items-center space-x-2 bg-white hover:bg-orange-50 border-orange-200 hover:border-orange-300 text-gray-700"
              onClick={(e) => {
                e.stopPropagation()
                onAssignWarden(branch)
              }}
            >
              <UserPlus className="w-4 h-4" />
              <span>Assign Warden</span>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}