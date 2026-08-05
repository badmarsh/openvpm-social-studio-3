import React from 'react';
import {
  Menu,
  UserCheck,
  ShieldAlert,
  LayoutDashboard,
  Calendar,
  MessageSquare,
  BookOpen,
  MoreHorizontal,
  ChevronRight,
} from 'lucide-react';
import { UserRole, BrandKit } from '../types';

interface HeaderProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  role: UserRole;
  setRole: (role: UserRole) => void;
  brandKit: BrandKit;
  setMobileOpen: (open: boolean) => void;
  collapsed: boolean;
}

const TAB_LABELS: Record<string, { section: string; page: string }> = {
  dashboard: { section: 'Marketing', page: 'Nástenka' },
  calendar: { section: 'Marketing', page: 'Kalendár obsahu' },
  templates: { section: 'Marketing', page: 'Šablóny' },
  wizard: { section: 'Marketing', page: 'AI Generátor' },
  automations: { section: 'Komunikácia', page: 'CRM Automaty' },
  crm: { section: 'Komunikácia', page: 'Klienti & Pacienti' },
  reviews: { section: 'Komunikácia', page: 'Recenzie' },
  inbox: { section: 'Komunikácia', page: 'Omnichannel Inbox' },
  canvas: { section: 'Klinické dokumenty', page: 'AI Canvas (SOP)' },
  scribe: { section: 'Klinické dokumenty', page: 'AI Scribe (Záznamy)' },
  'competitor-analysis': { section: 'Klinické dokumenty', page: 'Analýza Konkurencie' },
  brandkit: { section: 'Nastavenia', page: 'Brand Kit' },
};

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  setCurrentTab,
  role,
  setRole,
  setMobileOpen,
  collapsed,
}) => {
  const crumbs = TAB_LABELS[currentTab] || { section: 'Studio', page: 'Prehľad' };

  return (
    <>
      {/* Top Header Bar */}
      <header
        className="sticky top-0 z-20 transition-all duration-300"
        style={{
          marginLeft: typeof window !== 'undefined' && window.innerWidth >= 768
            ? collapsed ? '64px' : '220px'
            : 0,
          backgroundColor: 'rgba(250,250,249,0.92)',
          backdropFilter: 'blur(8px)',
          borderBottom: '1px solid #e5e2dc',
        }}
      >
        <div
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4"
        >
          {/* Left: Hamburger + Breadcrumb */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="md:hidden p-2 rounded-lg border cursor-pointer transition-colors"
              style={{ borderColor: '#e5e2dc', backgroundColor: '#fff', color: '#134027' }}
              aria-label="Otvoriť menu"
            >
              <Menu className="w-4 h-4" />
            </button>

            <nav className="flex items-center gap-1 text-sm" aria-label="breadcrumb">
              <span style={{ color: '#8e9e94' }}>{crumbs.section}</span>
              <ChevronRight className="w-3.5 h-3.5" style={{ color: '#ccc8bf' }} />
              <span className="font-semibold" style={{ color: '#1e2a22' }}>{crumbs.page}</span>
            </nav>
          </div>

          {/* Right: Role Switcher */}
          <div
            className="flex items-center p-0.5 rounded-lg"
            style={{ background: '#f0eeea', border: '1px solid #e5e2dc' }}
          >
            <button
              onClick={() => setRole('drafter')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer"
              style={{
                backgroundColor: role === 'drafter' ? '#134027' : 'transparent',
                color: role === 'drafter' ? '#fff' : '#586b60',
              }}
            >
              <UserCheck className="w-3.5 h-3.5" style={{ color: role === 'drafter' ? '#c9a227' : 'currentColor' }} />
              <span className="hidden sm:inline">Tvorca</span>
            </button>
            <button
              onClick={() => setRole('approver')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer"
              style={{
                backgroundColor: role === 'approver' ? '#134027' : 'transparent',
                color: role === 'approver' ? '#fff' : '#586b60',
              }}
            >
              <ShieldAlert className="w-3.5 h-3.5" style={{ color: role === 'approver' ? '#c9a227' : 'currentColor' }} />
              <span className="hidden sm:inline">Schvaľovateľ</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around px-2 py-1.5 shadow-xl"
        style={{ backgroundColor: 'rgba(255,255,255,0.97)', backdropFilter: 'blur(8px)', borderTop: '1px solid #e5e2dc' }}
      >
        {[
          { id: 'dashboard', icon: LayoutDashboard, label: 'Nástenka' },
          { id: 'calendar', icon: Calendar, label: 'Kalendár' },
          { id: 'reviews', icon: MessageSquare, label: 'Recenzie' },
          { id: 'canvas', icon: BookOpen, label: 'Canvas' },
        ].map(({ id, icon: Icon, label }) => (
          <button
            key={id}
            onClick={() => setCurrentTab(id)}
            className="flex flex-col items-center gap-1 p-2 rounded-xl text-[10px] font-semibold min-w-[56px] min-h-[48px] justify-center cursor-pointer transition-colors"
            style={{ color: currentTab === id ? '#134027' : '#8e9e94', backgroundColor: currentTab === id ? 'rgba(19,64,39,0.07)' : 'transparent' }}
          >
            <Icon className="w-5 h-5" />
            <span>{label}</span>
          </button>
        ))}
        <button
          onClick={() => setMobileOpen(true)}
          className="flex flex-col items-center gap-1 p-2 rounded-xl text-[10px] font-semibold min-w-[56px] min-h-[48px] justify-center text-stone-400 cursor-pointer"
        >
          <MoreHorizontal className="w-5 h-5" />
          <span>Viac</span>
        </button>
      </nav>
    </>
  );
};
