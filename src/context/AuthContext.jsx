import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import api from '../services/api'
import { MOCK_USER, MOCK_PARALEGAL_USER, MOCK_TOKEN } from '../mocks/mockData.js'

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (USE_MOCK) {
      // Auto-seed mock credentials so protected routes work on first load
      if (!localStorage.getItem('token')) {
        localStorage.setItem('token', MOCK_TOKEN)
        localStorage.setItem('user', JSON.stringify(MOCK_USER))
      }
    }
    const token = localStorage.getItem('token')
    const userData = localStorage.getItem('user')

    if (token && userData) {
      setUser(JSON.parse(userData))
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`
    }
    setLoading(false)
  }, [])

  const login = async (email, password) => {
    if (USE_MOCK) {
      const mockUser = email === 'paralegal@demo.com' ? MOCK_PARALEGAL_USER : MOCK_USER
      localStorage.setItem('token', MOCK_TOKEN)
      localStorage.setItem('refreshToken', MOCK_TOKEN)
      localStorage.setItem('user', JSON.stringify(mockUser))
      api.defaults.headers.common['Authorization'] = `Bearer ${MOCK_TOKEN}`
      setUser(mockUser)
      return { success: true }
    }
    try {
      const response = await api.post('/api/auth/login', { email, password })
     
      // API response format: { success, message, data: { accessToken, refreshToken, user: {...} } }
      if (response.data.success && response.data.data?.accessToken) {
        const { accessToken, refreshToken, user } = response.data.data
        localStorage.setItem('token', accessToken)
        localStorage.setItem('refreshToken', refreshToken)
        localStorage.setItem('user', JSON.stringify(user))
        api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`
        setUser(user)
        return { success: true }
      }
     
      return {
        success: false,
        message: response.data.message || response.data.error || 'Login failed'
      }
    } catch (error) {
      // ✅ FIXED: Properly catch and return error from API
      const errorMsg = error.response?.data?.error ||
                       error.response?.data?.message ||
                       error.message ||
                       'Network error. Please try again.'
     
      return {
        success: false,
        message: errorMsg
      }
    }
  }

  const signup = async (formData) => {
    const signup_response = await api.post('/api/auth/signup', formData)
    return signup_response.data
  }

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('refreshToken')
    localStorage.removeItem('user')
    delete api.defaults.headers.common['Authorization']
    setUser(null)
  }

  const forgotPassword = async (email) => {
    const response = await api.post('/api/auth/forgot-password', { email })
    return response.data
  }

  const resetPassword = async (token, password,confirmPassword) => {
    const response = await api.post('/api/auth/reset-password', {
      token,
      newPassword: password
    })
    return response.data
  }

  const verifyEmail = useCallback(async (token) => {
    const res = await api.get(`/api/auth/verify-email?token=${token}`)
    return res.data
  }, [])

  const value = {
    user,
    loading,
    login,
    signup,
    logout,
    forgotPassword,
    resetPassword,
    verifyEmail
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
