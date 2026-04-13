import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { ArrowLeft, Send } from 'lucide-react'
import { caseService } from '../services/caseService'
import AppLayout from '../components/AppLayout'

export default function NewRequisition() {
  const navigate = useNavigate()
  const [formData, setFormData] = useState({
    caseName: '',
    clientName: '',
    clientEmail: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [caseIdPreview, setCaseIdPreview] = useState('000001-ClientName')

  useEffect(() => {
    const fetchInitialPreview = async () => {
      try {
        const response = await caseService.getRequisitionPreview('')
        const seq = response?.data?.split('-')[0] || '000001'
        setCaseIdPreview(`${seq}-ClientName`)
      } catch {
        setCaseIdPreview('000001-ClientName')
      }
    }
    fetchInitialPreview()
  }, [])

  const fetchCaseIdPreview = async (clientName) => {
    if (!clientName || clientName.trim() === '') {
      setCaseIdPreview(prev => {
        const seq = prev.split('-')[0] || '000001'
        return `${seq}-ClientName`
      })
      return
    }
    try {
      const response = await caseService.getRequisitionPreview(clientName.trim())
      if (response?.data) setCaseIdPreview(response.data)
    } catch {
      // keep current preview on error
    }
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
    if (name === 'clientName') fetchCaseIdPreview(value)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const caseResponse = await caseService.createRequisition(formData)
      const caseData = caseResponse.data || caseResponse

      if (!caseData.id) {
        setError(caseResponse.message || 'Failed to create case')
        return
      }

      try {
        await caseService.sendIntakeLink(caseData.id)
      } catch (intakeErr) {
        console.error('Failed to send intake link:', intakeErr)
      }

      navigate('/dashboard', {
        state: {
          message: 'Case created — intake form sent to client.',
          caseId: caseData.id,
        },
      })
    } catch (err) {
      if (err.message?.includes('Session expired')) return
      setError(err.message || 'An error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AppLayout>
      <div className="max-w-2xl mx-auto px-4 py-8">
        <Link to="/dashboard" className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-700 mb-6 text-sm font-medium transition-colors">
          <ArrowLeft className="w-4 h-4" />
          Back to Cases
        </Link>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8">
          <h1 className="text-2xl font-bold text-slate-800 mb-1">Create New Case</h1>
          <p className="text-slate-500 text-sm mb-6">Enter the case details below. LeCo will automatically send your client a secure intake form link.</p>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Case Name</label>
              <input
                type="text"
                name="caseName"
                value={formData.caseName}
                onChange={handleChange}
                placeholder="Johnson v. State Farm"
                className="w-full px-4 py-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-400 focus:border-transparent outline-none transition-all"
                required
              />
              <p className="mt-1 text-xs text-slate-400">e.g., Plaintiff v. Defendant or descriptive case title</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Client Name</label>
              <input
                type="text"
                name="clientName"
                value={formData.clientName}
                onChange={handleChange}
                placeholder="Sarah Johnson"
                className="w-full px-4 py-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-400 focus:border-transparent outline-none transition-all"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Client Email</label>
              <input
                type="email"
                name="clientEmail"
                value={formData.clientEmail}
                onChange={handleChange}
                placeholder="client@email.com"
                className="w-full px-4 py-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-400 focus:border-transparent outline-none transition-all"
                required
              />
              <p className="mt-1 text-xs text-slate-400">The intake form link will be sent to this address — no login required for your client</p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-3">
              <p className="text-xs text-slate-500 font-medium uppercase tracking-wide mb-1">Case ID (auto-generated)</p>
              <p className="text-base font-mono text-teal-600 font-semibold">{caseIdPreview}</p>
            </div>

            <div className="flex gap-3 pt-2">
              <Link
                to="/dashboard"
                className="flex-1 py-3 px-4 border border-slate-200 rounded-lg text-slate-600 font-medium text-center hover:bg-slate-50 transition-all text-sm"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 py-3 px-4 bg-gradient-to-r from-slate-700 to-teal-600 text-white rounded-lg font-medium hover:from-slate-800 hover:to-teal-700 disabled:opacity-50 flex items-center justify-center gap-2 transition-all text-sm shadow-sm"
              >
                {loading ? (
                  <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    Create Case &amp; Send Intake Form
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </AppLayout>
  )
}
