import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { Hono } from 'npm:hono'
import { cors } from 'npm:hono/cors'
import { logger } from 'npm:hono/logger'
import { createClient } from 'npm:@supabase/supabase-js@2'
import * as kv from './kv_store.tsx'

const app = new Hono()

app.use('*', cors({
  origin: '*',
  allowHeaders: ['*'],
  allowMethods: ['*'],
}))

app.use('*', logger(console.log))

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
)

// Initialize storage bucket
async function initializeStorage() {
  const bucketName = 'make-b5fd307c-pg-documents'
  const { data: buckets } = await supabase.storage.listBuckets()
  const bucketExists = buckets?.some(bucket => bucket.name === bucketName)
  
  if (!bucketExists) {
    const { error } = await supabase.storage.createBucket(bucketName, {
      public: false,
      allowedMimeTypes: ['image/*', 'application/pdf'],
      fileSizeLimit: 10485760 // 10MB
    })
    if (error) console.log('Bucket creation error:', error)
  }
}

initializeStorage()

// Create test users for demo purposes
async function createTestUsers() {
  console.log('Starting test user creation...')
  
  const testUsers = [
    {
      email: 'owner@test.com',
      password: 'password123',
      role: 'owner',
      name: 'John Owner',
      phone: '+91-9999999999'
    },
    {
      email: 'warden@test.com', 
      password: 'password123',
      role: 'warden',
      name: 'Sarah Warden',
      phone: '+91-8888888888'
    },
    {
      email: 'tenant@test.com',
      password: 'password123', 
      role: 'tenant',
      name: 'Mike Tenant',
      phone: '+91-7777777777'
    }
  ]

  for (const testUser of testUsers) {
    try {
      console.log(`Checking if user exists: ${testUser.email}`)
      const existingUser = await kv.get(`user_email:${testUser.email}`)
      
      if (!existingUser) {
        console.log(`Creating user: ${testUser.email}`)
        
        const { data: user, error } = await supabase.auth.admin.createUser({
          email: testUser.email,
          password: testUser.password,
          user_metadata: testUser,
          email_confirm: true // Auto-confirm email since we don't have email server configured
        })

        if (error) {
          console.log(`Error creating test user ${testUser.email}:`, error)
        } else if (user?.user) {
          console.log(`Successfully created user in Supabase: ${testUser.email}`)
          
          const userData = {
            userId: user.user.id,
            email: testUser.email,
            name: testUser.name,
            role: testUser.role,
            phone: testUser.phone,
            createdAt: new Date().toISOString()
          }
          
          await kv.set(`user:${user.user.id}`, userData)
          await kv.set(`user_email:${testUser.email}`, user.user.id)
          console.log(`Stored user data in KV: ${testUser.email}`)
        } else {
          console.log(`No user returned for: ${testUser.email}`)
        }
      } else {
        console.log(`User already exists: ${testUser.email}`)
      }
    } catch (error) {
      console.log(`Exception creating test user ${testUser.email}:`, error)
    }
  }
  
  console.log('Test user creation completed')
}

createTestUsers()

// Debug endpoint to check user status
app.get('/make-server-b5fd307c/debug/users', async (c) => {
  try {
    const testEmails = ['owner@test.com', 'warden@test.com', 'tenant@test.com']
    const userStatus = {}
    
    for (const email of testEmails) {
      const kvUserId = await kv.get(`user_email:${email}`)
      const kvUserData = kvUserId ? await kv.get(`user:${kvUserId}`) : null
      
      userStatus[email] = {
        kvUserId: kvUserId || 'Not found',
        kvUserData: kvUserData ? 'Found' : 'Not found',
        kvUserDataDetails: kvUserData || null
      }
    }
    
    return c.json({ userStatus })
  } catch (error) {
    console.log('Debug users error:', error)
    return c.json({ error: 'Debug failed', details: error.message })
  }
})

