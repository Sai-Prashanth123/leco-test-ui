import { useState, useRef, useEffect } from 'react'
import { useNavigate, Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { caseService } from '../services/caseService'
import { Bell, FileText, X, Scale, Plus, LayoutDashboard, ChevronDown, LogOut, Settings } from 'lucide-react'

export default function AppLayout({ children }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, logout } = useAuth()

  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [showNotifications, setShowNotifications] = useState(false)
  const [showUserMenu, setShowUserMenu] = useState(false)

  const notifPanelRef = useRef(null)
  const userMenuRef = useRef(null)

  useEffect(() => {
    loadNotifications()
  }, [])

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifPanelRef.current && !notifPanelRef.current.contains(e.target)) {
        setShowNotifications(false)
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setShowUserMenu(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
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
    } catch {
      // silently ignore
    }
  }

  const handleMarkRead = async (id) => {
    await caseService.markNotificationRead(id)
    setNotifications((prev) => prev.filter((n) => n.id !== id))
    setUnreadCount((prev) => Math.max(0, prev - 1))
  }

  const handleMarkAllRead = async () => {
    await caseService.markAllNotificationsRead()
    setNotifications([])
    setUnreadCount(0)
  }

  const isActive = (path) => location.pathname === path

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-slate-50 via-slate-100 to-teal-50">

      {/* ── Topbar ── */}
      <header className="bg-white border-b border-slate-200 shadow-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">

            {/* Left — logo + nav */}
            <div className="flex items-center gap-6">
              <Link to="/dashboard" className="flex items-center gap-2.5 flex-shrink-0">
                <div className="w-8 h-8 bg-teal-600 rounded-lg flex items-center justify-center">
                  <Scale className="w-4 h-4 text-white" />
                </div>
                <div className="hidden sm:block">
                  <p className="font-bold text-slate-800 text-sm leading-tight">LeCo</p>
                  <p className="text-slate-400 text-xs leading-tight">Legal Intelligence</p>
                </div>
              </Link>

              <nav className="hidden md:flex items-center gap-1">
                <Link
                  to="/dashboard"
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive('/dashboard')
                      ? 'bg-teal-50 text-teal-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-800'
                  }`}
                >
                  <LayoutDashboard className="w-4 h-4" />
                  All Cases
                </Link>
                <Link
                  to="/new-requisition"
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive('/new-requisition')
                      ? 'bg-teal-50 text-teal-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-800'
                  }`}
                >
                  <Plus className="w-4 h-4" />
                  New Case
                </Link>
              </nav>
            </div>

            {/* Right — notifications + user */}
            <div className="flex items-center gap-2">

              {/* Notifications */}
              <div className="relative" ref={notifPanelRef}>
                <button
                  onClick={() => { setShowNotifications((v) => !v); setShowUserMenu(false) }}
                  className="relative p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                  title="Notifications"
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[10px] rounded-full flex items-center justify-center font-bold">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {/* Notification dropdown */}
                {showNotifications && (
                  <div className="absolute right-0 top-full mt-2 w-96 bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden z-50">
                    <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-slate-50 to-teal-50/30 border-b border-slate-100">
                      <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                        <Bell className="w-4 h-4 text-teal-500" />
                        Notifications
                      </h3>
                      <div className="flex items-center gap-2">
                        {notifications.length > 0 && (
                          <button
                            onClick={handleMarkAllRead}
                            className="text-xs text-teal-600 hover:text-teal-800 font-medium"
                          >
                            Mark all read
                          </button>
                        )}
                        <button
                          onClick={() => setShowNotifications(false)}
                          className="p-1 text-slate-400 hover:text-slate-600 rounded"
                        >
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
                          <p className="text-slate-600 font-medium">All caught up!</p>
                          <p className="text-slate-400 text-sm mt-1">No new notifications</p>
                        </div>
                      ) : (
                        notifications.map((n) => (
                          <div
                            key={n.id}
                            className="px-4 py-3 border-b border-slate-100 hover:bg-teal-50/30 cursor-pointer transition-all"
                            onClick={() => {
                              handleMarkRead(n.id)
                              if (n.caseId) navigate(`/case/${n.caseId}`)
                              setShowNotifications(false)
                            }}
                          >
                            <p className="font-medium text-slate-800 text-sm">{n.title}</p>
                            <p className="text-slate-500 text-xs mt-0.5">{n.message}</p>
                            {n.caseName && (
                              <p className="text-xs text-slate-400 mt-1.5 flex items-center gap-1">
                                <FileText className="w-3 h-3" />
                                {n.caseName}
                              </p>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* User menu */}
              <div className="relative" ref={userMenuRef}>
                <button
                  onClick={() => { setShowUserMenu((v) => !v); setShowNotifications(false) }}
                  className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-slate-100 transition-colors"
                >
                  <div className="w-8 h-8 bg-gradient-to-br from-teal-500 to-teal-700 rounded-lg flex items-center justify-center text-white font-semibold text-sm">
                    {user?.firstName?.charAt(0) || 'A'}
                  </div>
                  <div className="hidden sm:block text-left">
                    <p className="text-sm font-medium text-slate-800 leading-tight">
                      {user?.firstName} {user?.lastName}
                    </p>
                    <p className="text-xs text-slate-400 leading-tight truncate max-w-[140px]">{user?.email}</p>
                  </div>
                  <ChevronDown className="w-4 h-4 text-slate-400 hidden sm:block" />
                </button>

                {showUserMenu && (
                  <div className="absolute right-0 top-full mt-2 w-52 bg-white rounded-xl shadow-xl border border-slate-200 overflow-hidden z-50">
                    <div className="px-4 py-3 border-b border-slate-100 bg-slate-50">
                      <p className="text-sm font-semibold text-slate-800">{user?.firstName} {user?.lastName}</p>
                      <p className="text-xs text-slate-500 truncate">{user?.email}</p>
                    </div>
                    <button className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-600 hover:bg-slate-50 transition-colors">
                      <Settings className="w-4 h-4" />
                      Settings
                    </button>
                    <button
                      onClick={logout}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors border-t border-slate-100"
                    >
                      <LogOut className="w-4 h-4" />
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            </div>

          </div>
        </div>
      </header>

      {/* ── Page content ── */}
      <main className="flex-1">
        {children}
      </main>

    </div>
  )
}
