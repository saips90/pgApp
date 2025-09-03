import React, { useState, useEffect } from 'react'
import { MessageSquare, Clock, CheckCircle, AlertTriangle, User, Calendar } from 'lucide-react'
import { Button } from './ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card'
import { Badge } from './ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog'
import { projectId } from '../utils/supabase/info'

export function ComplaintManager({ accessToken, userRole }) {
  const [complaints, setComplaints] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [selectedComplaint, setSelectedComplaint] = useState(null)
  const [updateLoading, setUpdateLoading] = useState(false)

  useEffect(() => {
    fetchComplaints()
  }, [])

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

  const updateComplaintStatus = async (complaintId, newStatus) => {
    setUpdateLoading(true)
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-b5fd307c/complaints/${complaintId}`,
        {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ status: newStatus })
        }
      )

      if (response.ok) {
        fetchComplaints()
        setSelectedComplaint(null)
        alert('Complaint status updated successfully!')
      } else {
        const { error } = await response.json()
        alert('Failed to update complaint: ' + error)
      }
    } catch (error) {
      console.error('Error updating complaint:', error)
      alert('An error occurred while updating the complaint')
    } finally {
      setUpdateLoading(false)
    }
  }

  const getFilteredComplaints = () => {
    if (filter === 'all') return complaints
    return complaints.filter(complaint => complaint.status === filter)
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'open':
        return <AlertTriangle className="w-4 h-4 text-red-500" />
      case 'in-progress':
        return <Clock className="w-4 h-4 text-yellow-500" />
      case 'resolved':
        return <CheckCircle className="w-4 h-4 text-green-500" />
      default:
        return <MessageSquare className="w-4 h-4 text-gray-500" />
    }
  }

  const getStatusBadge = (status) => {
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

  const getCategoryColor = (category) => {
    const colors = {
      maintenance: 'bg-blue-100 text-blue-800',
      cleaning: 'bg-purple-100 text-purple-800',
      electrical: 'bg-yellow-100 text-yellow-800',
      plumbing: 'bg-cyan-100 text-cyan-800',
      other: 'bg-gray-100 text-gray-800'
    }
    return colors[category] || colors.other
  }

  const getStatsCounts = () => {
    return {
      total: complaints.length,
      open: complaints.filter(c => c.status === 'open').length,
      inProgress: complaints.filter(c => c.status === 'in-progress').length,
      resolved: complaints.filter(c => c.status === 'resolved').length
    }
  }

  const stats = getStatsCounts()
  const filteredComplaints = getFilteredComplaints()

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="overflow-hidden border-0 shadow-lg bg-white/70 backdrop-blur-sm">
          <CardContent className="p-0">
            <div className="bg-gradient-to-br from-blue-500 to-blue-600 p-4 text-white">
              <div className="flex items-center space-x-3">
                <div className="p-2 rounded-lg bg-white/20 backdrop-blur-sm">
                  <MessageSquare className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-sm text-blue-100">Total</p>
                  <p className="text-2xl font-bold text-white">{stats.total}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="overflow-hidden border-0 shadow-lg bg-white/70 backdrop-blur-sm">
          <CardContent className="p-0">
            <div className="bg-gradient-to-br from-red-500 to-red-600 p-4 text-white">
              <div className="flex items-center space-x-3">
                <div className="p-2 rounded-lg bg-white/20 backdrop-blur-sm">
                  <AlertTriangle className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-sm text-red-100">Open</p>
                  <p className="text-2xl font-bold text-white">{stats.open}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="overflow-hidden border-0 shadow-lg bg-white/70 backdrop-blur-sm">
          <CardContent className="p-0">
            <div className="bg-gradient-to-br from-amber-500 to-yellow-500 p-4 text-white">
              <div className="flex items-center space-x-3">
                <div className="p-2 rounded-lg bg-white/20 backdrop-blur-sm">
                  <Clock className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-sm text-amber-100">In Progress</p>
                  <p className="text-2xl font-bold text-white">{stats.inProgress}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="overflow-hidden border-0 shadow-lg bg-white/70 backdrop-blur-sm">
          <CardContent className="p-0">
            <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 p-4 text-white">
              <div className="flex items-center space-x-3">
                <div className="p-2 rounded-lg bg-white/20 backdrop-blur-sm">
                  <CheckCircle className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-sm text-emerald-100">Resolved</p>
                  <p className="text-2xl font-bold text-white">{stats.resolved}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Complaints List */}
      <Card className="border-0 shadow-lg bg-white/70 backdrop-blur-sm">
        <CardHeader className="bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-t-lg">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-white">Complaints Management</CardTitle>
              <CardDescription className="text-orange-100">
                {userRole === 'tenant' 
                  ? 'Track your submitted complaints'
                  : 'Manage and resolve tenant complaints'
                }
              </CardDescription>
            </div>
            <div className="flex items-center space-x-2">
              <Select value={filter} onValueChange={setFilter}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="open">Open</SelectItem>
                  <SelectItem value="in-progress">In Progress</SelectItem>
                  <SelectItem value="resolved">Resolved</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredComplaints.length === 0 ? (
            <div className="text-center py-8">
              <MessageSquare className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {filter === 'all' ? 'No complaints found' : `No ${filter} complaints`}
              </h3>
              <p className="text-gray-600">
                {userRole === 'tenant' 
                  ? 'Your complaints will appear here when you submit them'
                  : 'Complaints from tenants will appear here'
                }
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredComplaints.map(complaint => (
                <ComplaintCard
                  key={complaint.id}
                  complaint={complaint}
                  userRole={userRole}
                  onViewDetails={() => setSelectedComplaint(complaint)}
                  onUpdateStatus={updateComplaintStatus}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Complaint Details Dialog */}
      <Dialog open={!!selectedComplaint} onOpenChange={() => setSelectedComplaint(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              {selectedComplaint && getStatusIcon(selectedComplaint.status)}
              <span>{selectedComplaint?.title}</span>
            </DialogTitle>
            <DialogDescription>
              Complaint details and status management
            </DialogDescription>
          </DialogHeader>

          {selectedComplaint && (
            <div className="space-y-6">
              {/* Complaint Info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-gray-700">Category</Label>
                  <Badge className={`mt-1 ${getCategoryColor(selectedComplaint.category)}`}>
                    {selectedComplaint.category}
                  </Badge>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-700">Status</Label>
                  <div className="mt-1">{getStatusBadge(selectedComplaint.status)}</div>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-700">Created</Label>
                  <p className="text-sm text-gray-900 mt-1">
                    {new Date(selectedComplaint.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-700">Last Updated</Label>
                  <p className="text-sm text-gray-900 mt-1">
                    {new Date(selectedComplaint.updatedAt).toLocaleDateString()}
                  </p>
                </div>
              </div>

              {/* Description */}
              <div>
                <Label className="text-sm font-medium text-gray-700">Description</Label>
                <p className="text-sm text-gray-900 mt-2 p-3 bg-gray-50 rounded-lg">
                  {selectedComplaint.description}
                </p>
              </div>

              {/* Status Update Actions (for warden/owner only) */}
              {userRole !== 'tenant' && selectedComplaint.status !== 'resolved' && (
                <div className="border-t pt-4">
                  <Label className="text-sm font-medium text-gray-700 mb-3 block">
                    Update Status
                  </Label>
                  <div className="flex space-x-2">
                    {selectedComplaint.status === 'open' && (
                      <Button
                        size="sm"
                        onClick={() => updateComplaintStatus(selectedComplaint.id, 'in-progress')}
                        disabled={updateLoading}
                        className="bg-yellow-600 hover:bg-yellow-700"
                      >
                        {updateLoading ? 'Updating...' : 'Mark In Progress'}
                      </Button>
                    )}
                    <Button
                      size="sm"
                      onClick={() => updateComplaintStatus(selectedComplaint.id, 'resolved')}
                      disabled={updateLoading}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      {updateLoading ? 'Updating...' : 'Mark Resolved'}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function ComplaintCard({ complaint, userRole, onViewDetails, onUpdateStatus }) {
  const getStatusIcon = (status) => {
    switch (status) {
      case 'open':
        return <AlertTriangle className="w-4 h-4 text-red-500" />
      case 'in-progress':
        return <Clock className="w-4 h-4 text-yellow-500" />
      case 'resolved':
        return <CheckCircle className="w-4 h-4 text-green-500" />
      default:
        return <MessageSquare className="w-4 h-4 text-gray-500" />
    }
  }

  const getStatusBadge = (status) => {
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

  const getCategoryColor = (category) => {
    const colors = {
      maintenance: 'bg-blue-100 text-blue-800',
      cleaning: 'bg-purple-100 text-purple-800',
      electrical: 'bg-yellow-100 text-yellow-800',
      plumbing: 'bg-cyan-100 text-cyan-800',
      other: 'bg-gray-100 text-gray-800'
    }
    return colors[category] || colors.other
  }

  return (
    <div className="p-4 border rounded-lg hover:shadow-md transition-all duration-300 bg-gradient-to-r from-white to-gray-50 hover:from-gray-50 hover:to-gray-100">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center space-x-3">
          <div className="p-2 rounded-lg bg-gradient-to-r from-gray-100 to-gray-200 border border-gray-300">
            {getStatusIcon(complaint.status)}
          </div>
          <div>
            <h4 className="font-medium text-gray-900">{complaint.title}</h4>
            <div className="flex items-center space-x-2 mt-1">
              <Badge className={`text-xs ${getCategoryColor(complaint.category)}`}>
                {complaint.category}
              </Badge>
              {getStatusBadge(complaint.status)}
            </div>
          </div>
        </div>
        <div className="text-right">
          <p className="text-sm text-gray-600">
            {new Date(complaint.createdAt).toLocaleDateString()}
          </p>
          {complaint.updatedAt !== complaint.createdAt && (
            <p className="text-xs text-gray-500">
              Updated: {new Date(complaint.updatedAt).toLocaleDateString()}
            </p>
          )}
        </div>
      </div>

      <p className="text-sm text-gray-600 mb-3 line-clamp-2">
        {complaint.description}
      </p>

      <div className="flex items-center justify-between">
        <Button variant="outline" size="sm" onClick={onViewDetails}>
          View Details
        </Button>
        
        {userRole !== 'tenant' && complaint.status !== 'resolved' && (
          <div className="flex space-x-2">
            {complaint.status === 'open' && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => onUpdateStatus(complaint.id, 'in-progress')}
                className="bg-gradient-to-r from-amber-50 to-yellow-50 border-amber-300 text-amber-700 hover:from-amber-100 hover:to-yellow-100"
              >
                Start Progress
              </Button>
            )}
            <Button
              size="sm"
              onClick={() => onUpdateStatus(complaint.id, 'resolved')}
              className="bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white"
            >
              Resolve
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

// Helper component for form labels
function Label({ children, className = '' }) {
  return (
    <label className={`block text-sm font-medium text-gray-700 ${className}`}>
      {children}
    </label>
  )
}