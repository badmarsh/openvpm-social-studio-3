import React, { useState } from 'react';
import {
  LayoutDashboard,
  Calendar,
  Grid,
  Wand2,
  Zap,
  Users,
  MessageSquare,
  BookOpen,
  Building2,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Stethoscope,
  X,
  Mic,
  Map,
  Video,
  Bot,
  Package,
  Microscope,
  Brain,
  Activity,
  Inbox,
  CreditCard,
  Pill,
  Clock,
  Beaker,
  ChevronDown
} from 'lucide-react';

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
  pendingReviewsCount?: number;
  pendingApprovalsCount?: number;
}

// Core functional nav items
const coreSections = [
  {
    title: 'Marketing',
    items: [
      { id: 'dashboard', label: 'Nástenka', icon: LayoutDashboard },
      { id: 'calendar', label: 'Kalendár obsahu', icon: Calendar },
      { id: 'wizard', label: 'AI Generátor', icon: Wand2, highlight: true },
      { id: 'templates', label: 'Šablóny', icon: Grid },
    ]
  },
  {
    title: 'Komunikácia',
    items: [
      { id: 'inbox', label: 'Omnichannel Inbox', icon: Inbox },
      { id: 'reviews', label: 'Recenzie', icon: MessageSquare },
      { id: 'automations', label: 'CRM Automaty', icon: Zap },
      { id: 'crm', label: 'Klienti & Pacienti', icon: Users },
    ]
  },
  {
    title: 'Klinické dokumenty',
    items: [
      { id: 'canvas', label: 'AI Canvas (SOP)', icon: BookOpen },
      { id: 'scribe', label: 'AI Scribe (Záznamy)', icon: Mic },
      { id: 'competitor-analysis', label: 'Analýza Konkurencie', icon: Map },
      { id: 'brandkit', label: 'Brand Kit', icon: Building2 },
    ]
  },
];

