import { createContext, useContext, useState } from 'react'

const SidebarContext = createContext(null)

export function SidebarProvider({ children }) {
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem('sidebar-collapsed') === 'true'
  )

  const toggle = () => {
    setCollapsed(prev => {
      const next = !prev
      localStorage.setItem('sidebar-collapsed', String(next))
      return next
    })
  }

  const collapse = () => {
    setCollapsed(true)
    localStorage.setItem('sidebar-collapsed', 'true')
  }

  const expand = () => {
    setCollapsed(false)
    localStorage.setItem('sidebar-collapsed', 'false')
  }

  return (
    <SidebarContext.Provider value={{ collapsed, toggle, collapse, expand }}>
      {children}
    </SidebarContext.Provider>
  )
}

export function useSidebar() {
  return useContext(SidebarContext)
}