// Force create test users endpoint
app.post('/make-server-b5fd307c/debug/create-users', async (c) => {
  try {
    console.log('Force creating test users...')
    
    const testUsers = [
      {
        email: 'owner@test.com',
        password: 'password123',
        role: 'owner',
        name: 'John Owner',
        phone: '+91-9999999999'
      },
      {
        email: 'warden@test.com', 
        password: 'password123',
        role: 'warden',
        name: 'Sarah Warden',
        phone: '+91-8888888888'
      },
      {
        email: 'tenant@test.com',
        password: 'password123', 
        role: 'tenant',
        name: 'Mike Tenant',
        phone: '+91-7777777777'
      }
    ]

    const results = {}

    for (const testUser of testUsers) {
      try {
        // Delete existing user first
        await kv.del(`user_email:${testUser.email}`)
        
        console.log(`Creating user: ${testUser.email}`)
        
        const { data: user, error } = await supabase.auth.admin.createUser({
          email: testUser.email,
          password: testUser.password,
          user_metadata: testUser,
          email_confirm: true
        })

        if (error) {
          results[testUser.email] = { success: false, error: error.message }
          console.log(`Error creating ${testUser.email}:`, error)
        } else if (user?.user) {
          const userData = {
            userId: user.user.id,
            email: testUser.email,
            name: testUser.name,
            role: testUser.role,
            phone: testUser.phone,
            createdAt: new Date().toISOString()
          }
          
          await kv.set(`user:${user.user.id}`, userData)
          await kv.set(`user_email:${testUser.email}`, user.user.id)
          
          results[testUser.email] = { 
            success: true, 
            userId: user.user.id,
            confirmed: user.user.email_confirmed_at !== null
          }
          console.log(`Created ${testUser.email} with ID: ${user.user.id}`)
        }
      } catch (error) {
        results[testUser.email] = { success: false, error: error.message }
        console.log(`Exception creating ${testUser.email}:`, error)
      }
    }
    
    return c.json({ results })
  } catch (error) {
    console.log('Force create users error:', error)
    return c.json({ error: 'Force create failed', details: error.message })
  }
})

// Complete user registration after Supabase client signup
app.post('/make-server-b5fd307c/auth/complete-signup', async (c) => {
  try {
    const { userId, email, role, name, phone, branchId, address, emergencyContact, profession, reasonForStay } = await c.req.json()
    
    // Store additional user data
    const userData = {
      userId,
      email,
      name,
      role,
      phone,
      branchId: role === 'warden' ? branchId : null,
      createdAt: new Date().toISOString()
    }

    await kv.set(`user:${userId}`, userData)

    // Store tenant-specific data
    if (role === 'tenant') {
      const tenantData = {
        userId,
        address,
        emergencyContact,
        profession,
        reasonForStay,
        status: 'pending', // pending, approved, checked-in, checked-out
        roomId: null,
        bedId: null
      }
      await kv.set(`tenant:${userId}`, tenantData)
    }

    return c.json({ user: userData })
  } catch (error) {
    console.log('Complete signup error:', error)
    return c.json({ error: 'Internal server error during signup completion' }, 500)
  }
})

// User authentication check
app.get('/make-server-b5fd307c/auth/user', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1]
    
    if (!accessToken) {
      return c.json({ error: 'No access token provided' }, 401)
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken)
    
    if (error || !user) {
      return c.json({ error: 'Invalid access token' }, 401)
    }

    // First try to get user data from our KV store
    let userData = await kv.get(`user:${user.id}`)
    
    // If not found in KV store, check if it's in user metadata and migrate it
    if (!userData && user.user_metadata) {
      userData = {
        userId: user.id,
        email: user.email,
        name: user.user_metadata.name,
        role: user.user_metadata.role,
        phone: user.user_metadata.phone,
        branchId: user.user_metadata.branchId || null,
        createdAt: user.created_at
      }
      
      // Store in KV for future use
      await kv.set(`user:${user.id}`, userData)
    }
    
    return c.json({ user: userData || {
      userId: user.id,
      email: user.email,
      name: user.user_metadata?.name || 'Unknown',
      role: user.user_metadata?.role || 'tenant',
      phone: user.user_metadata?.phone || '',
      createdAt: user.created_at
    }})
  } catch (error) {
    console.log('Auth check error:', error)
    return c.json({ error: 'Internal server error during auth check' }, 500)
  }
})

