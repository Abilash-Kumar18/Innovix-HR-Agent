import React from 'react';
import { LayoutDashboard, Users, BookOpen, Settings, LogOut, Bell, ChevronLeft, ChevronRight, MessageSquare, Calendar as CalendarIcon, X } from 'lucide-react';

interface SidebarProps {
  activePage: string;
  setActivePage: (page: string) => void;
  onLogout: () => void;
  isCollapsed: boolean;
  toggleSidebar: () => void;
  role?: 'hr' | 'employee';
  user?: any;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ 
  activePage, 
  setActivePage, 
  onLogout, 
  isCollapsed, 
  toggleSidebar, 
  role = 'hr',
  mobileOpen = false,
  onCloseMobile
}) => {
  
  const allMenuItems = [
    { id: 'dashboard', icon: LayoutDashboard, label: "Dashboard" },
    { id: 'employees', icon: Users, label: role === 'hr' ? "All Employees" : "My Team" },
    { id: 'calendar', icon: CalendarIcon, label: "Calendar" },
    { id: 'notifications', icon: Bell, label: role === 'hr' ? "Approvals & Alerts" : "Leave & Alerts" },
    { id: 'chat', icon: MessageSquare, label: role === 'hr' ? "AI Copilot" : "AI Assistant" }, 
    { id: 'policies', icon: BookOpen, label: "Policies & Docs", hidden: role === 'employee' },
    { id: 'settings', icon: Settings, label: "Settings" },
  ];

  const visibleMenuItems = allMenuItems.filter(item => !item.hidden);

  const handleNavClick = (id: string) => {
    setActivePage(id);
    onCloseMobile?.();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px] z-40 md:hidden"
          onClick={onCloseMobile}
        />
      )}
      <aside 
        className={`
          h-screen bg-white fixed left-0 top-0 flex flex-col border-r border-slate-100 z-50 transition-all duration-300
          ${isCollapsed ? 'md:w-20' : 'md:w-64'} w-64
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
          p-4
        `}
      >
        {/* 1. Logo & Inline Collapse Toggle */}
        <div className={`flex items-center ${isCollapsed ? 'md:justify-center' : 'justify-between'} gap-2 mb-8 px-1 h-10`}>
          <div className={`flex items-center gap-3 overflow-hidden ${isCollapsed ? 'md:hidden' : ''}`}>
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-lime-500 to-green-600 flex items-center justify-center text-white font-bold text-xl shadow-lg shadow-lime-200 shrink-0">
              I
            </div>
            <h1 className="text-2xl font-bold text-slate-800 tracking-tight whitespace-nowrap">
              Innovix HR
            </h1>
          </div>

          <button
            onClick={toggleSidebar}
            className="hidden md:flex w-8 h-8 items-center justify-center rounded-full bg-slate-50 hover:bg-lime-50 text-slate-500 hover:text-lime-700 border border-slate-200 transition-colors shrink-0"
            title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          >
            {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>

          {onCloseMobile && (
            <button
              onClick={onCloseMobile}
              className="md:hidden p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              aria-label="Close menu"
            >
              <X size={20} />
            </button>
          )}
        </div>

        {/* 3. Navigation Menu */}
        <nav className="flex-1 space-y-2 overflow-y-auto">
          {visibleMenuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => handleNavClick(item.id)}
              className={`
                w-full flex items-center gap-4 px-3 py-3 rounded-full transition-all duration-300 font-medium
                ${activePage === item.id
                  ? 'bg-gradient-to-r from-lime-500 to-green-500 text-white shadow-md shadow-lime-200' 
                  : 'text-slate-500 hover:bg-slate-50 hover:text-lime-600'
                }
                justify-start
              `}
              title={isCollapsed ? item.label : ''}
            >
              <item.icon size={20} className="shrink-0" />
              <span 
                className={`whitespace-nowrap transition-all duration-300 origin-left
                  ${isCollapsed ? 'md:opacity-0 md:w-0 md:scale-0' : 'opacity-100 w-auto scale-100'}
                `}
              >
                {item.label}
              </span>
            </button>
          ))}
        </nav>

        {/* 4. Logout Section */}
        <div className="pt-6 border-t border-slate-100">
          <button 
            onClick={onLogout}
            className="w-full flex items-center gap-4 px-3 py-3 text-red-500 hover:bg-red-50 rounded-xl transition-colors font-medium justify-start"
            title="Logout"
          >
            <LogOut size={20} className="shrink-0" />
            <span 
              className={`whitespace-nowrap transition-all duration-300 origin-left
                ${isCollapsed ? 'md:opacity-0 md:w-0 md:scale-0' : 'opacity-100 w-auto scale-100'}
              `}
            >
              Logout
            </span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;