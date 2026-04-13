import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Zap, AlertCircle, Clock, CheckCircle, ArrowRight, WifiOff } from 'lucide-react'
import { caseService } from '../services/caseService'
import { toast } from '../components/Toast'
import SidebarLayout from '../components/SidebarLayout'
import OnboardingOverlay from '../components/OnboardingOverlay'

// ── Stat card config (urgency order) ─────────────────────────────────────────

const STAT_CARDS = [
  {
    key:       'draftReady',
    status:    'DRAFT_READY',
    label:     'Ready for Demand',
    filterLabel: 'Ready for Demand',
    icon:      Zap,
    iconBg:    'bg-teal-100',
    iconColor: 'text-teal-600',
    border:    'border-teal-200',
    bg:        'bg-teal-50',
    heading:   'text-teal-900',
    sub:       'text-teal-600',
    pulse:     true,
    pulseColor:'bg-teal-500',
    description: 'Cases ready to generate a demand letter',
  },
  {
    key:       'awaiting',
    status:    'AWAITING_CLIENT',
    label:     'Needs Follow-Up',
    filterLabel: 'Needs Follow-Up',
    icon:      AlertCircle,
    iconBg:    'bg-amber-100',
    iconColor: 'text-amber-600',
    border:    'border-amber-200',
    bg:        'bg-amber-50',
    heading:   'text-amber-900',
    sub:       'text-amber-600',
    pulse:     true,
    pulseColor:'bg-amber-500',
    description: 'Awaiting response or documents from client',
  },
  {
    key:       'inProgress',
    status:    'IN_PROGRESS',
    label:     'Under Review',
    filterLabel: 'Under Review',
    icon:      Clock,
    iconBg:    'bg-sky-100',
    iconColor: 'text-sky-600',
    border:    'border-sky-200',
    bg:        'bg-sky-50',
    heading:   'text-sky-900',
    sub:       'text-sky-600',
    pulse:     false,
    description: 'Cases currently being reviewed',
  },
  {
    key:       'completed',
    status:    'COMPLETED',
    label:     'Closed',
    filterLabel: 'Closed',
    icon:      CheckCircle,
    iconBg:    'bg-emerald-100',
    iconColor: 'text-emerald-600',
    border:    'border-slate-200',
    bg:        'bg-white',
    heading:   'text-slate-800',
    sub:       'text-slate-500',
    pulse:     false,
    description: 'Settled and closed cases',
  },
]

// ─────────────────────────────────────────────────────────────────────────────

