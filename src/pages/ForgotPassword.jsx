import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import AuthLayout from '../components/AuthLayout'
import { ArrowLeft } from 'lucide-react'

function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  const { forgotPassword } = useAuth()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)

    try {
      const result = await forgotPassword(email)
      if (result?.message) {
        setSuccess(result.message)
      } else {
        setError('Failed to send reset email')
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.response?.data?.error ||
        'An error occurred'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout>
      <h2 className="text-2xl font-bold text-center text-gray-900 mb-2">Forgot Password</h2>
      {!success && (
            <p className="text-center text-gray-600 mb-6">
              Enter your email to receive a password reset link
            </p>
            )}
            
      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}

          {error.toLowerCase().includes('not found') && (
            <div className="mt-2">
              <Link
                to="/signup"
                className="text-blue-600 hover:underline font-medium"
              >
                Create an account
              </Link>
            </div>
          )}
        </div>
      )}
      
      {success && (
        <div className="mb-4 p-3 bg-green-50 border border-green-200 text-green-700 rounded-lg text-sm">
          {success}
        </div>
      )}
      {!success && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="attorney@lawfirm.com"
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
          {loading ? 'Sending...' : 'Send Reset Link'}
        </button>
      </form>
)}
      <div className="mt-6 text-center">
        <Link to="/login" className="text-primary-600 hover:text-primary-700 text-sm inline-flex items-center gap-1">
          <ArrowLeft className="w-4 h-4" />
          Back to Sign In
        </Link>
      </div>
    </AuthLayout>
  )
}

export default ForgotPassword