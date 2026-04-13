import { useNavigate } from 'react-router-dom'
import { BookTemplate, Plus, Lock, ArrowRight } from 'lucide-react'
import SidebarLayout from '../components/SidebarLayout'

const SAMPLE_TEMPLATES = [
  {
    id: 1,
    name: 'Motor Vehicle Accident',
    description: 'Standard demand letter for auto accident PI cases with medical bills, lost wages, and pain & suffering.',
    tags: ['Motor Vehicle', 'Personal Injury'],
    locked: false,
  },
  {
    id: 2,
    name: 'Premises Liability — Slip & Fall',
    description: 'Template for slip and fall cases on commercial or residential property.',
    tags: ['Premises Liability'],
    locked: false,
  },
  {
    id: 3,
    name: 'Workplace Injury',
    description: 'For workplace accident cases involving employer negligence or OSHA violations.',
    tags: ['Workplace', 'Personal Injury'],
    locked: true,
  },
  {
    id: 4,
    name: 'Public Transit Accident',
    description: 'Demand letter template for injuries sustained on buses, trains, or other public transit.',
    tags: ['Transit', 'Personal Injury'],
    locked: true,
  },
]

export default function Templates() {
  const navigate = useNavigate()

  return (
    <SidebarLayout title="Templates" subtitle="Demand letter templates for common case types">
      <div className="max-w-4xl mx-auto px-6 py-6 space-y-6">

        {/* Coming soon banner */}
        <div className="bg-teal-50/70 backdrop-blur-sm border border-teal-200/60 rounded-xl px-5 py-4 flex items-start gap-4">
          <div className="w-9 h-9 bg-teal-600 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
            <BookTemplate className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="text-sm font-semibold text-teal-900">Template editor coming soon</p>
            <p className="text-xs text-teal-700 mt-1 leading-relaxed">
              You'll be able to create, edit, and manage custom demand letter templates. For now, LeCo uses built-in templates automatically when generating demand letters.
            </p>
          </div>
        </div>

        {/* Template cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {SAMPLE_TEMPLATES.map(template => (
            <div
              key={template.id}
              className={`backdrop-blur-sm border rounded-xl p-5 transition-all ${
                template.locked
                  ? 'bg-white/40 border-white/60 opacity-60'
                  : 'bg-white/60 border-white/80 hover:shadow-md hover:bg-white/80 cursor-pointer'
              }`}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="w-9 h-9 bg-slate-100 rounded-lg flex items-center justify-center">
                  <BookTemplate className="w-5 h-5 text-slate-500" />
                </div>
                {template.locked && (
                  <div className="flex items-center gap-1 text-xs text-slate-400 bg-slate-100 px-2 py-1 rounded-full">
                    <Lock className="w-3 h-3" /> Coming soon
                  </div>
                )}
              </div>

              <p className="text-sm font-semibold text-slate-800 mb-1">{template.name}</p>
              <p className="text-xs text-slate-500 leading-relaxed mb-3">{template.description}</p>

              <div className="flex flex-wrap gap-1.5 mb-4">
                {template.tags.map(tag => (
                  <span
                    key={tag}
                    className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-medium"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              {!template.locked && (
                <button className="flex items-center gap-1.5 text-xs font-semibold text-teal-600 hover:text-teal-800 transition-colors">
                  Use template <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}

          {/* Add custom template card */}
          <div className="bg-white/30 backdrop-blur-sm border-2 border-dashed border-slate-200/60 rounded-xl p-5 flex flex-col items-center justify-center text-center min-h-[160px] hover:border-teal-300 hover:bg-teal-50/40 transition-all cursor-pointer group">
            <div className="w-9 h-9 bg-slate-100 group-hover:bg-teal-100 rounded-lg flex items-center justify-center mb-3 transition-colors">
              <Plus className="w-5 h-5 text-slate-400 group-hover:text-teal-600 transition-colors" />
            </div>
            <p className="text-sm font-semibold text-slate-500 group-hover:text-teal-700 transition-colors">
              Custom Template
            </p>
            <p className="text-xs text-slate-400 mt-1">Coming soon</p>
          </div>
        </div>

      </div>
    </SidebarLayout>
  )
}
