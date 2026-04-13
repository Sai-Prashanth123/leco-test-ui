import { useState, useEffect, useRef } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  Search, Plus, ChevronDown, FileText,
  CheckCircle, AlertCircle, Clock, Zap, X, WifiOff,
} from 'lucide-react'
import { caseService } from '../services/caseService'
import SidebarLayout from '../components/SidebarLayout'

// ─── Config ───────────────────────────────────────────────────────────────────

const STATUS_COLORS = {
  AWAITING_CLIENT: 'bg-amber-50 text-amber-700 border border-amber-200',
  IN_PROGRESS:     'bg-sky-50 text-sky-700 border border-sky-200',
  DRAFT_READY:     'bg-teal-50 text-teal-700 border border-teal-200',
  COMPLETED:       'bg-emerald-50 text-emerald-700 border border-emerald-200',
}

const STATUS_LABELS = {
  AWAITING_CLIENT: 'Needs Follow-Up',
  IN_PROGRESS:     'Under Review',
  DRAFT_READY:     'Ready for Demand',
  COMPLETED:       'Closed',
}

const STATUS_ICONS = {
  AWAITING_CLIENT: AlertCircle,
  IN_PROGRESS:     Clock,
  DRAFT_READY:     Zap,
  COMPLETED:       CheckCircle,
}

const NEXT_ACTION = {
  AWAITING_CLIENT: { label: 'Message Client', tab: 'communications', style: 'border border-amber-300 text-amber-700 bg-amber-50 hover:bg-amber-100' },
  IN_PROGRESS:     { label: 'Review Case',    tab: 'details',        style: 'border border-sky-300 text-sky-700 bg-sky-50 hover:bg-sky-100' },
  DRAFT_READY:     { label: 'Open Drafts',    tab: 'drafts',         style: 'bg-teal-600 text-white hover:bg-teal-700 shadow-sm' },
  COMPLETED:       { label: 'View',           tab: null,             style: 'border border-slate-200 text-slate-500 bg-white hover:bg-slate-50' },
}

const FILTER_OPTIONS = ['All Statuses', 'Ready for Demand', 'Needs Follow-Up', 'Under Review', 'Closed']

