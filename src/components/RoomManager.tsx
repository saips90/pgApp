import React, { useState, useEffect } from 'react'
import { ArrowLeft, Plus, Bed, Users, IndianRupee, MapPin, Settings } from 'lucide-react'
import { Button } from './ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog'
import { Badge } from './ui/badge'
import { Checkbox } from './ui/checkbox'
import { projectId } from '../utils/supabase/info'

export function RoomManager({ branch, accessToken, onBack }) {
  const [rooms, setRooms] = useState([])
  const [loading, setLoading] = useState(true)
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [createLoading, setCreateLoading] = useState(false)
  const [formData, setFormData] = useState({
    roomNumber: '',
    type: '2-sharing',
    rent: '',
    totalBeds: '2',
    amenities: []
  })

  const roomTypes = [
    { value: '1-sharing', label: '1 Sharing', beds: 1 },
    { value: '2-sharing', label: '2 Sharing', beds: 2 },
    { value: '3-sharing', label: '3 Sharing', beds: 3 },
    { value: '4-sharing', label: '4 Sharing', beds: 4 }
  ]

  const roomAmenities = [
    'AC', 'Non-AC', 'TV', 'WiFi', 'Balcony', 'Attached Bathroom',
    'Window', 'Cupboard', 'Study Table', 'Chair', 'Fan'
  ]

  useEffect(() => {
    fetchRooms()
  }, [])

  useEffect(() => {
    // Update beds when room type changes
    const selectedType = roomTypes.find(type => type.value === formData.type)
    if (selectedType) {
      setFormData(prev => ({ ...prev, totalBeds: selectedType.beds.toString() }))
    }
  }, [formData.type])

  const fetchRooms = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-b5fd307c/rooms/${branch.id}`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          }
        }
      )

      if (response.ok) {
        const { rooms: fetchedRooms } = await response.json()
        setRooms(fetchedRooms)
      }
    } catch (error) {
      console.error('Error fetching rooms:', error)
    } finally {
      setLoading(false)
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

  const handleCreateRoom = async (e) => {
    e.preventDefault()
    setCreateLoading(true)

    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-b5fd307c/rooms`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            ...formData,
            branchId: branch.id,
            rent: parseFloat(formData.rent),
            totalBeds: parseInt(formData.totalBeds)
          })
        }
      )

      if (response.ok) {
        setIsCreateOpen(false)
        setFormData({
          roomNumber: '',
          type: '2-sharing',
          rent: '',
          totalBeds: '2',
          amenities: []
        })
        fetchRooms()
        alert('Room created successfully!')
      } else {
        const { error } = await response.json()
        alert('Failed to create room: ' + error)
      }
    } catch (error) {
      console.error('Error creating room:', error)
      alert('An error occurred while creating the room')
    } finally {
      setCreateLoading(false)
    }
  }

  const getBedStatusColor = (isOccupied) => {
    return isOccupied ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
  }

  const getOccupancyStats = () => {
    const totalBeds = rooms.reduce((sum, room) => sum + room.totalBeds, 0)
    const occupiedBeds = rooms.reduce((sum, room) => sum + room.occupiedBeds, 0)
    const occupancyRate = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0
    
    return { totalBeds, occupiedBeds, occupancyRate }
  }

  const stats = getOccupancyStats()

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button variant="outline" size="sm" onClick={onBack}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h2 className="text-2xl font-bold text-gray-900">{branch.name}</h2>
            <div className="flex items-center space-x-2 text-gray-600">
              <MapPin className="w-4 h-4" />
              <p>{branch.address}</p>
            </div>
          </div>
        </div>

        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button className="flex items-center space-x-2">
              <Plus className="w-4 h-4" />
              <span>Add Room</span>
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Create New Room</DialogTitle>
              <DialogDescription>
                Add a new room to {branch.name}
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleCreateRoom} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="roomNumber">Room Number</Label>
                  <Input
                    id="roomNumber"
                    placeholder="e.g., 101"
                    value={formData.roomNumber}
                    onChange={(e) => handleInputChange('roomNumber', e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="type">Room Type</Label>
                  <Select value={formData.type} onValueChange={(value) => handleInputChange('type', value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {roomTypes.map(type => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="rent">Monthly Rent (₹)</Label>
                  <Input
                    id="rent"
                    type="number"
                    placeholder="e.g., 8000"
                    value={formData.rent}
                    onChange={(e) => handleInputChange('rent', e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="totalBeds">Total Beds</Label>
                  <Input
                    id="totalBeds"
                    type="number"
                    value={formData.totalBeds}
                    onChange={(e) => handleInputChange('totalBeds', e.target.value)}
                    min="1"
                    max="4"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Room Amenities</Label>
                <div className="grid grid-cols-2 gap-2 max-h-32 overflow-y-auto">
                  {roomAmenities.map(amenity => (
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
                <Button type="submit" disabled={createLoading} className="flex-1">
                  {createLoading ? 'Creating...' : 'Create Room'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Rooms</p>
                <p className="text-2xl font-bold text-gray-900">{rooms.length}</p>
              </div>
              <Bed className="w-8 h-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Beds</p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalBeds}</p>
              </div>
              <Users className="w-8 h-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Occupied</p>
                <p className="text-2xl font-bold text-gray-900">{stats.occupiedBeds}</p>
              </div>
              <Users className="w-8 h-8 text-orange-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Occupancy Rate</p>
                <p className="text-2xl font-bold text-gray-900">{stats.occupancyRate}%</p>
              </div>
              <IndianRupee className="w-8 h-8 text-purple-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Rooms Grid */}
      {rooms.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Bed className="w-12 h-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No rooms yet</h3>
            <p className="text-gray-600 text-center mb-6 max-w-sm">
              Start by adding rooms to this branch. You can manage beds and tenants after creating rooms.
            </p>
            <Button onClick={() => setIsCreateOpen(true)} className="flex items-center space-x-2">
              <Plus className="w-4 h-4" />
              <span>Add Your First Room</span>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {rooms.map(room => (
            <RoomCard key={room.id} room={room} />
          ))}
        </div>
      )}
    </div>
  )
}

function RoomCard({ room }) {
  const getBedStatusColor = (isOccupied) => {
    return isOccupied ? 'bg-red-100 text-red-800 border-red-200' : 'bg-green-100 text-green-800 border-green-200'
  }

  const getOccupancyColor = () => {
    const rate = (room.occupiedBeds / room.totalBeds) * 100
    if (rate === 100) return 'text-red-600'
    if (rate >= 50) return 'text-orange-600'
    return 'text-green-600'
  }

  return (
    <Card className="hover:shadow-lg transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Room {room.roomNumber}</CardTitle>
          <Badge variant="outline">{room.type}</Badge>
        </div>
        <div className="flex items-center justify-between">
          <CardDescription>₹{room.rent.toLocaleString()}/month</CardDescription>
          <span className={`text-sm font-medium ${getOccupancyColor()}`}>
            {room.occupiedBeds}/{room.totalBeds} occupied
          </span>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Bed Status */}
        <div>
          <div className="text-sm font-medium text-gray-700 mb-2">Bed Status</div>
          <div className="grid grid-cols-2 gap-2">
            {room.beds && room.beds.map((bed, index) => (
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
          <Button variant="outline" size="sm" className="w-full flex items-center space-x-2">
            <Settings className="w-4 h-4" />
            <span>Manage Room</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}