// Branch management
app.post('/make-server-b5fd307c/branches', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1]
    const { data: { user }, error } = await supabase.auth.getUser(accessToken)
    
    if (error || !user) {
      return c.json({ error: 'Unauthorized' }, 401)
    }

    const userData = await kv.get(`user:${user.id}`)
    if (userData?.role !== 'owner') {
      return c.json({ error: 'Only owners can create branches' }, 403)
    }

    const { name, address, totalRooms, amenities } = await c.req.json()
    
    const branchId = `branch_${Date.now()}_${Math.random().toString(36).substring(7)}`
    const branchData = {
      id: branchId,
      name,
      address,
      totalRooms,
      amenities,
      ownerId: user.id,
      createdAt: new Date().toISOString()
    }

    await kv.set(`branch:${branchId}`, branchData)
    
    return c.json({ branch: branchData })
  } catch (error) {
    console.log('Branch creation error:', error)
    return c.json({ error: 'Internal server error during branch creation' }, 500)
  }
})

// Get branches for owner
app.get('/make-server-b5fd307c/branches', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1]
    const { data: { user }, error } = await supabase.auth.getUser(accessToken)
    
    if (error || !user) {
      return c.json({ error: 'Unauthorized' }, 401)
    }

    const userData = await kv.get(`user:${user.id}`)
    
    if (userData?.role === 'owner') {
      const branches = await kv.getByPrefix('branch:')
      const ownerBranches = branches.filter(branch => branch.ownerId === user.id)
      return c.json({ branches: ownerBranches })
    } else if (userData?.role === 'warden') {
      const branch = await kv.get(`branch:${userData.branchId}`)
      return c.json({ branches: branch ? [branch] : [] })
    } else {
      return c.json({ error: 'Access denied' }, 403)
    }
  } catch (error) {
    console.log('Get branches error:', error)
    return c.json({ error: 'Internal server error getting branches' }, 500)
  }
})

// Room management
app.post('/make-server-b5fd307c/rooms', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1]
    const { data: { user }, error } = await supabase.auth.getUser(accessToken)
    
    if (error || !user) {
      return c.json({ error: 'Unauthorized' }, 401)
    }

    const { branchId, roomNumber, type, rent, totalBeds, amenities } = await c.req.json()
    
    const roomId = `room_${branchId}_${roomNumber}`
    const roomData = {
      id: roomId,
      branchId,
      roomNumber,
      type, // '1-sharing', '2-sharing', '3-sharing', '4-sharing'
      rent,
      totalBeds,
      occupiedBeds: 0,
      amenities, // ['AC', 'TV', 'WiFi', 'Balcony']
      createdAt: new Date().toISOString()
    }

    await kv.set(`room:${roomId}`, roomData)
    
    // Create beds for the room
    for (let i = 1; i <= totalBeds; i++) {
      const bedId = `bed_${roomId}_${i}`
      const bedData = {
        id: bedId,
        roomId,
        bedNumber: i,
        isOccupied: false,
        tenantId: null,
        createdAt: new Date().toISOString()
      }
      await kv.set(`bed:${bedId}`, bedData)
    }
    
    return c.json({ room: roomData })
  } catch (error) {
    console.log('Room creation error:', error)
    return c.json({ error: 'Internal server error during room creation' }, 500)
  }
})

// Get rooms for a branch
app.get('/make-server-b5fd307c/rooms/:branchId', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1]
    const { data: { user }, error } = await supabase.auth.getUser(accessToken)
    
    if (error || !user) {
      return c.json({ error: 'Unauthorized' }, 401)
    }

    const branchId = c.req.param('branchId')
    const rooms = await kv.getByPrefix(`room:room_${branchId}`)
    
    // Get bed information for each room
    const roomsWithBeds = await Promise.all(
      rooms.map(async (room) => {
        const beds = await kv.getByPrefix(`bed:bed_${room.id}`)
        return { ...room, beds }
      })
    )
    
    return c.json({ rooms: roomsWithBeds })
  } catch (error) {
    console.log('Get rooms error:', error)
    return c.json({ error: 'Internal server error getting rooms' }, 500)
  }
})