export default function Dashboard() {
  const { user }  = useAuth()
  const isParalegal = user?.role === 'paralegal'
  const navigate  = useNavigate()
  const location  = useLocation()

  const [cases, setCases]       = useState([])
  const [loading, setLoading]   = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [showOnboarding, setShowOnboarding] = useState(
    () => localStorage.getItem('onboarding-complete') !== 'true'
  )

  useEffect(() => {
    loadCases()
    const onFocus = () => loadCases()
    window.addEventListener('focus', onFocus)

    if (location.state?.message) {
      toast.success(location.state.message)
      window.history.replaceState({}, document.title)
    }

    return () => window.removeEventListener('focus', onFocus)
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

  // ── Counts ──────────────────────────────────────────────────────────────────

  const counts = cases.reduce(
    (acc, c) => {
      if      (c.status === 'DRAFT_READY')     acc.draftReady++
      else if (c.status === 'AWAITING_CLIENT') acc.awaiting++
      else if (c.status === 'IN_PROGRESS')     acc.inProgress++
      else if (c.status === 'COMPLETED')       acc.completed++
      return acc
    },
    { draftReady: 0, awaiting: 0, inProgress: 0, completed: 0 }
  )

  const draftReadyCases = cases.filter(c => c.status === 'DRAFT_READY')

  // ── Subtitle ────────────────────────────────────────────────────────────────

  const subtitle = (() => {
    const parts = []
    if (counts.draftReady > 0)
      parts.push(`${counts.draftReady} case${counts.draftReady > 1 ? 's' : ''} ready for demand`)
    if (counts.awaiting > 0)
      parts.push(`${counts.awaiting} awaiting client response`)
    return parts.length ? parts.join(' · ') : 'All cases are up to date'
  })()

  // ── Card click → Cases page with pre-set filter ─────────────────────────────

  const handleCardClick = (filterLabel) => {
    navigate('/cases', { state: { filter: filterLabel } })
  }

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <SidebarLayout
      title={`Welcome back, ${user?.firstName || 'Attorney'}`}
      subtitle={subtitle}
    >
      {showOnboarding && (
        <OnboardingOverlay onDismiss={() => {
          setShowOnboarding(false)
          localStorage.setItem('onboarding-complete', 'true')
        }} />
      )}

      <div className="max-w-5xl mx-auto px-6 py-8 space-y-6">

        {/* ── Error state ── */}
        {loadError && (
          <div className="bg-red-50/70 backdrop-blur-sm border border-red-200/60 rounded-xl px-5 py-4 flex items-center gap-4">
            <div className="w-9 h-9 bg-red-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <WifiOff className="w-5 h-5 text-red-500" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-red-800">Couldn't load your cases</p>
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

        {/* ── SCAN LAYER: Stat cards ── */}
        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-white/50 backdrop-blur-sm rounded-xl border border-white/70 p-5 animate-pulse">
                <div className="h-3 bg-slate-200/80 rounded w-24 mb-3" />
                <div className="h-8 bg-slate-200/80 rounded w-12" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {STAT_CARDS.map(card => {
              const Icon  = card.icon
              const count = counts[card.key]
              const hasItems = count > 0

              return (
                <button
                  key={card.key}
                  onClick={() => handleCardClick(card.filterLabel)}
                  className={`rounded-xl border p-5 text-left transition-all hover:shadow-lg hover:-translate-y-0.5 w-full backdrop-blur-sm ${
                    hasItems && card.pulse
                      ? `${card.bg} ${card.border} bg-opacity-70`
                      : 'bg-white/60 border-white/80 hover:bg-white/80'
                  }`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className={`w-10 h-10 ${card.iconBg} rounded-xl flex items-center justify-center`}>
                      <Icon className={`w-5 h-5 ${card.iconColor}`} />
                    </div>
                    {hasItems && card.pulse && (
                      <span className={`w-2.5 h-2.5 rounded-full ${card.pulseColor} animate-pulse mt-1`} />
                    )}
                  </div>

                  <p className={`text-3xl font-bold mb-1 ${hasItems && card.pulse ? card.heading : 'text-slate-800'}`}>
                    {count}
                  </p>
                  <p className={`text-xs font-semibold mb-1 ${hasItems && card.pulse ? card.sub : 'text-slate-500'}`}>
                    {card.label}
                  </p>
                  <p className="text-xs text-slate-400 leading-tight">
                    {card.description}
                  </p>
                </button>
              )
            })}
          </div>
        )}

        {/* ── SCAN LAYER: Priority Spotlight ── */}
        {!loading && draftReadyCases.length > 0 && (
          <div className="bg-white/60 backdrop-blur-sm border border-teal-200/60 rounded-xl overflow-hidden shadow-sm">
            <div className="flex items-center gap-3 px-5 py-3.5 bg-gradient-to-r from-teal-50/80 to-teal-100/40 border-b border-teal-100/60">
              <div className="w-7 h-7 bg-teal-600 rounded-lg flex items-center justify-center flex-shrink-0">
                <Zap className="w-4 h-4 text-white" />
              </div>
              <div>
                <p className="text-sm font-semibold text-teal-900">
                  Ready for Demand
                </p>
                <p className="text-xs text-teal-600 mt-0.5">
                  {draftReadyCases.length} case{draftReadyCases.length > 1 ? 's' : ''} waiting — generate now to keep things moving
                </p>
              </div>
            </div>

            <div className="divide-y divide-slate-100/60">
              {draftReadyCases.map(c => {
                const daysOpen = Math.floor(
                  (Date.now() - new Date(c.createdAt).getTime()) / 86400000
                )
                return (
                  <div
                    key={c.id}
                    className="flex items-center justify-between px-5 py-4 hover:bg-white/40 transition-colors"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-800">{c.caseName}</p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {c.clientName} · {c.incidentType || 'Motor Vehicle'} · {daysOpen}d open
                      </p>
                    </div>
                    <button
                      onClick={() => !isParalegal && navigate(`/case/${c.id}`, { state: { activeTab: 'drafts' } })}
                      disabled={isParalegal}
                      title={isParalegal ? 'Only the attorney can generate the demand draft' : undefined}
                      className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg flex-shrink-0 ml-4 transition-colors ${
                        isParalegal
                          ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                          : 'bg-teal-600 text-white hover:bg-teal-700 shadow-sm'
                      }`}
                    >
                      Generate Demand <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )
              })}
            </div>

            <div className="px-5 py-3 bg-white/30 border-t border-slate-100/60">
              <button
                onClick={() => navigate('/cases', { state: { filter: 'Ready for Demand' } })}
                className="text-xs text-teal-600 hover:text-teal-800 font-medium flex items-center gap-1"
              >
                View all cases <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}

        {/* ── Empty state ── */}
        {!loading && cases.length === 0 && (
          <div className="bg-white/60 backdrop-blur-sm rounded-xl border border-white/80 px-6 py-16 text-center shadow-sm">
            <div className="w-14 h-14 bg-slate-100/80 rounded-full flex items-center justify-center mx-auto mb-4">
              <Zap className="w-7 h-7 text-slate-400" />
            </div>
            <p className="text-slate-800 font-semibold mb-1">No cases yet</p>
            <p className="text-slate-500 text-sm mb-5">Create your first case to get started</p>
            <button
              onClick={() => navigate('/new-requisition')}
              className="px-5 py-2.5 bg-teal-600 text-white text-sm rounded-lg hover:bg-teal-700 transition-all font-medium"
            >
              Create New Case
            </button>
          </div>
        )}

        {/* ── All clear state ── */}
        {!loading && cases.length > 0 && counts.draftReady === 0 && counts.awaiting === 0 && (
          <div className="bg-emerald-50/70 backdrop-blur-sm border border-emerald-200/60 rounded-xl px-6 py-5 flex items-center gap-4">
            <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center flex-shrink-0">
              <CheckCircle className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-sm font-semibold text-emerald-800">All caught up</p>
              <p className="text-xs text-emerald-600 mt-0.5">
                No cases need immediate attention. Head to All Cases to browse.
              </p>
            </div>
            <button
              onClick={() => navigate('/cases')}
              className="ml-auto flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-900"
            >
              All Cases <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

      </div>
    </SidebarLayout>
  )
}
