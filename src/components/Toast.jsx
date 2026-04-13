import { useState, useEffect, useCallback } from 'react'
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react'

// Singleton event bus
const listeners = new Set()

export function toast(message, type = 'info', duration = 4000) {
  const id = Date.now() + Math.random()
  listeners.forEach((fn) => fn({ id, message, type, duration }))
  return id
}

toast.success = (msg, dur) => toast(msg, 'success', dur)
toast.error = (msg, dur) => toast(msg, 'error', dur)
toast.warning = (msg, dur) => toast(msg, 'warning', dur)
toast.info = (msg, dur) => toast(msg, 'info', dur)

const icons = {
  success: CheckCircle,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
}

const styles = {
  success: 'bg-emerald-50 border-emerald-200 text-emerald-800',
  error: 'bg-red-50 border-red-200 text-red-800',
  warning: 'bg-amber-50 border-amber-200 text-amber-800',
  info: 'bg-teal-50 border-teal-200 text-teal-800',
}

const iconStyles = {
  success: 'text-emerald-500',
  error: 'text-red-500',
  warning: 'text-amber-500',
  info: 'text-teal-500',
}

function ToastItem({ id, message, type, onRemove }) {
  useEffect(() => {
    // already handled by ToastContainer
  }, [])

  const Icon = icons[type] || Info

  return (
    <div
      className={`flex items-start gap-3 px-4 py-3 rounded-lg border shadow-lg text-sm font-medium max-w-sm animate-fade-in ${styles[type]}`}
    >
      <Icon className={`w-5 h-5 flex-shrink-0 mt-0.5 ${iconStyles[type]}`} />
      <span className="flex-1">{message}</span>
      <button onClick={() => onRemove(id)} className="opacity-60 hover:opacity-100">
        <X className="w-4 h-4" />
      </button>
    </div>
  )
}

export function ToastContainer() {
  const [toasts, setToasts] = useState([])

  const remove = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  useEffect(() => {
    const handler = (t) => {
      setToasts((prev) => [...prev, t])
      if (t.duration > 0) {
        setTimeout(() => remove(t.id), t.duration)
      }
    }
    listeners.add(handler)
    return () => listeners.delete(handler)
  }, [remove])

  if (toasts.length === 0) return null

  return (
    <div className="fixed bottom-6 right-6 z-[9999] flex flex-col gap-2">
      {toasts.map((t) => (
        <ToastItem key={t.id} {...t} onRemove={remove} />
      ))}
    </div>
  )
}