// File upload
app.post('/make-server-b5fd307c/upload', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1]
    const { data: { user }, error } = await supabase.auth.getUser(accessToken)
    
    if (error || !user) {
      return c.json({ error: 'Unauthorized' }, 401)
    }

    const formData = await c.req.formData()
    const file = formData.get('file') as File
    const category = formData.get('category') as string // 'address-proof', 'payment-receipt'
    
    if (!file) {
      return c.json({ error: 'No file provided' }, 400)
    }

    const fileName = `${user.id}/${category}_${Date.now()}_${file.name}`
    const fileBuffer = await file.arrayBuffer()
    
    const { data, error: uploadError } = await supabase.storage
      .from('make-b5fd307c-pg-documents')
      .upload(fileName, fileBuffer, {
        contentType: file.type
      })

    if (uploadError) {
      console.log('File upload error:', uploadError)
      return c.json({ error: 'File upload failed' }, 500)
    }

    // Generate signed URL
    const { data: signedUrlData, error: urlError } = await supabase.storage
      .from('make-b5fd307c-pg-documents')
      .createSignedUrl(fileName, 60 * 60 * 24 * 7) // 7 days

    if (urlError) {
      console.log('Signed URL error:', urlError)
      return c.json({ error: 'Failed to generate file URL' }, 500)
    }

    return c.json({ 
      fileUrl: signedUrlData.signedUrl,
      fileName: data.path 
    })
  } catch (error) {
    console.log('Upload error:', error)
    return c.json({ error: 'Internal server error during upload' }, 500)
  }
})

// Rent payment
app.post('/make-server-b5fd307c/rent-payment', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1]
    const { data: { user }, error } = await supabase.auth.getUser(accessToken)
    
    if (error || !user) {
      return c.json({ error: 'Unauthorized' }, 401)
    }

    const { amount, month, year, paymentMethod, receiptUrl, roomId } = await c.req.json()
    
    const paymentId = `payment_${user.id}_${year}_${month}`
    const paymentData = {
      id: paymentId,
      tenantId: user.id,
      roomId,
      amount,
      month,
      year,
      paymentMethod, // 'online', 'cash'
      receiptUrl,
      status: paymentMethod === 'online' ? 'paid' : 'pending', // pending, paid
      createdAt: new Date().toISOString()
    }

    await kv.set(`payment:${paymentId}`, paymentData)
    
    return c.json({ payment: paymentData })
  } catch (error) {
    console.log('Rent payment error:', error)
    return c.json({ error: 'Internal server error during rent payment' }, 500)
  }
})

// Get rent payments
app.get('/make-server-b5fd307c/rent-payments', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1]
    const { data: { user }, error } = await supabase.auth.getUser(accessToken)
    
    if (error || !user) {
      return c.json({ error: 'Unauthorized' }, 401)
    }

    const userData = await kv.get(`user:${user.id}`)
    
    if (userData?.role === 'tenant') {
      const payments = await kv.getByPrefix('payment:')
      const tenantPayments = payments.filter(payment => payment.tenantId === user.id)
      return c.json({ payments: tenantPayments })
    } else {
      // Owner or warden can see all payments
      const payments = await kv.getByPrefix('payment:')
      return c.json({ payments })
    }
  } catch (error) {
    console.log('Get rent payments error:', error)
    return c.json({ error: 'Internal server error getting rent payments' }, 500)
  }
})

// Complaint management
app.post('/make-server-b5fd307c/complaints', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1]
    const { data: { user }, error } = await supabase.auth.getUser(accessToken)
    
    if (error || !user) {
      return c.json({ error: 'Unauthorized' }, 401)
    }

    const { title, description, category, roomId } = await c.req.json()
    
    const complaintId = `complaint_${Date.now()}_${Math.random().toString(36).substring(7)}`
    const complaintData = {
      id: complaintId,
      tenantId: user.id,
      roomId,
      title,
      description,
      category, // 'maintenance', 'cleaning', 'electrical', 'plumbing', 'other'
      status: 'open', // open, in-progress, resolved
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }

    await kv.set(`complaint:${complaintId}`, complaintData)
    
    return c.json({ complaint: complaintData })
  } catch (error) {
    console.log('Complaint creation error:', error)
    return c.json({ error: 'Internal server error during complaint creation' }, 500)
  }
})

// Get complaints
app.get('/make-server-b5fd307c/complaints', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1]
    const { data: { user }, error } = await supabase.auth.getUser(accessToken)
    
    if (error || !user) {
      return c.json({ error: 'Unauthorized' }, 401)
    }

    const userData = await kv.get(`user:${user.id}`)
    const complaints = await kv.getByPrefix('complaint:')
    
    if (userData?.role === 'tenant') {
      const tenantComplaints = complaints.filter(complaint => complaint.tenantId === user.id)
      return c.json({ complaints: tenantComplaints })
    } else {
      // Owner or warden can see all complaints
      return c.json({ complaints })
    }
  } catch (error) {
    console.log('Get complaints error:', error)
    return c.json({ error: 'Internal server error getting complaints' }, 500)
  }
})

