import React, { useState } from 'react'
import { Eye, EyeOff, Building, Shield, User, Phone, Mail, Lock, FileText, Users, LogIn, Crown } from 'lucide-react'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import { Textarea } from './ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs'
import { projectId, publicAnonKey } from '../utils/supabase/info'

export function AuthPage({ supabase }) {
  const [isLogin, setIsLogin] = useState(true)
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: '',
    phone: '',
    role: 'tenant',
    branchId: '',
    address: '',
    emergencyContact: '',
    profession: '',
    reasonForStay: ''
  })

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)

    try {
      if (isLogin) {
        // Login
        console.log('Attempting login with:', { email: formData.email, password: '[HIDDEN]' })
        
        const { data: { session }, error } = await supabase.auth.signInWithPassword({
          email: formData.email,
          password: formData.password,
        })

        console.log('Login response:', { session: !!session, error })

        if (error) {
          console.error('Login error details:', {
            message: error.message,
            status: error.status,
            code: error.__isAuthError,
            name: error.name,
            full: error
          })
          
          let errorMsg = 'Login failed: ' + error.message
          
          if (error.message === 'Invalid login credentials') {
            errorMsg += '\n\nThis usually means:\n• User does not exist\n• Password is incorrect\n• Email is not confirmed\n\nTry clicking "Create Users" first, then login.'
          }
          
          alert(errorMsg)
        } else if (session) {
          console.log('Login successful, session created')
        }
      } else {
        // Sign up using Supabase client
        const { data: { user }, error } = await supabase.auth.signUp({
          email: formData.email,
          password: formData.password,
          options: {
            data: {
              name: formData.name,
              role: formData.role,
              phone: formData.phone
            }
          }
        })

        if (error) {
          console.error('Signup error:', error)
          alert('Registration failed: ' + error.message)
          return
        }

        if (user) {
          // Store additional user data in backend
          const response = await fetch(
            `https://${projectId}.supabase.co/functions/v1/make-server-b5fd307c/auth/complete-signup`,
            {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${publicAnonKey}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                userId: user.id,
                ...formData
              })
            }
          )

          if (response.ok) {
            alert('Registration successful! Please check your email to confirm your account, then you can log in.')
            setIsLogin(true)
            setFormData({
              email: '',
              password: '',
              name: '',
              phone: '',
              role: 'tenant',
              branchId: '',
              address: '',
              emergencyContact: '',
              profession: '',
              reasonForStay: ''
            })
          } else {
            const { error } = await response.json()
            console.error('Complete signup error:', error)
            alert('Registration completed but failed to save additional data: ' + error)
          }
        }
      }
    } catch (error) {
      console.error('Auth error:', error)
      alert('An error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const getRoleIcon = (role) => {
    switch (role) {
      case 'owner': return <Building className="w-5 h-5" />
      case 'warden': return <Shield className="w-5 h-5" />
      case 'tenant': return <User className="w-5 h-5" />
      default: return <User className="w-5 h-5" />
    }
  }

  const getRoleColor = (role) => {
    switch (role) {
      case 'owner': return 'bg-blue-100 text-blue-700 border-blue-200'
      case 'warden': return 'bg-blue-100 text-blue-700 border-blue-200'
      case 'tenant': return 'bg-blue-100 text-blue-700 border-blue-200'
      default: return 'bg-gray-100 text-gray-700 border-gray-200'
    }
  }

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full space-y-8">
        {/* Header */}
        <div className="text-center">
          <div className="flex justify-center mb-4">
            <div className="p-3 rounded-full bg-blue-600">
              <Building className="w-8 h-8 text-white" />
            </div>
          </div>
          <h2 className="text-3xl font-bold text-gray-800">PG Manager</h2>
          <p className="mt-2 text-gray-600">Sign in to your account</p>
        </div>

        {/* Test Credentials Section */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h3 className="text-sm font-medium text-blue-800 mb-3">Test Credentials</h3>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-blue-700">Owner:</span>
              <span className="text-blue-800 font-mono">owner@test.com / password123</span>
            </div>
            <div className="flex justify-between">
              <span className="text-blue-700">Warden:</span>
              <span className="text-blue-800 font-mono">warden@test.com / password123</span>
            </div>
            <div className="flex justify-between">
              <span className="text-blue-700">Tenant:</span>
              <span className="text-blue-800 font-mono">tenant@test.com / password123</span>
            </div>
          </div>
        </div>

        {/* Auth Form */}
        <Card className="border-0 shadow-lg bg-white">
          <CardContent className="p-6">
            <Tabs value={isLogin ? 'login' : 'signup'} className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-6">
                <TabsTrigger 
                  value="login" 
                  onClick={() => setIsLogin(true)}
                  className="flex items-center space-x-2"
                >
                  <User className="w-4 h-4" />
                  <span>Login</span>
                </TabsTrigger>
                <TabsTrigger 
                  value="signup" 
                  onClick={() => setIsLogin(false)}
                  className="flex items-center space-x-2"
                >
                  <Users className="w-4 h-4" />
                  <span>Sign Up</span>
                </TabsTrigger>
              </TabsList>

              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Login Form */}
                <TabsContent value="login" className="space-y-6 mt-0">
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="email"
                        type="email"
                        placeholder="Enter your email"
                        value={formData.email}
                        onChange={(e) => handleInputChange('email', e.target.value)}
                        className="pl-10"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Enter your password"
                        value={formData.password}
                        onChange={(e) => handleInputChange('password', e.target.value)}
                        className="pl-10 pr-10"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-3 text-gray-400 hover:text-gray-600"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                </TabsContent>

                {/* Signup Form */}
                <TabsContent value="signup" className="space-y-6 mt-0">
                  {/* Role Selection */}
                  <div className="space-y-3">
                    <Label>Select Role</Label>
                    <div className="grid grid-cols-3 gap-2">
                      {['tenant', 'warden', 'owner'].map(role => (
                        <Button
                          key={role}
                          type="button"
                          variant={formData.role === role ? 'default' : 'outline'}
                          className={`flex flex-col items-center p-3 h-auto ${
                            formData.role === role 
                              ? 'bg-blue-600 hover:bg-blue-700 text-white' 
                              : 'bg-white hover:bg-blue-50 border-blue-200 text-gray-700'
                          }`}
                          onClick={() => handleInputChange('role', role)}
                        >
                          {getRoleIcon(role)}
                          <span className="text-xs">{role}</span>
                        </Button>
                      ))}
                    </div>
                  </div>

                  {/* Basic Info */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label htmlFor="name">Full Name</Label>
                      <Input
                        id="name"
                        placeholder="Your name"
                        value={formData.name}
                        onChange={(e) => handleInputChange('name', e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone</Label>
                      <Input
                        id="phone"
                        type="tel"
                        placeholder="Phone number"
                        value={formData.phone}
                        onChange={(e) => handleInputChange('phone', e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="email"
                        type="email"
                        placeholder="Enter your email"
                        value={formData.email}
                        onChange={(e) => handleInputChange('email', e.target.value)}
                        className="pl-10"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Create a password"
                        value={formData.password}
                        onChange={(e) => handleInputChange('password', e.target.value)}
                        className="pl-10 pr-10"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-3 text-gray-400 hover:text-gray-600"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Warden-specific fields */}
                  {formData.role === 'warden' && (
                    <div className="space-y-2">
                      <Label htmlFor="branchId">Branch ID</Label>
                      <Input
                        id="branchId"
                        placeholder="Enter branch ID (provided by owner)"
                        value={formData.branchId}
                        onChange={(e) => handleInputChange('branchId', e.target.value)}
                        required
                      />
                    </div>
                  )}

                  {/* Tenant-specific fields */}
                  {formData.role === 'tenant' && (
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="address">Current Address</Label>
                        <Textarea
                          id="address"
                          placeholder="Enter your current address"
                          value={formData.address}
                          onChange={(e) => handleInputChange('address', e.target.value)}
                          rows={3}
                          required
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="emergencyContact">Emergency Contact</Label>
                        <Input
                          id="emergencyContact"
                          placeholder="Emergency contact number"
                          value={formData.emergencyContact}
                          onChange={(e) => handleInputChange('emergencyContact', e.target.value)}
                          required
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-2">
                          <Label htmlFor="profession">Profession</Label>
                          <Select 
                            value={formData.profession} 
                            onValueChange={(value) => handleInputChange('profession', value)}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select profession" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="student">Student</SelectItem>
                              <SelectItem value="working-professional">Working Professional</SelectItem>
                              <SelectItem value="freelancer">Freelancer</SelectItem>
                              <SelectItem value="business">Business</SelectItem>
                              <SelectItem value="other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="reasonForStay">Reason for Stay</Label>
                          <Select 
                            value={formData.reasonForStay} 
                            onValueChange={(value) => handleInputChange('reasonForStay', value)}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select reason" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="education">Education</SelectItem>
                              <SelectItem value="job">Job</SelectItem>
                              <SelectItem value="internship">Internship</SelectItem>
                              <SelectItem value="business">Business</SelectItem>
                              <SelectItem value="temporary">Temporary</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>
                  )}
                </TabsContent>

                {/* Submit Button */}
                <Button 
                  type="submit" 
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3"
                  disabled={loading}
                >
                  {loading ? (
                    <div className="flex items-center space-x-2">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Please wait...</span>
                    </div>
                  ) : (
                    <div className="flex items-center space-x-2">
                      {isLogin ? <LogIn className="w-4 h-4" /> : <User className="w-4 h-4" />}
                      <span>{isLogin ? 'Sign In' : 'Create Account'}</span>
                    </div>
                  )}
                </Button>

                {/* Toggle Mode */}
                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => setIsLogin(!isLogin)}
                    className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                  >
                    {isLogin ? 'Already have an account? Sign in' : "Don't have an account? Sign up"}
                  </button>
                </div>
              </form>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}