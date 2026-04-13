import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  FileText, ExternalLink, ArrowRight, Zap,
  AlertCircle, CheckCircle, Search, WifiOff,
} from 'lucide-react'
import { caseService } from '../services/caseService'
import SidebarLayout from '../components/SidebarLayout'

// ─── Helpers ──────────────────────────────────────────────────────────────────

const formatDate = (dateString) => {
  if (!dateString) return '-'
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
  })
}

const formatAmount = (amount) => {
  if (!amount) return null
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(amount)
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function DemandLetters() {
  const { user }  = useAuth()
  const navigate  = useNavigate()

  const [loading, setLoading]         = useState(true)
  const [loadError, setLoadError]     = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  // Each entry: { case, drafts[] }
  const [casesDrafts, setCasesDrafts] = useState([])

  useEffect(() => {
    loadAll()
  }, [])

  const loadAll = async () => {
    try {
      const attorneyId = user?.id || user?._id || null
      const res        = await caseService.getCases(null, attorneyId)
      const cases      = Array.isArray(res?.data || res) ? (res?.data || res) : []

      // Fetch drafts for every case in parallel
      const results = await Promise.allSettled(
        cases.map(async (c) => {
          const drafts = await caseService.getDemandDrafts(c.id)
          return {
            case:   c,
            drafts: Array.isArray(drafts) ? drafts : (drafts?.drafts || []),
          }
        })
      )

      setCasesDrafts(
        results
          .filter(r => r.status === 'fulfilled')
          .map(r => r.value)
      )
      setLoadError(false)
    } catch {
      setLoadError(true)
    }
    finally { setLoading(false) }
  }

  // ── Split into groups ────────────────────────────────────────────────────────

  const filtered = casesDrafts.filter(({ case: c }) => {
    const q = searchQuery.toLowerCase()
    return (
      (c.caseName?.toLowerCase()   || '').includes(q) ||
      (c.clientName?.toLowerCase() || '').includes(q)
    )
  })

  const withDrafts   = filtered.filter(({ drafts }) => drafts.length > 0)
  const withoutDrafts = filtered.filter(
    ({ drafts, case: c }) => drafts.length === 0 && c.status !== 'COMPLETED'
  )

  const totalDrafts = casesDrafts.reduce((acc, { drafts }) => acc + drafts.length, 0)

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <SidebarLayout
      title="Demand Letters"
      subtitle={`${totalDrafts} letter${totalDrafts !== 1 ? 's' : ''} across ${casesDrafts.length} cases`}
    >
      <div className="max-w-4xl mx-auto px-6 py-6 space-y-6">

        {/* Error state */}
        {loadError && (
          <div className="bg-red-50 border border-red-200 rounded-xl px-5 py-4 flex items-center gap-4">
            <div className="w-9 h-9 bg-red-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <WifiOff className="w-5 h-5 text-red-500" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-red-800">Couldn't load demand letters</p>
              <p className="text-xs text-red-600 mt-0.5">Check your connection, then try again.</p>
            </div>
            <button
              onClick={loadAll}
              className="text-xs font-semibold text-red-700 hover:text-red-900 border border-red-300 rounded-lg px-3 py-1.5 hover:bg-red-100 transition-colors flex-shrink-0"
            >
              Retry
            </button>
          </div>
        )}

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
          <input
            type="text"
            placeholder="Search by case name or client..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white/60 backdrop-blur-sm border border-slate-200/60 rounded-lg text-sm focus:ring-2 focus:ring-teal-400 focus:border-transparent outline-none transition-all"
          />
        </div>

        {loading ? (
          <div className="py-20 flex flex-col items-center">
            <div className="relative w-10 h-10">
              <div className="absolute inset-0 border-[3px] border-slate-200 rounded-full" />
              <div className="absolute inset-0 border-[3px] border-transparent border-t-teal-500 rounded-full animate-spin" />
            </div>
            <p className="text-slate-500 mt-4 text-sm font-medium">Loading demand letters...</p>
          </div>
        ) : (
          <>
            {/* ── With demand letters ── */}
            {withDrafts.length > 0 && (
              <section>
                <div className="flex items-center gap-2 mb-3">
                  <CheckCircle className="w-4 h-4 text-emerald-500" />
                  <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">
                    Demand Letters — {withDrafts.reduce((a, { drafts }) => a + drafts.length, 0)}
                  </h2>
                </div>

                <div className="space-y-3">
                  {withDrafts.map(({ case: c, drafts }) =>
                    drafts.map(draft => (
                      <div
                        key={draft.id}
                        className="bg-white/60 backdrop-blur-sm border border-white/80 rounded-xl p-5 hover:shadow-md hover:bg-white/80 transition-all"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-start gap-4 min-w-0">
                            <div className="w-10 h-10 bg-teal-100 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5">
                              <FileText className="w-5 h-5 text-teal-600" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-slate-800 truncate">
                                {draft.draftName || 'Demand Letter'}
                              </p>
                              <p className="text-xs text-slate-500 mt-0.5">
                                {c.caseName} · {c.clientName}
                              </p>
                              <div className="flex items-center gap-3 mt-2 flex-wrap">
                                {draft.demandAmount ? (
                                  <span className="text-xs font-semibold text-slate-800 bg-slate-100 px-2 py-0.5 rounded-md">
                                    Demand: {formatAmount(draft.demandAmount)}
                                  </span>
                                ) : null}
                                <span className="text-xs text-slate-400">
                                  {formatDate(draft.createdAt)}
                                </span>
                                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                                  draft.status === 'FINAL'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-amber-50 text-amber-700'
                                }`}>
                                  {draft.status === 'FINAL' ? 'Final' : 'Draft'}
                                </span>
                                {draft.filePath && (
                                  <span className="text-xs text-slate-400">AI Generated</span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Actions */}
                          <div className="flex items-center gap-2 flex-shrink-0">
                            <button
                              onClick={() => navigate(`/case/${c.id}`, { state: { activeTab: 'drafts' } })}
                              className="flex items-center gap-1.5 px-3.5 py-2 border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-50 transition-all"
                            >
                              <ExternalLink className="w-3.5 h-3.5" /> Open in Case
                            </button>
                            <button
                              onClick={() => navigate(`/case/${c.id}`, { state: { activeTab: 'drafts', draftId: draft.id } })}
                              className="flex items-center gap-1.5 px-3.5 py-2 bg-teal-600 text-white text-xs font-semibold rounded-lg hover:bg-teal-700 transition-all shadow-sm"
                            >
                              Open & Edit <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>
            )}

            {/* ── No letter yet ── */}
            {withoutDrafts.length > 0 && (
              <section>
                <div className="flex items-center gap-2 mb-3">
                  <AlertCircle className="w-4 h-4 text-amber-500" />
                  <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">
                    No Letter Yet — {withoutDrafts.length}
                  </h2>
                </div>

                <div className="space-y-2">
                  {withoutDrafts.map(({ case: c }) => (
                    <div
                      key={c.id}
                      className="bg-white/60 backdrop-blur-sm border border-white/80 rounded-xl px-5 py-4 flex items-center justify-between hover:bg-white/80 transition-all"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-800 truncate">{c.caseName}</p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {c.clientName} · {c.incidentType || 'Motor Vehicle'} ·{' '}
                          {c.status === 'DRAFT_READY'
                            ? <span className="text-teal-600 font-medium">Ready to generate</span>
                            : <span className="text-amber-600">Documents still pending</span>
                          }
                        </p>
                      </div>

                      <button
                        onClick={() => navigate(`/case/${c.id}`, {
                          state: { activeTab: c.status === 'DRAFT_READY' ? 'drafts' : 'documents' }
                        })}
                        className={`flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-all flex-shrink-0 ml-4 ${
                          c.status === 'DRAFT_READY'
                            ? 'bg-teal-600 text-white hover:bg-teal-700 shadow-sm'
                            : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {c.status === 'DRAFT_READY' ? (
                          <><Zap className="w-3.5 h-3.5" /> Generate Now</>
                        ) : (
                          <>Go to Case <ArrowRight className="w-3.5 h-3.5" /></>
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* ── Truly empty ── */}
            {withDrafts.length === 0 && withoutDrafts.length === 0 && (
              <div className="bg-white/60 backdrop-blur-sm rounded-xl border border-white/80 py-20 text-center shadow-sm">
                <div className="w-14 h-14 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <FileText className="w-7 h-7 text-slate-400" />
                </div>
                <p className="text-slate-800 font-semibold mb-1">
                  {searchQuery ? 'No results found' : 'No demand letters yet'}
                </p>
                <p className="text-slate-500 text-sm">
                  {searchQuery
                    ? 'Try a different search term'
                    : 'Generate your first demand letter from a case'
                  }
                </p>
                {!searchQuery && (
                  <button
                    onClick={() => navigate('/cases')}
                    className="mt-5 px-5 py-2.5 bg-teal-600 text-white text-sm rounded-lg hover:bg-teal-700 transition-all font-medium"
                  >
                    Go to Cases
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </SidebarLayout>
  )
}
