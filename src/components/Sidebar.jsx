import { useState, useEffect } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  FolderOpen,
  Plus,
  Bell,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Scale,
  LayoutDashboard,
} from 'lucide-react'

export default function Sidebar({ unreadCount = 0, onNotificationClick }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const isCaseDetail = location.pathname.startsWith('/case/')

  const [collapsed, setCollapsed] = useState(() => {
    // Auto-collapse on case detail pages for maximum content width
    if (location.pathname.startsWith('/case/')) return true
    return localStorage.getItem('sidebar-collapsed') === 'true'
  })

  // Auto-collapse when entering a case, restore preference when leaving
  useEffect(() => {
    if (isCaseDetail) {
      setCollapsed(true)
    } else {
      setCollapsed(localStorage.getItem('sidebar-collapsed') === 'true')
    }
  }, [isCaseDetail])

  const handleToggle = () => {
    const next = !collapsed
    setCollapsed(next)
    // Only persist the preference when outside case detail
    if (!isCaseDetail) {
      localStorage.setItem('sidebar-collapsed', next)
    }
  }

  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + '/')

  const navItems = [
    {
      label: 'All Cases',
      icon: LayoutDashboard,
      path: '/dashboard',
      exact: true,
    },
    {
      label: 'New Case',
      icon: Plus,
      path: '/new-requisition',
    },
  ]

  return (
    <aside
      className={`flex flex-col bg-slate-900 text-white transition-all duration-300 flex-shrink-0 h-screen sticky top-0 ${
        collapsed ? 'w-16' : 'w-60'
      }`}
    >
      {/* Logo */}
      <div className={`flex items-center gap-3 px-4 py-5 border-b border-slate-700/50 ${collapsed ? 'justify-center px-0' : ''}`}>
        <div className="w-9 h-9 bg-teal-600 rounded-lg flex items-center justify-center flex-shrink-0">
          <Scale className="w-5 h-5 text-white" />
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <p className="font-bold text-white text-sm leading-tight">LeCo</p>
            <p className="text-slate-400 text-xs truncate">Legal Intelligence</p>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon
          const active = item.exact
            ? location.pathname === item.path
            : isActive(item.path)
          return (
            <Link
              key={item.path}
              to={item.path}
              title={collapsed ? item.label : undefined}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all group ${
                active
                  ? 'bg-teal-600 text-white shadow-md'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              } ${collapsed ? 'justify-center' : ''}`}
            >
              <Icon className="w-5 h-5 flex-shrink-0" />
              {!collapsed && (
                <span className="text-sm font-medium truncate">{item.label}</span>
              )}
            </Link>
          )
        })}

        {/* Notifications */}
        <button
          onClick={onNotificationClick}
          title={collapsed ? 'Notifications' : undefined}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all text-slate-300 hover:bg-slate-800 hover:text-white relative ${
            collapsed ? 'justify-center' : ''
          }`}
        >
          <div className="relative flex-shrink-0">
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[10px] rounded-full w-4 h-4 flex items-center justify-center font-bold">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </div>
          {!collapsed && (
            <span className="text-sm font-medium flex-1 text-left">Notifications</span>
          )}
          {!collapsed && unreadCount > 0 && (
            <span className="bg-red-500 text-white text-xs rounded-full px-1.5 py-0.5 font-semibold">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>
      </nav>

      {/* Bottom section */}
      <div className="border-t border-slate-700/50 p-2 space-y-1">
        <button
          title={collapsed ? 'Settings' : undefined}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all text-slate-300 hover:bg-slate-800 hover:text-white ${
            collapsed ? 'justify-center' : ''
          }`}
        >
          <Settings className="w-5 h-5 flex-shrink-0" />
          {!collapsed && <span className="text-sm font-medium">Settings</span>}
        </button>

        {/* User */}
        <div
          className={`flex items-center gap-3 px-3 py-2.5 rounded-lg ${
            collapsed ? 'justify-center' : ''
          }`}
          title={collapsed ? `${user?.firstName} ${user?.lastName}` : undefined}
        >
          <div className="w-8 h-8 bg-gradient-to-br from-teal-500 to-teal-700 rounded-lg flex items-center justify-center text-white font-semibold text-sm flex-shrink-0">
            {user?.firstName?.charAt(0) || 'A'}
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-white truncate">
                {user?.firstName} {user?.lastName}
              </p>
              <p className="text-xs text-slate-400 truncate">{user?.email}</p>
            </div>
          )}
        </div>

        <button
          onClick={logout}
          title={collapsed ? 'Sign Out' : undefined}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all text-slate-400 hover:bg-red-900/40 hover:text-red-400 ${
            collapsed ? 'justify-center' : ''
          }`}
        >
          <LogOut className="w-5 h-5 flex-shrink-0" />
          {!collapsed && <span className="text-sm font-medium">Sign Out</span>}
        </button>

        {/* Collapse toggle */}
        <button
          onClick={handleToggle}
          className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all text-slate-500 hover:bg-slate-800 hover:text-slate-300 ${
            collapsed ? 'justify-center' : 'justify-end'
          }`}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <>
              <span className="text-xs">Collapse</span>
              <ChevronLeft className="w-4 h-4" />
            </>
          )}
        </button>
      </div>
    </aside>
  )
}