const LABEL_TO_STATUS = {
  'Ready for Demand': 'DRAFT_READY',
  'Needs Follow-Up':  'AWAITING_CLIENT',
  'Under Review':     'IN_PROGRESS',
  'Closed':           'COMPLETED',
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const getLastActivity = (updatedAt, createdAt) => {
  const raw = updatedAt || createdAt
  if (!raw) return { label: '-', stale: false }
  const days = Math.floor((Date.now() - new Date(raw).getTime()) / 86400000)
  let label
  if (days === 0)      label = 'Today'
  else if (days === 1) label = 'Yesterday'
  else if (days < 7)   label = `${days}d ago`
  else if (days < 30)  label = `${Math.floor(days / 7)}w ago`
  else if (days < 365) label = `${Math.floor(days / 30)}mo ago`
  else                 label = `${Math.floor(days / 365)}y ago`
  return { label, stale: days > 14 }
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function Cases() {
  const { user }  = useAuth()
  const navigate  = useNavigate()
  const location  = useLocation()

  const [cases, setCases]               = useState([])
  const [loading, setLoading]           = useState(true)
  const [loadError, setLoadError]       = useState(false)
  const [searchQuery, setSearchQuery]   = useState('')
  const [statusFilter, setStatusFilter] = useState(
    location.state?.filter || 'All Statuses'
  )
  const [showFilterDrop, setShowFilterDrop] = useState(false)
  const filterRef = useRef(null)

  useEffect(() => {
    loadCases()
    const onFocus = () => loadCases()
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [])

  // Close filter dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      if (filterRef.current && !filterRef.current.contains(e.target)) {
        setShowFilterDrop(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  // Accept filter changes coming from navigation (e.g. back from Dashboard)
  useEffect(() => {
    if (location.state?.filter) {
      setStatusFilter(location.state.filter)
      window.history.replaceState({}, document.title)
    }
  }, [location.state])

  const loadCases = async () => {
    try {
      const attorneyId = user?.id || user?._id || null
      const res        = await caseService.getCases(null, attorneyId)
      const data       = res?.data || res
      setCases(Array.isArray(data) ? data : [])
      setLoadError(false)
    } catch {
      setCases([])
      setLoadError(true)
    }
    finally { setLoading(false) }
  }

  const filteredCases = cases.filter(c => {
    const q = searchQuery.toLowerCase()
    const matchSearch =
      (c.caseName?.toLowerCase()      || '').includes(q) ||
      (c.clientName?.toLowerCase()    || '').includes(q) ||
      (c.requisitionId?.toLowerCase() || '').includes(q)
    const target      = LABEL_TO_STATUS[statusFilter]
    const matchStatus = statusFilter === 'All Statuses' || c.status === target
    return matchSearch && matchStatus
  })

  const handleNextAction = (caseItem, e) => {
    e.stopPropagation()
    const cfg = NEXT_ACTION[caseItem.status]
    navigate(`/case/${caseItem.id}`, cfg?.tab ? { state: { activeTab: cfg.tab } } : undefined)
  }

  const activeFilterCount = statusFilter !== 'All Statuses' ? 1 : 0

  return (
    <SidebarLayout title="All Cases" subtitle={`${cases.length} total cases`}>
      <div className="max-w-6xl mx-auto px-6 py-6 space-y-5">

        {/* ── Error state ── */}
        {loadError && (
          <div className="bg-red-50/70 backdrop-blur-sm border border-red-200/60 rounded-xl px-5 py-4 flex items-center gap-4">
            <div className="w-9 h-9 bg-red-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <WifiOff className="w-5 h-5 text-red-500" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-red-800">Couldn't load cases</p>
              <p className="text-xs text-red-600 mt-0.5">Check your connection, then try again.</p>
            </div>
            <button
              onClick={loadCases}
              className="text-xs font-semibold text-red-700 hover:text-red-900 border border-red-300 rounded-lg px-3 py-1.5 hover:bg-red-100 transition-colors flex-shrink-0"
            >
              Retry
            </button>
          </div>
        )}

        {/* ── Search + Filter + New Case ── */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search by case name, client, or ID..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white/60 backdrop-blur-sm border border-slate-200/60 rounded-lg text-sm focus:ring-2 focus:ring-teal-400 focus:border-transparent outline-none transition-all"
            />
          </div>

          {/* Status filter */}
          <div className="relative" ref={filterRef}>
            <button
              onClick={() => setShowFilterDrop(v => !v)}
              className={`w-full sm:w-52 px-4 py-2.5 bg-white/60 backdrop-blur-sm border rounded-lg flex items-center justify-between transition-all text-sm gap-2 ${
                activeFilterCount > 0
                  ? 'border-teal-400 ring-1 ring-teal-400'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <span className={`font-medium truncate ${activeFilterCount > 0 ? 'text-teal-700' : 'text-slate-700'}`}>
                {statusFilter}
              </span>
              <ChevronDown className={`w-4 h-4 flex-shrink-0 transition-transform ${showFilterDrop ? 'rotate-180' : ''} ${activeFilterCount > 0 ? 'text-teal-400' : 'text-slate-400'}`} />
            </button>

            {showFilterDrop && (
              <div className="absolute top-full left-0 right-0 mt-1.5 bg-white/80 backdrop-blur-xl border border-slate-200/60 rounded-lg shadow-xl z-10 overflow-hidden">
                {FILTER_OPTIONS.map(opt => (
                  <button
                    key={opt}
                    onClick={() => { setStatusFilter(opt); setShowFilterDrop(false) }}
                    className={`w-full px-4 py-2.5 text-left text-sm flex items-center gap-2 hover:bg-teal-50 transition-all ${
                      statusFilter === opt ? 'bg-teal-50 text-teal-700 font-semibold' : 'text-slate-600'
                    }`}
                  >
                    {statusFilter === opt && <CheckCircle className="w-3.5 h-3.5 text-teal-500 flex-shrink-0" />}
                    {opt}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={() => navigate('/new-requisition')}
            className="px-5 py-2.5 bg-teal-600 text-white text-sm font-medium rounded-lg flex items-center justify-center gap-2 hover:bg-teal-700 transition-all shadow-sm flex-shrink-0"
          >
            <Plus className="w-4 h-4" /> New Case
          </button>
        </div>

        {/* ── Cases table ── */}
        <div className="bg-white/60 backdrop-blur-sm rounded-xl border border-white/80 overflow-hidden shadow-sm">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-800">Cases</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {filteredCases.length} of {cases.length} case{cases.length !== 1 ? 's' : ''}
              </p>
            </div>
            {statusFilter !== 'All Statuses' && (
              <button
                onClick={() => setStatusFilter('All Statuses')}
                className="flex items-center gap-1 text-xs text-teal-600 hover:text-teal-800 font-medium"
              >
                <X className="w-3 h-3" /> Clear filter
              </button>
            )}
          </div>

          {loading ? (
            <div className="py-20 flex flex-col items-center">
              <div className="relative w-10 h-10">
                <div className="absolute inset-0 border-[3px] border-slate-200 rounded-full" />
                <div className="absolute inset-0 border-[3px] border-transparent border-t-teal-500 rounded-full animate-spin" />
              </div>
              <p className="text-slate-500 mt-4 text-sm font-medium">Loading cases...</p>
            </div>
          ) : filteredCases.length === 0 ? (
            <div className="py-20 flex flex-col items-center">
              {cases.length === 0 ? (
                <>
                  <div className="w-14 h-14 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                    <FileText className="w-7 h-7 text-slate-400" />
                  </div>
                  <p className="text-slate-800 font-semibold mb-1">No cases yet</p>
                  <p className="text-slate-500 text-sm mb-5">Create your first case to get started</p>
                  <button
                    onClick={() => navigate('/new-requisition')}
                    className="px-5 py-2.5 bg-teal-600 text-white text-sm rounded-lg hover:bg-teal-700 transition-all font-medium"
                  >
                    Create New Case
                  </button>
                </>
              ) : (
                <>
                  <div className="w-14 h-14 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                    <Search className="w-7 h-7 text-slate-400" />
                  </div>
                  <p className="text-slate-500 font-medium text-sm">No cases match your search</p>
                  <button
                    onClick={() => { setSearchQuery(''); setStatusFilter('All Statuses') }}
                    className="mt-3 text-xs text-teal-600 hover:text-teal-800 font-medium"
                  >
                    Clear filters
                  </button>
                </>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">Case</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">Client</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">Type</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">Last Activity</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">Next Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredCases.map(c => {
                    const StatusIcon  = STATUS_ICONS[c.status] || FileText
                    const action      = NEXT_ACTION[c.status]
                    const { label: activityLabel, stale } = getLastActivity(c.updatedAt, c.createdAt)
                    const isStale     = stale && c.status !== 'COMPLETED'

                    return (
                      <tr
                        key={c.id}
                        className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                        onClick={() => navigate(`/case/${c.id}`)}
                      >
                        {/* Case */}
                        <td className="px-6 py-4">
                          <p className="text-sm font-semibold text-slate-800 group-hover:text-teal-700 transition-colors">
                            {c.caseName}
                          </p>
                          <p className="text-xs text-slate-400 mt-0.5">{c.requisitionId}</p>
                        </td>

                        {/* Client */}
                        <td className="px-6 py-4 text-sm text-slate-600 whitespace-nowrap">
                          {c.clientName}
                        </td>

                        {/* Type */}
                        <td className="px-6 py-4 text-sm text-slate-500 whitespace-nowrap">
                          {c.incidentType || 'Motor Vehicle'}
                        </td>

                        {/* Status */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[c.status] || 'bg-slate-100 text-slate-600'}`}>
                            <StatusIcon className="w-3 h-3" />
                            {STATUS_LABELS[c.status] || c.status}
                          </span>
                        </td>

                        {/* Last activity */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span
                            className={`text-sm font-medium ${isStale ? 'text-amber-600' : 'text-slate-500'}`}
                            title={isStale ? 'No activity in over 14 days — this case may need attention' : undefined}
                          >
                            {activityLabel}
                          </span>
                        </td>

                        {/* Next action */}
                        <td className="px-6 py-4 whitespace-nowrap" onClick={e => e.stopPropagation()}>
                          {action && (
                            <button
                              onClick={e => handleNextAction(c, e)}
                              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${action.style}`}
                            >
                              {action.label}
                            </button>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </SidebarLayout>
  )
}
