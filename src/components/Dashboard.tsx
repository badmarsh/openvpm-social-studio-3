import React from 'react';
import { Post, BrandKit, Template } from '../types';
import {
  Wand2,
  Sparkles,
  Clock,
  MessageSquare,
  ArrowRight,
  BookOpen,
} from 'lucide-react';
import { useToast } from '../context/ToastContext';

interface DashboardProps {
  posts: Post[];
  brandKit: BrandKit;
  templates: Template[];
  onStartWizard: (templateId?: string, initialTopic?: string) => void;
  onViewPost: (post: Post) => void;
  onNavigateTab: (tab: string) => void;
  loading?: boolean;
  pendingReviewsCount?: number;
  dashboardStats?: { wellnessCurrent: number; wellnessGoal: number };
}

export const Dashboard: React.FC<DashboardProps> = ({
  posts,
  brandKit,
  templates,
  onStartWizard,
  onViewPost,
  onNavigateTab,
  loading = false,
  pendingReviewsCount = 0,
  dashboardStats = { wellnessCurrent: 14, wellnessGoal: 20 },
}) => {
  const { showToast } = useToast();

  const draftCount = posts.filter(p => p.status === 'draft').length;
  const reviewCount = posts.filter(p => p.status === 'in_review').length;
  const scheduledCount = posts.filter(p => p.status === 'scheduled').length;
  const publishedCount = posts.filter(p => p.status === 'published').length;

  const wellnessPct = Math.min(
    100,
    Math.round((dashboardStats.wellnessCurrent / (dashboardStats.wellnessGoal || 1)) * 100)
  );

  const suggestedIdeas = [
    {
      id: 'idea_1',
      title: 'Jarná prevencia kliešťov & parazitov',
      category: 'Prevencia & Wellness',
      templateId: 'tpl_vaccine_reminder',
      initialTopic: 'Jarná prevencia parazitov, kliešťov a odčervenie psov a mačiek',
      description: 'Pripomeňte majiteľom, že vyššie teploty aktivujú parazity.',
    },
    {
      id: 'idea_2',
      title: 'Predstavenie tímu: Vet Tech Marcus',
      category: 'Dôvera & Tím',
      templateId: 'tpl_meet_team',
      initialTopic: 'Marcus Vance, vedúci veterinárny technik - 5 rokov láskavej starostlivosti',
      description: 'Ukážte ľudskú tvár vašej veterinárnej ambulancie.',
    },
    {
      id: 'idea_3',
      title: 'Seniorská kontrola pre psov (7+ rokov)',
      category: 'Prevencia & Seniori',
      templateId: 'tpl_senior_pet',
      initialTopic: 'Preventívna prehliadka pre mačky a psov od 7 rokov & kĺbová výživa',
      description: 'Bi-ročné prevencie pomáhajú odhaliť skryté ochorenia včas.',
    },
  ];

  if (loading) {
    return (
      <div className="space-y-5 animate-pulse">
        <div className="h-36 skeleton rounded-xl" style={{ borderRadius: '12px' }} />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 skeleton" style={{ borderRadius: '12px' }} />
          ))}
        </div>
        <div className="h-64 skeleton" style={{ borderRadius: '12px' }} />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      {/* Hero banner */}
      <div
        className="relative overflow-hidden rounded-xl px-6 py-8 flex flex-col md:flex-row md:items-center justify-between gap-6"
        style={{ backgroundColor: '#134027', borderRadius: '12px' }}
      >
        <div className="space-y-2 max-w-lg relative z-10">
          <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: '#c9a227' }}>
            {brandKit.clinicName}
          </p>
          <h1 className="text-2xl font-bold text-white leading-snug">
            Vitajte v riadiacom centre ambulancie
          </h1>
          <p className="text-sm leading-relaxed" style={{ color: 'rgba(255,255,255,0.6)' }}>
            Plánujte príspevky, odpovedajte na recenzie a píšte klinické SOP v jednom priestore.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 relative z-10 shrink-0">
          <button
            onClick={() => onStartWizard()}
            className="flex items-center gap-2 font-semibold text-sm px-5 py-2.5 rounded-lg cursor-pointer transition-opacity hover:opacity-90"
            style={{ backgroundColor: '#c9a227', color: '#134027', borderRadius: '8px' }}
          >
            <Wand2 className="w-4 h-4" />
            Nový AI príspevok
          </button>
          <button
            onClick={() => onNavigateTab('canvas')}
            className="flex items-center gap-2 font-semibold text-sm px-5 py-2.5 rounded-lg cursor-pointer transition-colors"
            style={{ backgroundColor: 'rgba(255,255,255,0.1)', color: '#fff', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '8px' }}
          >
            <BookOpen className="w-4 h-4" />
            AI Canvas SOP
          </button>
        </div>
      </div>

      {/* Metric cards */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Koncepty', value: draftCount, sub: 'Na úprave', color: '#1e2a22' },
          { label: 'Na revíziu', value: reviewCount, sub: 'Čaká na schválenie', color: '#c9a227' },
          { label: 'Naplánované', value: scheduledCount, sub: 'Automatické pub.', color: '#134027' },
          { label: 'Publikované', value: publishedCount, sub: 'Aktívne na sieťach', color: '#134027' },
        ].map(card => (
          <div
            key={card.label}
            className="bg-white px-5 py-4 space-y-1"
            style={{ borderRadius: '12px', border: '1px solid #e5e2dc' }}
          >
            <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#8e9e94' }}>
              {card.label}
            </div>
            <div className="text-3xl font-bold" style={{ color: card.color }}>
              {card.value}
            </div>
            <div className="text-xs" style={{ color: '#8e9e94' }}>{card.sub}</div>
          </div>
        ))}
      </section>

      {/* Notifications + Wellness */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Notifications */}
        <div
          className="bg-white p-5 space-y-3"
          style={{ borderRadius: '12px', border: '1px solid #e5e2dc' }}
        >
          <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: '#8e9e94' }}>
            Upozornenia
          </h3>
          <div className="space-y-2">
            {pendingReviewsCount > 0 && (
              <button
                onClick={() => onNavigateTab('reviews')}
                className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-lg text-left cursor-pointer transition-colors group"
                style={{ backgroundColor: '#fef9ec', border: '1px solid #f5edcc', borderRadius: '8px' }}
              >
                <div className="flex items-center gap-3">
                  <MessageSquare className="w-4 h-4 shrink-0" style={{ color: '#c9a227' }} />
                  <div>
                    <div className="text-xs font-semibold" style={{ color: '#1e2a22' }}>
                      {pendingReviewsCount} nová Google recenzia
                    </div>
                    <div className="text-[11px]" style={{ color: '#8e9e94' }}>
                      Vyžaduje "Fear-Free" odpoveď AI
                    </div>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 shrink-0 group-hover:translate-x-0.5 transition-transform" style={{ color: '#8e9e94' }} />
              </button>
            )}
            {reviewCount > 0 && (
              <button
                onClick={() => onNavigateTab('calendar')}
                className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-lg text-left cursor-pointer transition-colors group"
                style={{ backgroundColor: '#f0f7f3', border: '1px solid #d4e8dc', borderRadius: '8px' }}
              >
                <div className="flex items-center gap-3">
                  <Clock className="w-4 h-4 shrink-0" style={{ color: '#134027' }} />
                  <div>
                    <div className="text-xs font-semibold" style={{ color: '#1e2a22' }}>
                      {reviewCount} {reviewCount === 1 ? 'príspevok' : 'príspevky'} na schválenie
                    </div>
                    <div className="text-[11px]" style={{ color: '#8e9e94' }}>
                      Čaká na potvrdenie manažéra
                    </div>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 shrink-0 group-hover:translate-x-0.5 transition-transform" style={{ color: '#8e9e94' }} />
              </button>
            )}
            {pendingReviewsCount === 0 && reviewCount === 0 && (
              <p className="text-xs py-4 text-center" style={{ color: '#8e9e94' }}>
                Všetko je v poriadku — žiadne upozornenia.
              </p>
            )}
          </div>
        </div>

        {/* Wellness progress */}
        <div
          className="bg-white p-5 space-y-4"
          style={{ borderRadius: '12px', border: '1px solid #e5e2dc' }}
        >
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: '#8e9e94' }}>
              Ročné Wellness Plány
            </h3>
            <span
              className="text-[11px] font-bold px-2.5 py-1 rounded-full"
              style={{ background: '#e8f2ec', color: '#134027' }}
            >
              {wellnessPct}% splnené
            </span>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between items-baseline">
              <span className="text-2xl font-bold" style={{ color: '#1e2a22' }}>
                {dashboardStats.wellnessCurrent}
                <span className="text-sm font-normal ml-1" style={{ color: '#8e9e94' }}>
                  z {dashboardStats.wellnessGoal}
                </span>
              </span>
              <span className="text-xs font-semibold" style={{ color: '#134027' }}>
                +3 oproti minulému týždňu
              </span>
            </div>
            <div
              className="h-2 w-full rounded-full overflow-hidden"
              style={{ backgroundColor: '#e8f2ec' }}
            >
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{ width: `${wellnessPct}%`, backgroundColor: '#134027' }}
              />
            </div>
          </div>
          <div className="flex items-center justify-between pt-1 border-t" style={{ borderColor: '#f0eeea' }}>
            <span className="text-[11px]" style={{ color: '#8e9e94' }}>
              Aktivácie cez sociálne siete & Web Portal
            </span>
            <button
              onClick={() => showToast('Wellness Plán Aktualizovaný', 'Boli zaznamenané 2 nové aktivácie z kampane.')}
              className="text-xs font-semibold cursor-pointer hover:underline"
              style={{ color: '#134027' }}
            >
              Pridať +
            </button>
          </div>
        </div>
      </div>

      {/* Recent posts + Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        {/* Recent posts queue */}
        <div
          className="lg:col-span-2 bg-white overflow-hidden"
          style={{ borderRadius: '12px', border: '1px solid #e5e2dc' }}
        >
          <div
            className="px-5 py-3.5 flex items-center justify-between border-b"
            style={{ borderColor: '#e5e2dc', backgroundColor: '#fafaf9' }}
          >
            <h3 className="text-xs font-bold uppercase tracking-wider flex items-center gap-2" style={{ color: '#8e9e94' }}>
              <Clock className="w-3.5 h-3.5" />
              Fronta príspevkov
            </h3>
            <button
              onClick={() => onNavigateTab('calendar')}
              className="text-xs font-semibold cursor-pointer hover:underline"
              style={{ color: '#134027' }}
            >
              Všetky &rarr;
            </button>
          </div>
          <div className="divide-y" style={{ borderColor: '#f0eeea' }}>
            {posts.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <p className="text-xs" style={{ color: '#8e9e94' }}>Kalendár je prázdny.</p>
                <button
                  onClick={() => onStartWizard()}
                  className="text-xs font-semibold cursor-pointer hover:underline"
                  style={{ color: '#134027' }}
                >
                  Vytvoriť prvý príspevok cez AI &rarr;
                </button>
              </div>
            ) : (
              posts.slice(0, 5).map(post => {
                const primaryVariant =
                  post.variants.IG || post.variants.FB || Object.values(post.variants)[0];
                return (
                  <div
                    key={post.id}
                    onClick={() => onViewPost(post)}
                    className="px-5 py-3.5 flex items-center gap-4 cursor-pointer transition-colors"
                    style={{ backgroundColor: 'transparent' }}
                    onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#fafaf9')}
                    onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}
                  >
                    <img
                      src={
                        primaryVariant?.mediaUrl ||
                        'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=100&q=80'
                      }
                      alt="Príspevok"
                      className="w-11 h-11 object-cover shrink-0"
                      style={{ borderRadius: '8px', border: '1px solid #e5e2dc' }}
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs font-semibold truncate" style={{ color: '#1e2a22' }}>
                        {primaryVariant?.caption || 'Bez názvu'}
                      </h4>
                      <p className="text-[11px] mt-0.5" style={{ color: '#8e9e94' }}>
                        {post.scheduledDate} &bull; {post.createdBy}
                      </p>
                    </div>
                    <StatusBadge status={post.status} />
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Recommendations */}
        <div
          className="bg-white p-5 space-y-4"
          style={{ borderRadius: '12px', border: '1px solid #e5e2dc' }}
        >
          <h3 className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5" style={{ color: '#8e9e94' }}>
            <Sparkles className="w-3.5 h-3.5" style={{ color: '#c9a227' }} />
            Odporúčania týždňa
          </h3>
          <div className="space-y-2">
            {suggestedIdeas.map(idea => (
              <div
                key={idea.id}
                onClick={() => onStartWizard(idea.templateId, idea.initialTopic)}
                className="p-3.5 cursor-pointer transition-colors space-y-1.5 group"
                style={{ borderRadius: '8px', border: '1px solid #e5e2dc', backgroundColor: '#fff' }}
                onMouseEnter={e => (e.currentTarget.style.borderColor = '#134027')}
                onMouseLeave={e => (e.currentTarget.style.borderColor = '#e5e2dc')}
              >
                <span
                  className="text-[10px] font-bold uppercase tracking-wide"
                  style={{ color: '#586b60' }}
                >
                  {idea.category}
                </span>
                <h4 className="text-xs font-semibold leading-snug" style={{ color: '#1e2a22' }}>
                  {idea.title}
                </h4>
                <p className="text-[11px] leading-relaxed line-clamp-2" style={{ color: '#8e9e94' }}>
                  {idea.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const StatusBadge: React.FC<{ status: Post['status'] }> = ({ status }) => {
  const config: Record<Post['status'], { bg: string; color: string; border: string; label: string }> = {
    draft:     { bg: '#fef9ec', color: '#92400e', border: '#f5edcc', label: 'Koncept' },
    in_review: { bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe', label: 'Na schválenie' },
    approved:  { bg: '#f5f3ff', color: '#5b21b6', border: '#ddd6fe', label: 'Schválené' },
    scheduled: { bg: '#e8f2ec', color: '#134027', border: '#c6dece', label: 'Naplánované' },
    published: { bg: '#134027', color: '#fff',    border: 'transparent', label: 'Publikované' },
    archived:  { bg: '#f5f5f4', color: '#78716c', border: '#e7e5e4', label: 'Archív' },
  };
  const c = config[status] || config.archived;
  return (
    <span
      className="px-2.5 py-0.5 text-[10px] font-bold rounded-full uppercase tracking-wider shrink-0"
      style={{ backgroundColor: c.bg, color: c.color, border: `1px solid ${c.border}` }}
    >
      {c.label}
    </span>
  );
};