// Vision items – clearly marked as coming soon
const visionItems = [
  { id: 'chatbot', label: 'AI Chatbot', icon: Bot },
  { id: 'diagnostics', label: 'AI Diagnostika (RTG)', icon: Microscope },
  { id: 'copilot', label: 'AI Copilot (Účtovanie)', icon: Brain },
  { id: 'wearables', label: 'Smart Wearables', icon: Activity },
  { id: 'telemedicine', label: 'Telemedicína', icon: Video },
  { id: 'prescriptions', label: 'Digitálne Predpisy', icon: Pill },
  { id: 'payments', label: 'Smart Platby', icon: CreditCard },
  { id: 'inventory', label: 'AI Sklad', icon: Package },
  { id: 'rostering', label: 'Smart Rostering', icon: Clock },
  { id: 'innovations', label: 'Inovácie & Výskum', icon: Beaker },
  { id: 'suppliers', label: 'Dodávatelia', icon: Package },
];

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  setCurrentTab,
  collapsed,
  setCollapsed,
  mobileOpen,
  setMobileOpen,
  pendingReviewsCount = 0,
}) => {
  const [visionExpanded, setVisionExpanded] = useState(false);

  const getBadge = (id: string) => {
    if (id === 'reviews' && pendingReviewsCount > 0) return String(pendingReviewsCount);
    return undefined;
  };

  const handleSelectTab = (id: string) => {
    setCurrentTab(id);
    setMobileOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full" style={{ backgroundColor: '#134027', color: '#fff' }}>
      {/* Brand Header */}
      <div className="px-4 py-4 flex items-center justify-between border-b" style={{ borderColor: '#1b5e3a' }}>
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
            style={{ background: '#c9a227' }}
          >
            <Stethoscope className="w-4 h-4" style={{ color: '#134027' }} />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-sm text-white tracking-tight">OpenVPM</span>
                <span
                  className="text-[10px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wide"
                  style={{ background: '#1b5e3a', color: '#c9a227', border: '1px solid rgba(201,162,39,0.3)' }}
                >
                  Studio
                </span>
              </div>
              <p className="text-[11px] truncate" style={{ color: 'rgba(255,255,255,0.45)' }}>
                Veterinárny Marketing
              </p>
            </div>
          )}
        </div>
        <button
          onClick={() => setMobileOpen(false)}
          className="md:hidden p-1.5 rounded-lg transition-colors cursor-pointer"
          style={{ color: 'rgba(255,255,255,0.6)' }}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Core Navigation */}
      <div className="flex-1 overflow-y-auto px-2 py-3 space-y-5 custom-scrollbar">
        {coreSections.map((sec, idx) => (
          <div key={idx} className="space-y-0.5">
            {!collapsed && (
              <div
                className="px-2 pb-1.5 text-[10px] font-bold uppercase tracking-widest"
                style={{ color: 'rgba(255,255,255,0.35)' }}
              >
                {sec.title}
              </div>
            )}
            {sec.items.map(item => {
              const Icon = item.icon;
              const active = currentTab === item.id;
              const badge = getBadge(item.id);
              return (
                <button
                  key={item.id}
                  onClick={() => handleSelectTab(item.id)}
                  title={collapsed ? item.label : undefined}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer relative group"
                  style={{
                    backgroundColor: active ? '#1b5e3a' : 'transparent',
                    color: active ? '#fff' : 'rgba(255,255,255,0.65)',
                  }}
                  onMouseEnter={e => { if (!active) (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(255,255,255,0.07)'; }}
                  onMouseLeave={e => { if (!active) (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'; }}
                >
                  {/* Active indicator bar */}
                  {active && (
                    <span
                      className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-full"
                      style={{ background: '#c9a227' }}
                    />
                  )}
                  <Icon
                    className="w-4 h-4 shrink-0"
                    style={{ color: active ? '#c9a227' : 'rgba(255,255,255,0.5)' }}
                  />
                  {!collapsed && (
                    <>
                      <span className="flex-1 text-left truncate">{item.label}</span>
                      {badge && (
                        <span
                          className="text-[10px] font-bold px-1.5 py-0.5 rounded-full"
                          style={{ background: '#c9a227', color: '#134027' }}
                        >
                          {badge}
                        </span>
                      )}
                      {(item as any).highlight && !active && (
                        <span
                          className="text-[10px] font-bold px-1.5 py-0.5 rounded-full"
                          style={{ background: 'rgba(201,162,39,0.15)', color: '#c9a227' }}
                        >
                          AI
                        </span>
                      )}
                    </>
                  )}
                  {collapsed && badge && (
                    <span
                      className="absolute top-1 right-1 w-2 h-2 rounded-full ring-2"
                      style={{ background: '#c9a227', ringColor: '#134027' }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        ))}

        {/* Vision / Coming Soon Section */}
        {!collapsed && (
          <div className="space-y-0.5">
            <button
              onClick={() => setVisionExpanded(v => !v)}
              className="w-full flex items-center gap-2 px-2 pb-1.5 text-[10px] font-bold uppercase tracking-widest cursor-pointer transition-opacity hover:opacity-100"
              style={{ color: 'rgba(255,255,255,0.35)' }}
            >
              <span className="flex-1 text-left">Vízia (Čoskoro)</span>
              <ChevronDown
                className="w-3 h-3 transition-transform"
                style={{ transform: visionExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }}
              />
            </button>
            {visionExpanded && (
              <div className="space-y-0.5">
                {visionItems.map(item => {
                  const Icon = item.icon;
                  const active = currentTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleSelectTab(item.id)}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs transition-all cursor-pointer"
                      style={{
                        backgroundColor: active ? 'rgba(255,255,255,0.08)' : 'transparent',
                        color: 'rgba(255,255,255,0.4)',
                      }}
                      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(255,255,255,0.05)'; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = active ? 'rgba(255,255,255,0.08)' : 'transparent'; }}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0 opacity-50" />
                      <span className="flex-1 text-left truncate">{item.label}</span>
                      <span
                        className="text-[9px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wide shrink-0"
                        style={{ background: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.35)' }}
                      >
                        Čoskoro
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="px-3 py-3 border-t space-y-2" style={{ borderColor: '#1b5e3a' }}>
        {!collapsed && (
          <div
            className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-xs"
            style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(201,162,39,0.15)' }}
          >
            <ShieldCheck className="w-4 h-4 shrink-0" style={{ color: '#c9a227' }} />
            <div>
              <div className="font-semibold text-white text-[11px]">Fear-Free Standard</div>
              <div className="text-[10px]" style={{ color: 'rgba(255,255,255,0.4)' }}>Aktivované pre ambulanciu</div>
            </div>
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="hidden md:flex w-full items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer"
          style={{ color: 'rgba(255,255,255,0.45)' }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(255,255,255,0.07)'; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'; }}
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          {!collapsed && <span>Zbaliť menu</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <aside
        className={`hidden md:block fixed top-0 left-0 bottom-0 z-30 transition-all duration-300`}
        style={{ width: collapsed ? '64px' : '220px', boxShadow: '1px 0 0 0 #1b5e3a' }}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-64 max-w-[85vw] h-full shadow-2xl">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};
