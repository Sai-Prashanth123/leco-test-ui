import { useState, useEffect, useRef } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import AuthLayout from '../components/AuthLayout'
import { CheckCircle, XCircle, Loader2, Info } from 'lucide-react'
import api from '../services/api'

function VerifyEmail() {
  const [searchParams] = useSearchParams()
  const [status, setStatus] = useState('loading')
  const [message, setMessage] = useState('')
  const [userEmail, setUserEmail] = useState('')  // CHANGED: Stores email from backend
  const [resending, setResending] = useState(false)
  const [resendSuccess, setResendSuccess] = useState(false)
  
  const { verifyEmail } = useAuth()
  const hasVerified = useRef(false)

  const token = searchParams.get('token')

  //  MODIFIED: Resend function now uses stored email
  const handleResendVerification = async () => {
    if (!userEmail) {
      alert('Unable to resend verification. Please try signing up again.')
      return
    }

    setResending(true)
    setResendSuccess(false)

    try {
      const response = await api.post('/api/auth/resend-verification', { email: userEmail })

      if (response.data.success) {
        setResendSuccess(true)
        setMessage('A new verification link has been sent to your email. Please check your inbox.')
      } else {
        alert(response.data.error || 'Failed to send verification email')
      }
    } catch (error) {
      const errorMsg = error.response?.data?.error || 
                      error.response?.data?.message || 
                      'Failed to send verification email'
      alert(errorMsg)
    } finally {
      setResending(false)
    }
  }

  useEffect(() => {
    localStorage.removeItem('token')
    localStorage.removeItem('refreshToken')
    localStorage.removeItem('user')

    if (hasVerified.current) return
    hasVerified.current = true

    if (!token) {
      setStatus('error')
      setMessage('Invalid or missing verification token')
      return
    }

    const performVerification = async () => { 
      try {
        const response = await verifyEmail(token)
        
        console.log('Verification response:', response)

        if (response.success) {
          const msg = (response.message || response.data || '').toLowerCase()
          
          if (msg.includes('already verified')) {
            setStatus('already-verified')
            setMessage('Your email is already verified. You can sign in now.')
          } else {
            setStatus('success')
            setMessage('Your email has been verified successfully!')
          }
        } else {
          handleError(response.error || response.message || 'Verification failed', response)
        }
      } catch (error) {
        console.error('Verification error:', error.response?.data)
        
        const errorMsg = error.response?.data?.error || 
                        error.response?.data?.message || 
                        error.message || 
                        'Verification failed'
        
        //  MODIFIED: Pass full response data to handleError
        handleError(errorMsg, error.response?.data)
      }
    }

    //  MODIFIED: Extract email from response if available
    const handleError = (errorMsg, responseData = {}) => {
      const lower = errorMsg.toLowerCase()

      //  ADDED: Extract email from response metadata
      if (responseData?.metadata?.email) {
        setUserEmail(responseData.metadata.email)
      } else if (responseData?.email) {
        setUserEmail(responseData.email)
      }

      if (lower.includes('already verified')) {
        setStatus('already-verified')
        setMessage('Your email is already verified. You can sign in now.')
      } else if (lower.includes('expired')) {
        setStatus('expired')
        setMessage('Your verification link has expired. Please request a new one.')
      } else if (lower.includes('invalid')) {
        setStatus('error')
        setMessage('Invalid verification token. Please check your email or request a new link.')
      } else {
        setStatus('error')
        setMessage(errorMsg)
      }
    }

    performVerification()
  }, [token, verifyEmail])

  return (
    <AuthLayout>
      <div className="text-center">
        {status === 'loading' && (
          <>
            <Loader2 className="w-16 h-16 text-primary-600 animate-spin mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Verifying Email</h2>
            <p className="text-gray-600">Please wait while we verify your email address...</p>
          </>
        )}

        {status === 'success' && (
          <>
            <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Email Verified!</h2>
            <p className="text-gray-600 mb-6">{message}</p>
            <Link
              to="/login"
              className="inline-block px-6 py-3 bg-navy-900 text-white rounded-lg font-medium hover:bg-navy-800 transition"
              style={{ backgroundColor: '#0f2744' }}
            >
              Sign In Now
            </Link>
          </>
        )}

        {status === 'already-verified' && (
          <>
            <div className="w-16 h-16 bg-teal-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Info className="w-8 h-8 text-teal-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Already Verified</h2>
            <p className="text-gray-600 mb-6">{message}</p>
            <Link
              to="/login"
              className="inline-block px-6 py-3 bg-teal-600 text-white rounded-lg font-medium hover:bg-teal-700 transition"
            >
              Sign In Now
            </Link>
          </>
        )}

        {/*  SIMPLIFIED: No email input needed, just a button */}
        {status === 'expired' && (
          <>
            <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <XCircle className="w-8 h-8 text-amber-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Link Expired</h2>
            <p className="text-gray-600 mb-6">{message}</p>

            {resendSuccess ? (
              <div className="p-4 bg-green-50 border border-green-200 text-green-700 rounded-lg mb-4">
                <div className="flex items-center justify-center gap-2">
                  <CheckCircle className="w-5 h-5" />
                  <p className="font-medium">Verification email sent!</p>
                </div>
                <p className="text-sm mt-1">Please check your inbox and spam folder.</p>
              </div>
            ) : (
              <>
                {userEmail && (
                  <p className="text-sm text-gray-500 mb-4">
                    We'll send a new link to: <strong>{userEmail}</strong>
                  </p>
                )}
                
                <button
                  onClick={handleResendVerification}
                  disabled={resending || !userEmail}
                  className="inline-flex items-center px-6 py-3 bg-amber-600 text-white rounded-lg font-medium hover:bg-amber-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed gap-2 mb-4"
                >
                  {resending ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      Sending...
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                      </svg>
                      Request New Verification Link
                    </>
                  )}
                </button>
              </>
            )}

            <div className="mt-4">
              <Link 
                to="/login" 
                className="text-sm text-gray-500 hover:text-gray-700 transition-colors"
              >
                Back to Sign In
              </Link>
            </div>
          </>
        )}

        {status === 'error' && (
          <>
            <XCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Verification Failed</h2>
            <p className="text-gray-600 mb-6">{message}</p>
            <Link
              to="/login"
              className="inline-block px-6 py-3 bg-navy-900 text-white rounded-lg font-medium hover:bg-navy-800 transition"
              style={{ backgroundColor: '#0f2744' }}
            >
              Back to Sign In
            </Link>
          </>
        )}
      </div>
    </AuthLayout>
  )
}

export default VerifyEmail