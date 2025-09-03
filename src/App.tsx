import React, { useState, useEffect } from 'react'
import { createClient } from '@supabase/supabase-js'
import { projectId, publicAnonKey } from './utils/supabase/info'
import { AuthPage } from './components/AuthPage'
import { OwnerDashboard } from './components/OwnerDashboard'
import { WardenDashboard } from './components/WardenDashboard'
import { TenantDashboard } from './components/TenantDashboard'
import { LoadingSpinner } from './components/LoadingSpinner'

const supabase = createClient(
  `https://${projectId}.supabase.co`,
  publicAnonKey
)

export default function App() {
  const [user, setUser] = useState(null)
  const [userData, setUserData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [accessToken, setAccessToken] = useState(null)

  useEffect(() => {
    // Check for existing session
    const checkSession = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession()
        
        if (session?.access_token) {
          setAccessToken(session.access_token)
          await fetchUserData(session.access_token)
        }
      } catch (error) {
        console.error('Session check error:', error)
      } finally {
        setLoading(false)
      }
    }

    checkSession()

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' && session?.access_token) {
        setAccessToken(session.access_token)
        await fetchUserData(session.access_token)
      } else if (event === 'SIGNED_OUT') {
        setUser(null)
        setUserData(null)
        setAccessToken(null)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  const fetchUserData = async (token) => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-b5fd307c/auth/user`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      )

      if (response.ok) {
        const { user: fetchedUserData } = await response.json()
        setUserData(fetchedUserData)
        setUser({ id: fetchedUserData.userId || fetchedUserData.id })
      } else {
        console.error('Failed to fetch user data')
        await supabase.auth.signOut()
      }
    } catch (error) {
      console.error('Error fetching user data:', error)
    }
  }

  const handleSignOut = async () => {
    await supabase.auth.signOut()
  }

  if (loading) {
    return <LoadingSpinner />
  }

  if (!user || !userData) {
    return <AuthPage supabase={supabase} />
  }

  const getDashboard = () => {
    switch (userData.role) {
      case 'owner':
        return <OwnerDashboard userData={userData} accessToken={accessToken} onSignOut={handleSignOut} />
      case 'warden':
        return <WardenDashboard userData={userData} accessToken={accessToken} onSignOut={handleSignOut} />
      case 'tenant':
        return <TenantDashboard userData={userData} accessToken={accessToken} onSignOut={handleSignOut} />
      default:
        return (
          <div className="min-h-screen flex items-center justify-center bg-gray-50">
            <div className="text-center">
              <h2 className="text-xl text-gray-600">Invalid user role</h2>
              <button 
                onClick={handleSignOut}
                className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                Sign Out
              </button>
            </div>
          </div>
        )
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {getDashboard()}
    </div>
  )
}