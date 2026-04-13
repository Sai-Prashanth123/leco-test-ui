import { useState, useEffect } from 'react'
import { Link, useSearchParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import AuthLayout from '../components/AuthLayout'

function ResetPassword() {
  const [searchParams] = useSearchParams()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const { resetPassword } = useAuth()
  const navigate = useNavigate()

  const token = searchParams.get('token')

  const [tokenValid, setTokenValid] = useState(false)
  const [tokenExpired, setTokenExpired] = useState(false)
  
  
  
 useEffect(() => {
  if (!token) {
    setTokenExpired(true)
    setTimeout(() => {
    navigate('/forgot-password')
    }, 3000) 
    return
  }

  const validateToken = async () => {
    try {
      await resetPassword(token, '__validate_only__')
      setTokenValid(true)
    } catch (err) {
      setTokenExpired(true)
      setTokenValid(false)

      setTimeout(() => {
        navigate('/forgot-password')
      }, 3000)
    }
  }

  validateToken()
}, [token, navigate, resetPassword])



  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (password !== confirmPassword) {
      setError('Passwords do not match')
      return
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters')
      return
    }

    setLoading(true)

    try {
      const result = await resetPassword(token, password)
      setSuccess(result?.message || 'Password reset successful')

      setTimeout(() => {navigate('/login')}, 3000)
    } catch (err) {
      setTokenExpired(true)
      setTokenValid(false)

      setError(
        err.response?.data?.message ||
        'Reset link has expired. Please request a new one.'
      )

      setTimeout(() => {
        navigate('/forgot-password')
      }, 3000)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout>
      <h2 className="text-2xl font-bold text-center text-gray-900 mb-2">Reset Password</h2>
      {!success && (
            <p className="text-center text-gray-600 mb-6">
              Enter your new password
            </p>
            )}
      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}

      {success && (
        <div className="mb-4 p-3 bg-green-50 border border-green-200 text-green-700 rounded-lg text-sm">
          {success}
        </div>
      )}

      {tokenExpired && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-center text-sm">
          Reset link has expired. Redirecting to request a new link...
        </div>
      )}

      {tokenValid && !tokenExpired && !success && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Confirm New Password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-navy-900 text-white rounded-lg font-medium hover:bg-navy-800 transition disabled:opacity-50 disabled:cursor-not-allowed"
            style={{ backgroundColor: '#0f2744' }}
          >
            {loading ? 'Resetting...' : 'Reset Password'}
          </button>
        </form>
      )}

      <div className="mt-6 text-center">
        <Link to="/login" className="text-primary-600 hover:text-primary-700 text-sm">
          Back to Sign In
        </Link>
      </div>
    </AuthLayout>
  )
}

export default ResetPassword