// Update complaint status (warden/owner only)
app.put('/make-server-b5fd307c/complaints/:complaintId', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1]
    const { data: { user }, error } = await supabase.auth.getUser(accessToken)
    
    if (error || !user) {
      return c.json({ error: 'Unauthorized' }, 401)
    }

    const userData = await kv.get(`user:${user.id}`)
    if (userData?.role === 'tenant') {
      return c.json({ error: 'Only wardens and owners can update complaint status' }, 403)
    }

    const complaintId = c.req.param('complaintId')
    const { status } = await c.req.json()
    
    const complaint = await kv.get(`complaint:${complaintId}`)
    if (!complaint) {
      return c.json({ error: 'Complaint not found' }, 404)
    }

    const updatedComplaint = {
      ...complaint,
      status,
      updatedAt: new Date().toISOString()
    }

    await kv.set(`complaint:${complaintId}`, updatedComplaint)
    
    return c.json({ complaint: updatedComplaint })
  } catch (error) {
    console.log('Update complaint error:', error)
    return c.json({ error: 'Internal server error updating complaint' }, 500)
  }
})

// Get available wardens (unassigned wardens)
app.get('/make-server-b5fd307c/users/wardens', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1]
    if (!accessToken) {
      return c.json({ error: 'Access token required' }, 401)
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken)
    if (error || !user) {
      return c.json({ error: 'Invalid access token' }, 401)
    }

    const userData = await kv.get(`user:${user.id}`)
    if (userData?.role !== 'owner') {
      return c.json({ error: 'Only owners can view wardens' }, 403)
    }

    // Get all users with warden role
    const users = await kv.getByPrefix('user:')
    const wardens = users
      .filter(user => user.role === 'warden')
      .map(warden => ({
        id: warden.id,
        name: warden.name,
        email: warden.email,
        phone: warden.phone,
        branchId: warden.branchId
      }))

    return c.json({ wardens })
  } catch (error) {
    console.error('Error fetching wardens:', error)
    return c.json({ error: 'Internal server error' }, 500)
  }
})

// Assign warden to branch
app.put('/make-server-b5fd307c/branches/:branchId/assign-warden', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1]
    if (!accessToken) {
      return c.json({ error: 'Access token required' }, 401)
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken)
    if (error || !user) {
      return c.json({ error: 'Invalid access token' }, 401)
    }

    const userData = await kv.get(`user:${user.id}`)
    if (userData?.role !== 'owner') {
      return c.json({ error: 'Only owners can assign wardens' }, 403)
    }

    const branchId = c.req.param('branchId')
    const { wardenId, wardenEmail } = await c.req.json()

    if (!wardenId) {
      return c.json({ error: 'Warden ID is required' }, 400)
    }

    // Get the branch
    const branch = await kv.get(`branch:${branchId}`)
    if (!branch) {
      return c.json({ error: 'Branch not found' }, 404)
    }

    // Verify branch belongs to the owner
    if (branch.ownerId !== user.id) {
      return c.json({ error: 'You can only assign wardens to your own branches' }, 403)
    }

    // Get the warden
    const warden = await kv.get(`user:${wardenId}`)
    if (!warden) {
      return c.json({ error: 'Warden not found' }, 404)
    }

    if (warden.role !== 'warden') {
      return c.json({ error: 'Selected user is not a warden' }, 400)
    }

    // Check if warden is already assigned to another branch
    if (warden.branchId && warden.branchId !== branchId) {
      return c.json({ error: 'Warden is already assigned to another branch' }, 400)
    }

    // Update warden's branch assignment
    const updatedWarden = {
      ...warden,
      branchId: branchId
    }
    await kv.set(`user:${wardenId}`, updatedWarden)

    // Update branch with warden info
    const updatedBranch = {
      ...branch,
      wardenId: wardenId,
      wardenName: warden.name,
      wardenEmail: warden.email
    }
    await kv.set(`branch:${branchId}`, updatedBranch)

    return c.json({ 
      message: 'Warden assigned successfully',
      branch: updatedBranch 
    })
  } catch (error) {
    console.error('Error assigning warden:', error)
    return c.json({ error: 'Internal server error' }, 500)
  }
})

serve(app.fetch)