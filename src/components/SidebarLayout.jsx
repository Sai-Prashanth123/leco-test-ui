import { useState, useEffect, useRef } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useSidebar } from '../context/SidebarContext'
import { caseService } from '../services/caseService'
import {
  Scale, LayoutDashboard, FolderOpen, FileText,
  BookTemplate, Bell, LogOut,
  ChevronLeft, ChevronRight, X, Plus,
} from 'lucide-react'

// ─── Sidebar ────────────────────────────────────────────────────────────────

function Sidebar() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const { collapsed, toggle, collapse, expand } = useSidebar()
  const [showSignOutConfirm, setShowSignOutConfirm] = useState(false)

  // Auto-collapse on case detail, auto-expand everywhere else
  useEffect(() => {
    if (location.pathname.startsWith('/case/')) {
      collapse()
    } else {
      expand()
    }
  }, [location.pathname])

  const isActive = (path) => location.pathname === path

  const navItems = [
    { label: 'Dashboard',      icon: LayoutDashboard, path: '/dashboard' },
    { label: 'All Cases',      icon: FolderOpen,      path: '/cases' },
    { label: 'Demand Letters', icon: FileText,         path: '/demand-letters' },
    { label: 'Templates',      icon: BookTemplate,     path: '/templates' },
  ]

  return (
    <aside
      className={`flex flex-col bg-white/80 backdrop-blur-xl border-r border-slate-200/50 flex-shrink-0 h-screen sticky top-0 transition-all duration-300 z-30 ${
        collapsed ? 'w-16' : 'w-60'
      }`}
    >
      {/* Logo */}
      <div className={`flex items-center gap-3 px-4 py-5 border-b border-slate-100 ${collapsed ? 'justify-center px-0' : ''}`}>
        <div className="w-9 h-9 bg-teal-600 rounded-lg flex items-center justify-center flex-shrink-0">
          <Scale className="w-5 h-5 text-white" />
        </div>
        {!collapsed && (
          <p className="font-bold text-slate-900 text-sm">LeCo</p>
        )}
      </div>

      {/* Nav items */}
      <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto">
        {navItems.map(item => {
          const Icon   = item.icon
          const active = isActive(item.path)
          return (
            <Link
              key={item.path}
              to={item.path}
              title={collapsed ? item.label : undefined}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all ${
                active
                  ? 'bg-teal-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              } ${collapsed ? 'justify-center' : ''}`}
            >
              <Icon className="w-5 h-5 flex-shrink-0" />
              {!collapsed && (
                <span className="text-sm font-medium truncate">{item.label}</span>
              )}
            </Link>
          )
        })}

        {/* Divider */}
        <div className="pt-2 pb-1">
          <div className="border-t border-slate-100" />
        </div>

        {/* New Case — visually distinct as an action, not a nav destination */}
        <Link
          to="/new-requisition"
          title={collapsed ? 'New Case' : undefined}
          className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all border border-teal-200 text-teal-700 bg-teal-50/60 hover:bg-teal-600 hover:text-white hover:border-teal-600 ${
            collapsed ? 'justify-center' : ''
          }`}
        >
          <Plus className="w-5 h-5 flex-shrink-0" />
          {!collapsed && <span className="text-sm font-semibold">New Case</span>}
        </Link>
      </nav>

      {/* Bottom */}
      <div className="border-t border-slate-100 p-2 space-y-1">

        {/* User info */}
        <div
          className={`flex items-center gap-3 px-3 py-2.5 rounded-lg ${collapsed ? 'justify-center' : ''}`}
          title={collapsed ? `${user?.firstName} ${user?.lastName}` : undefined}
        >
          <div className="w-8 h-8 bg-gradient-to-br from-teal-500 to-teal-700 rounded-lg flex items-center justify-center text-white font-semibold text-sm flex-shrink-0">
            {user?.firstName?.charAt(0) || 'A'}
          </div>
          {!collapsed && (
            <p className="text-sm font-medium text-slate-800 truncate">
              {user?.firstName} {user?.lastName}
            </p>
          )}
        </div>

        {/* Sign Out with confirmation */}
        {showSignOutConfirm && !collapsed ? (
          <div className="mx-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 space-y-2">
            <p className="text-xs text-slate-600">Sign out of LeCo?</p>
            <div className="flex gap-2">
              <button
                onClick={logout}
                className="flex-1 text-xs font-semibold bg-red-600 hover:bg-red-700 text-white rounded-md py-1 transition-colors"
              >
                Sign Out
              </button>
              <button
                onClick={() => setShowSignOutConfirm(false)}
                className="flex-1 text-xs font-semibold bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-md py-1 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => collapsed ? logout() : setShowSignOutConfirm(true)}
            title={collapsed ? 'Sign Out' : undefined}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all text-slate-500 hover:bg-red-50 hover:text-red-600 ${
              collapsed ? 'justify-center' : ''
            }`}
          >
            <LogOut className="w-5 h-5 flex-shrink-0" />
            {!collapsed && <span className="text-sm font-medium">Sign Out</span>}
          </button>
        )}

        {/* Collapse toggle */}
        <button
          onClick={toggle}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-slate-400 hover:bg-slate-50 hover:text-slate-600 transition-all ${
            collapsed ? 'justify-center' : 'justify-end'
          }`}
        >
          {collapsed
            ? <ChevronRight className="w-4 h-4" />
            : <><span className="text-xs">Collapse</span><ChevronLeft className="w-4 h-4" /></>
          }
        </button>
      </div>
    </aside>
  )
}

// ─── Notification Panel ────────────────────────────────────────────────────

function NotificationPanel({ notifications, onMarkRead, onMarkAll, onClose }) {
  return (
    <div className="absolute right-0 top-12 w-96 bg-white/80 backdrop-blur-xl rounded-xl shadow-2xl border border-slate-200/60 overflow-hidden z-50">
      <div className="flex items-center justify-between px-4 py-3 bg-slate-50 border-b border-slate-100">
        <h3 className="font-semibold text-slate-800 text-sm flex items-center gap-2">
          <Bell className="w-4 h-4 text-teal-500" />
          Notifications
        </h3>
        <div className="flex items-center gap-3">
          {notifications.length > 0 && (
            <button
              onClick={onMarkAll}
              className="text-xs text-teal-600 hover:text-teal-800 font-medium"
            >
              Mark all read
            </button>
          )}
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 rounded">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
      <div className="overflow-y-auto max-h-80">
        {notifications.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <Bell className="w-6 h-6 text-slate-400" />
            </div>
            <p className="text-slate-600 font-medium text-sm">All caught up!</p>
            <p className="text-slate-400 text-xs mt-1">No new notifications</p>
          </div>
        ) : notifications.map(n => (
          <div
            key={n.id}
            onClick={() => onMarkRead(n)}
            className="px-4 py-3 border-b border-slate-100 hover:bg-teal-50/40 cursor-pointer transition-all"
          >
            <p className="font-medium text-slate-800 text-sm">{n.title}</p>
            <p className="text-slate-500 text-xs mt-0.5">{n.message}</p>
            {n.caseName && (
              <p className="text-xs text-slate-400 mt-1.5 flex items-center gap-1">
                <FileText className="w-3 h-3" /> {n.caseName}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Layout wrapper ────────────────────────────────────────────────────────

export default function SidebarLayout({ children, title, subtitle, breadcrumb }) {
  const navigate = useNavigate()

  const [notifications, setNotifications]   = useState([])
  const [unreadCount, setUnreadCount]       = useState(0)
  const [showNotifPanel, setShowNotifPanel] = useState(false)
  const notifRef = useRef(null)

  useEffect(() => {
    loadNotifications()
  }, [])

  useEffect(() => {
    const handler = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifPanel(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const loadNotifications = async () => {
    try {
      const [countRes, notifsRes] = await Promise.all([
        caseService.getNotificationCount(),
        caseService.getNotifications(true),
      ])
      setUnreadCount(countRes?.data?.count ?? countRes?.count ?? 0)
      const data = notifsRes?.data || notifsRes
      setNotifications(Array.isArray(data) ? data : [])
    } catch {}
  }

  const handleMarkRead = async (n) => {
    await caseService.markNotificationRead(n.id)
    setNotifications(prev => prev.filter(x => x.id !== n.id))
    setUnreadCount(prev => Math.max(0, prev - 1))
    if (n.caseId) navigate(`/case/${n.caseId}`)
    setShowNotifPanel(false)
  }

  const handleMarkAll = async () => {
    await caseService.markAllNotificationsRead()
    setNotifications([])
    setUnreadCount(0)
  }

  return (
    <div className="flex h-screen overflow-hidden relative bg-gradient-to-br from-teal-50/80 via-white to-slate-100/80">

      {/* Background gradient orbs — give glass surfaces something to blur against */}
      <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden">
        <div className="absolute -top-40 -left-40 w-[500px] h-[500px] bg-teal-200/30 rounded-full blur-3xl" />
        <div className="absolute top-1/3 -right-32 w-[420px] h-[420px] bg-sky-200/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 left-1/3 w-[480px] h-[480px] bg-teal-100/25 rounded-full blur-3xl" />
      </div>

      <Sidebar />

      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar — glass */}
        <header className="bg-white/70 backdrop-blur-xl border-b border-slate-200/50 px-6 h-16 flex items-center justify-between flex-shrink-0">
          <div>
            {breadcrumb ? (
              <nav className="flex items-center gap-1.5">
                {breadcrumb.map((item, i) => (
                  <span key={i} className="flex items-center gap-1.5">
                    {i > 0 && <ChevronRight className="w-3.5 h-3.5 text-slate-300 flex-shrink-0" />}
                    {item.href ? (
                      <Link
                        to={item.href}
                        className="text-sm text-slate-400 hover:text-slate-700 font-medium transition-colors"
                      >
                        {item.label}
                      </Link>
                    ) : (
                      <span className="text-sm font-semibold text-slate-800 truncate max-w-xs">
                        {item.label}
                      </span>
                    )}
                  </span>
                ))}
              </nav>
            ) : (
              <>
                {title && <h1 className="text-lg font-bold text-slate-800">{title}</h1>}
                {subtitle && <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>}
              </>
            )}
          </div>

          {/* Notification bell — top bar only */}
          <div className="relative" ref={notifRef}>
            <button
              onClick={() => setShowNotifPanel(v => !v)}
              className="relative p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[10px] rounded-full flex items-center justify-center font-bold">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
            {showNotifPanel && (
              <NotificationPanel
                notifications={notifications}
                onMarkRead={handleMarkRead}
                onMarkAll={handleMarkAll}
                onClose={() => setShowNotifPanel(false)}
              />
            )}
          </div>
        </header>

        {/* Scrollable page content */}
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  )
}
