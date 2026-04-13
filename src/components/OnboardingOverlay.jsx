import { useState } from 'react'
import { Scale, FolderOpen, Upload, Sparkles, FileText, ArrowRight, X } from 'lucide-react'

const steps = [
  {
    icon: FolderOpen,
    color: 'bg-teal-100 text-teal-600',
    title: 'Create a Case',
    description:
      'Start by clicking "New Case". Enter the case name, client name, and client email. LeCo will automatically send your client an intake form.',
  },
  {
    icon: FileText,
    color: 'bg-emerald-100 text-emerald-600',
    title: 'Client Completes Intake',
    description:
      'Your client receives a secure link to fill out their story, incident details, and upload supporting documents — no login required.',
  },
  {
    icon: Upload,
    color: 'bg-sky-100 text-sky-600',
    title: 'Upload Case Documents',
    description:
      'Add police reports, medical records, insurance correspondence, and photos to the Documents tab. Tag each file for AI accuracy.',
  },
  {
    icon: Sparkles,
    color: 'bg-purple-100 text-purple-600',
    title: 'Fill Case Sections with AI',
    description:
      'Use "AI Extract All" on the Case Details tab to automatically populate Liability, Injuries, Damages, and other sections from your documents.',
  },
  {
    icon: Scale,
    color: 'bg-amber-100 text-amber-600',
    title: 'Generate Demand Letter',
    description:
      'Click "Generate Demand Draft" to have LeCo\'s AI agents produce a complete, jurisdiction-aware demand letter in 3–8 minutes.',
  },
]

export default function OnboardingOverlay({ onDismiss }) {
  const [step, setStep] = useState(0)

  const isLast = step === steps.length - 1
  const current = steps[step]
  const Icon = current.icon

  return (
    <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-[9998] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-8 relative">
        <button
          onClick={onDismiss}
          className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Step indicator */}
        <div className="flex items-center gap-1.5 mb-6">
          {steps.map((_, i) => (
            <div
              key={i}
              className={`h-1.5 rounded-full transition-all ${
                i === step ? 'w-6 bg-teal-600' : i < step ? 'w-3 bg-teal-300' : 'w-3 bg-slate-200'
              }`}
            />
          ))}
        </div>

        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-5 ${current.color}`}>
          <Icon className="w-7 h-7" />
        </div>

        <h2 className="text-xl font-bold text-slate-800 mb-3">{current.title}</h2>
        <p className="text-slate-500 leading-relaxed text-sm">{current.description}</p>

        <div className="flex items-center justify-between mt-8">
          <button
            onClick={onDismiss}
            className="text-sm text-slate-400 hover:text-slate-600 transition-colors"
          >
            Skip tour
          </button>
          <div className="flex gap-2">
            {step > 0 && (
              <button
                onClick={() => setStep(step - 1)}
                className="px-4 py-2 text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg font-medium text-sm transition-colors"
              >
                Back
              </button>
            )}
            <button
              onClick={() => {
                if (isLast) {
                  onDismiss()
                } else {
                  setStep(step + 1)
                }
              }}
              className="px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg font-medium text-sm transition-colors flex items-center gap-2"
            >
              {isLast ? 'Get started' : 'Next'}
              {!isLast && <ArrowRight className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
