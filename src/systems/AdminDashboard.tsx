import { useState, useEffect } from 'react'
import ArticleEditorPage from './ArticleEditor'
import MediaLibraryPage from './MediaLibrary'
import type { Article } from '../data/types'
import { timeAgo } from '../data/utils'

/* ─── Shared ─────────────────────────────────────────────────────── */
type AdminPage =
  | 'dashboard' | 'articles' | 'create-article' | 'edit-article'
  | 'categories' | 'tags' | 'media'
  | 'rss-sources' | 'rss-monitor' | 'import-queue'
  | 'advertisements' | 'analytics' | 'settings'

function Badge({ children, color = 'zinc' }: { children: React.ReactNode; color?: string }) {
  const map: Record<string, string> = {
    green: 'bg-green-950 text-green-400 border-green-900',
    red: 'bg-red-950 text-red-400 border-red-900',
    yellow: 'bg-yellow-950 text-yellow-400 border-yellow-900',
    blue: 'bg-blue-950 text-blue-400 border-blue-900',
    zinc: 'bg-zinc-800 text-zinc-300 border-zinc-700',
    orange: 'bg-orange-950 text-orange-400 border-orange-900',
  }
  return (
    <span className={`inline-block text-[10px] font-mono font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-sm border ${map[color] || map.zinc}`}>
      {children}
    </span>
  )
}

function StatCard({ label, value, delta, deltaLabel, sub }: { label: string; value: string; delta?: number; deltaLabel?: string; sub?: string }) {
  const up = (delta ?? 0) >= 0
  return (
    <div className="bg-zinc-950 border border-zinc-800 rounded-sm p-4">
      <div className="text-[10px] font-mono font-semibold uppercase tracking-widest text-zinc-500 mb-2">{label}</div>
      <div className="font-mono font-black text-2xl text-white tabular-nums leading-none">{value}</div>
      {sub && <div className="text-zinc-500 text-[10px] font-mono mt-1">{sub}</div>}
      {delta !== undefined && (
        <div className={`text-xs font-mono mt-1 ${up ? 'text-green-400' : 'text-red-400'}`}>
          {up ? '+' : ''}{delta}% {deltaLabel}
        </div>
      )}
    </div>
  )
}

/* ─── Sidebar ────────────────────────────────────────────────────── */
const sidebarSections = [
  {
    title: 'Editorial', items: [
      { key: 'dashboard', icon: '▣', label: 'Dashboard' },
      { key: 'articles', icon: '≡', label: 'Articles' },
      { key: 'create-article', icon: '+', label: 'Create Article' },
      { key: 'media', icon: '◻', label: 'Media Library' },
    ],
  },
  {
    title: 'Taxonomy', items: [
      { key: 'categories', icon: '⊞', label: 'Categories' },
      { key: 'tags', icon: '#', label: 'Tags' },
    ],
  },
  {
    title: 'RSS & Imports', items: [
      { key: 'rss-sources', icon: '⟳', label: 'RSS Sources' },
      { key: 'rss-monitor', icon: '◉', label: 'RSS Monitor' },
      { key: 'import-queue', icon: '⬇', label: 'Import Queue' },
    ],
  },
  {
    title: 'Revenue', items: [
      { key: 'advertisements', icon: '▤', label: 'Advertisements' },
      { key: 'analytics', icon: '↗', label: 'Analytics' },
    ],
  },
  {
    title: 'System', items: [
      { key: 'settings', icon: '⚙', label: 'Settings' },
    ],
  },
]

function Sidebar({ page, setPage }: { page: AdminPage; setPage: (p: AdminPage) => void }) {
  return (
    <aside className="w-52 flex-shrink-0 bg-black border-r border-zinc-900 flex flex-col h-screen sticky top-0 overflow-y-auto">
      <div className="px-4 py-4 border-b border-zinc-900 flex items-center gap-2.5">
        <div className="w-7 h-7 bg-white rounded-sm flex items-center justify-center font-black text-sm text-black flex-shrink-0">₿</div>
        <div className="min-w-0">
          <div className="text-white font-bold text-sm tracking-tight truncate">CryptoPulse</div>
          <div className="text-zinc-600 text-[10px] font-mono">Admin Dashboard</div>
        </div>
      </div>
      <nav className="flex-1 py-4 space-y-4 px-3 overflow-y-auto">
        {sidebarSections.map(section => (
          <div key={section.title}>
            <div className="text-[9px] font-mono font-semibold uppercase tracking-widest text-zinc-600 px-2 mb-1">
              {section.title}
            </div>
            {section.items.map(item => (
              <button key={item.key} onClick={() => setPage(item.key as AdminPage)}
                className={`w-full flex items-center gap-2.5 px-2 py-2 rounded-sm text-left transition-colors ${
                  page === item.key || (page === 'edit-article' && item.key === 'articles')
                    ? 'bg-white text-black font-semibold'
                    : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
                }`}>
                <span className="font-mono text-sm w-4 text-center flex-shrink-0">{item.icon}</span>
                <span className="text-xs truncate">{item.label}</span>
              </button>
            ))}
          </div>
        ))}
      </nav>
      <div className="p-3 border-t border-zinc-900">
        <div className="flex items-center gap-2.5 px-2 py-1.5">
          <div className="w-7 h-7 rounded-full bg-zinc-700 flex items-center justify-center text-xs font-bold text-white flex-shrink-0">A</div>
          <div className="min-w-0">
            <div className="text-white text-xs font-medium truncate">Admin</div>
          </div>
        </div>
      </div>
    </aside>
  )
}

/* ─── Top Bar ────────────────────────────────────────────────────── */
function TopBar({ page, setPage }: { page: AdminPage; setPage: (p: AdminPage) => void }) {
  const labels: Record<string, string> = {
    dashboard: 'Dashboard', articles: 'Articles', 'create-article': 'Create Article',
    'edit-article': 'Edit Article', categories: 'Categories', tags: 'Tags', media: 'Media Library',
    'rss-sources': 'RSS Sources', 'rss-monitor': 'RSS Monitor', 'import-queue': 'Import Queue',
    advertisements: 'Advertisements', analytics: 'Analytics', settings: 'Settings',
  }
  return (
    <header className="h-12 bg-black border-b border-zinc-900 flex items-center justify-between px-5 flex-shrink-0">
      <div className="flex items-center gap-2 text-xs min-w-0">
        <button onClick={() => setPage('dashboard')} className="text-zinc-600 hover:text-zinc-400 font-mono flex-shrink-0">Admin</button>
        <span className="text-zinc-800">/</span>
        <span className="text-white font-medium truncate">{labels[page] || page}</span>
      </div>
      <div className="flex items-center gap-3 flex-shrink-0">
        <div className="flex items-center gap-1.5">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
          </span>
          <span className="text-zinc-500 text-[10px] font-mono">All systems live</span>
        </div>
        <button onClick={() => setPage('create-article')}
          className="text-xs font-semibold bg-white text-black px-3 py-1.5 rounded-sm hover:bg-zinc-200 transition-colors">
          + New Article
        </button>
      </div>
    </header>
  )
}

/* ─── Dashboard Page ───────────────────────────────────────────── */
function DashboardPage({ setPage }: { setPage: (p: AdminPage) => void }) {
  const [data, setData] = useState<any>(null);
  const [rssSources, setRssSources] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const token = localStorage.getItem('adminToken');
        const headers = { 'Authorization': `Bearer ${token}` };
        const [dashRes, rssRes] = await Promise.all([
          fetch('/api/admin/dashboard', { headers }),
          fetch('/api/admin/rss-sources', { headers }),
        ]);
        if (dashRes.ok) {
          setData(await dashRes.json());
        }
        if (rssRes.ok) {
          setRssSources(await rssRes.json());
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  if (loading) return <div className="p-8 text-zinc-500 font-mono text-sm animate-pulse">Loading dashboard data...</div>;

  const totalArticles = data?.totalArticles || 0;
  const publishedArticles = data?.publishedArticles || 0;
  const totalImported = data?.totalImported || 0;
  const totalViews = data?.totalViews || 0;
  
  const activeSources = rssSources.filter((r: any) => r.status === 'HEALTHY').length;
  const offlineSources = rssSources.filter((r: any) => r.status === 'OFFLINE').length;
  const failedImports = rssSources.reduce((s: number, r: any) => s + (r.failedImports || 0), 0);
  const topArticles = data?.recentArticles || [];

  return (
    <div className="space-y-5">
      {/* Stat cards */}
      <div className="grid grid-cols-2 xl:grid-cols-5 gap-3">
        <StatCard label="Total Articles" value={String(totalArticles)} sub="all time" />
        <StatCard label="Published" value={String(publishedArticles)} sub={`${data?.draftArticles || 0} drafts`} />
        <StatCard label="RSS Sources" value={String(rssSources.length)} sub={`${activeSources} active · ${offlineSources} offline`} />
        <StatCard label="Total Imported" value={String(totalImported)} sub="from RSS feeds" />
        <StatCard label="Total Views" value={totalViews.toLocaleString()} sub="all time" />
      </div>

      {/* Recent Feed Logs */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2 bg-zinc-950 border border-zinc-800 rounded-sm p-5">
          <div className="text-white font-semibold text-sm mb-4">Recent Feed Logs</div>
          <div className="divide-y divide-zinc-900">
            {(data?.recentLogs || []).slice(0, 6).map((l: any) => (
              <div key={l.id} className="py-3 flex items-center gap-3">
                <Badge color={l.status === 'SUCCESS' ? 'green' : l.status === 'FAILED' ? 'red' : 'zinc'}>{l.status}</Badge>
                <div className="flex-1 min-w-0">
                  <div className="text-zinc-200 text-xs font-medium truncate">{l.sourceName}</div>
                  <div className="text-zinc-600 text-[10px] font-mono mt-0.5">{l.articlesNew} new · {l.duplicates} dupes · {l.errors} errors · {l.responseMs}ms</div>
                </div>
                <span className="text-zinc-600 text-[10px] font-mono flex-shrink-0">{timeAgo(l.createdAt)}</span>
              </div>
            ))}
            {(data?.recentLogs || []).length === 0 && <div className="py-4 text-center text-zinc-500 font-mono text-xs">No feed logs yet.</div>}
          </div>
        </div>

        <div className="bg-zinc-950 border border-zinc-800 rounded-sm p-5">
          <div className="text-white font-semibold text-sm mb-4">Quick Stats</div>
          <div className="space-y-4">
            <div>
              <div className="text-zinc-500 text-[10px] font-mono uppercase tracking-widest mb-1">Failed Imports</div>
              <div className="font-mono font-bold text-xl text-white tabular-nums">{failedImports}</div>
            </div>
            <div>
              <div className="text-zinc-500 text-[10px] font-mono uppercase tracking-widest mb-1">Draft Articles</div>
              <div className="font-mono font-bold text-xl text-white tabular-nums">{data?.draftArticles || 0}</div>
            </div>
            <div>
              <div className="text-zinc-500 text-[10px] font-mono uppercase tracking-widest mb-1">Total Views</div>
              <div className="font-mono font-bold text-xl text-white tabular-nums">{totalViews.toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* RSS Status */}
        <div className="bg-zinc-950 border border-zinc-800 rounded-sm">
          <div className="px-5 py-4 border-b border-zinc-900 flex items-center justify-between">
            <div className="text-white font-semibold text-sm">RSS Feed Status</div>
            <button onClick={() => setPage('rss-monitor')} className="text-zinc-500 text-xs hover:text-white">Monitor →</button>
          </div>
          <div className="divide-y divide-zinc-900">
            {rssSources.slice(0, 10).map((r: any) => (
              <div key={r.id} className="px-5 py-3 flex items-center gap-3">
                <span className={`relative flex h-2 w-2 flex-shrink-0`}>
                  {r.status === 'HEALTHY' && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />}
                  <span className={`relative inline-flex rounded-full h-2 w-2 ${r.status === 'HEALTHY' ? 'bg-green-500' : r.status === 'DEGRADED' ? 'bg-yellow-500' : 'bg-red-500'}`} />
                </span>
                <div className="text-zinc-200 text-xs font-medium w-28 truncate">{r.name}</div>
                <div className="flex-1">
                  <div className="h-1 bg-zinc-900 rounded-full overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${r.uptime || 100}%`, background: (r.uptime || 100) >= 99 ? '#16a34a' : (r.uptime || 100) >= 95 ? '#d97706' : '#dc2626' }} />
                  </div>
                </div>
                <div className={`font-mono text-[10px] w-12 text-right ${(r.uptime || 100) >= 99 ? 'text-green-400' : (r.uptime || 100) >= 95 ? 'text-yellow-400' : 'text-red-400'}`}>{r.uptime || 100}%</div>
                <Badge color={r.status === 'HEALTHY' ? 'green' : r.status === 'DEGRADED' ? 'yellow' : 'red'}>{r.status}</Badge>
              </div>
            ))}
          </div>
        </div>

        {/* Top Articles */}
        <div className="bg-zinc-950 border border-zinc-800 rounded-sm">
          <div className="px-5 py-4 border-b border-zinc-900 flex items-center justify-between">
            <div className="text-white font-semibold text-sm">Recent Articles</div>
            <button onClick={() => setPage('articles')} className="text-zinc-500 text-xs hover:text-white">All articles →</button>
          </div>
          <div className="divide-y divide-zinc-900">
            {topArticles.slice(0, 6).map((a: any, i: number) => (
              <div key={a.id} className="px-5 py-3 flex items-center gap-3">
                <span className="font-mono text-zinc-700 text-2xl font-black w-8 leading-none flex-shrink-0">{String(i + 1).padStart(2, '0')}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-zinc-200 text-xs font-medium line-clamp-1">{a.title}</div>
                  <div className="text-zinc-600 text-[10px] font-mono mt-0.5">{a.views?.toLocaleString() || 0} views · {a.source || a.sourceType} · {a.publishedAt ? new Date(a.publishedAt).toLocaleDateString() : 'Draft'}</div>
                </div>
                <Badge color={a.status === 'PUBLISHED' ? 'green' : a.status === 'DRAFT' ? 'zinc' : 'yellow'}>{a.status}</Badge>
              </div>
            ))}
            {topArticles.length === 0 && <div className="p-4 text-center text-zinc-500 font-mono text-xs">No articles imported yet.</div>}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ─── Articles Page ──────────────────────────────────────────────── */
function ArticlesPage({ setPage }: { setPage: (p: AdminPage) => void }) {
  const [selected, setSelected] = useState<string[]>([])
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [articles, setArticles] = useState<Article[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/articles?limit=100')
      .then(res => res.json())
      .then(data => setArticles(data.articles || []))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  const filtered = articles.filter(a =>
    (filter === 'all' || a.status?.toLowerCase() === filter) &&
    (a.title.toLowerCase().includes(search.toLowerCase()) || a.category.toLowerCase().includes(search.toLowerCase()))
  )

  function toggleSelect(id: string) {
    setSelected(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id])
  }

  if (loading) return <div className="p-8 text-zinc-500 font-mono text-sm animate-pulse">Loading articles...</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 flex-wrap">
        <input type="text" placeholder="Search articles…" value={search} onChange={e => setSearch(e.target.value)}
          className="text-xs px-3 py-2 border border-zinc-800 rounded-sm bg-zinc-900 text-white placeholder-zinc-600 outline-none focus:border-zinc-600 w-56" />
        <div className="flex gap-1">
          {['all', 'published', 'draft', 'scheduled'].map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={`text-xs px-3 py-2 rounded-sm capitalize transition-colors ${filter === f ? 'bg-white text-black font-semibold' : 'text-zinc-400 border border-zinc-800 hover:border-zinc-600 hover:text-white'}`}>
              {f}
            </button>
          ))}
        </div>
        <div className="flex-1" />
        {selected.length > 0 && (
          <div className="flex gap-2">
            <button className="text-xs px-3 py-2 text-zinc-300 border border-zinc-700 rounded-sm hover:border-zinc-500">Publish {selected.length}</button>
            <button className="text-xs px-3 py-2 text-red-400 border border-red-900 rounded-sm hover:border-red-600">Delete {selected.length}</button>
            <button className="text-xs px-3 py-2 text-zinc-300 border border-zinc-700 rounded-sm hover:border-zinc-500">Pin</button>
          </div>
        )}
        <button onClick={() => setPage('create-article')}
          className="text-xs font-semibold bg-white text-black px-3 py-2 rounded-sm hover:bg-zinc-200 transition-colors">
          + New Article
        </button>
      </div>

      <div className="bg-zinc-950 border border-zinc-800 rounded-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px]">
            <thead>
              <tr className="border-b border-zinc-800 text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                <th className="px-4 py-3 text-left w-8">
                  <input type="checkbox" onChange={e => setSelected(e.target.checked ? articles.map(a => a.id) : [])}
                    checked={selected.length === articles.length && articles.length > 0} className="accent-white" />
                </th>
                <th className="px-4 py-3 text-left">Article</th>
                <th className="px-4 py-3 text-left hidden md:table-cell">Source</th>
                <th className="px-4 py-3 text-left hidden lg:table-cell">Author</th>
                <th className="px-4 py-3 text-right hidden lg:table-cell">Views</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left hidden xl:table-cell">Published</th>
                <th className="px-4 py-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-900">
              {filtered.map(a => (
                <tr key={a.id} className={`hover:bg-zinc-900 transition-colors ${selected.includes(a.id) ? 'bg-zinc-900/50' : ''}`}>
                  <td className="px-4 py-3">
                    <input type="checkbox" checked={selected.includes(a.id)} onChange={() => toggleSelect(a.id)} className="accent-white" />
                  </td>
                  <td className="px-4 py-3 max-w-xs">
                    <div className="flex items-start gap-3">
                      {a.image && <img src={a.image} alt="" className="w-10 h-8 object-cover rounded-sm flex-shrink-0 bg-zinc-800" loading="lazy" />}
                      <div className="min-w-0">
                        <div className="text-zinc-100 text-xs font-medium line-clamp-2 leading-snug">{a.title}</div>
                        <div className="flex gap-1 mt-1 flex-wrap">
                          {a.isBreaking && <Badge color="red">Breaking</Badge>}
                          {a.aiRewritten && <Badge color="yellow">AI</Badge>}
                          <Badge color="zinc">{a.category}</Badge>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 hidden md:table-cell">
                    <span className="text-zinc-500 text-xs font-mono">{a.source}</span>
                  </td>
                  <td className="px-4 py-3 hidden lg:table-cell">
                    <div className="flex items-center gap-1.5">
                      {a.author.avatar && <img src={a.author.avatar} alt="" className="w-5 h-5 rounded-full flex-shrink-0" loading="lazy" />}
                      <span className="text-zinc-400 text-xs truncate">{a.author.name.split(' ')[0]}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right hidden lg:table-cell">
                    <span className="font-mono text-zinc-400 text-xs">{a.views.toLocaleString()}</span>
                  </td>
                  <td className="px-4 py-3">
                    <Badge color={a.status?.toLowerCase() === 'published' ? 'green' : a.status?.toLowerCase() === 'draft' ? 'zinc' : 'yellow'}>{a.status}</Badge>
                  </td>
                  <td className="px-4 py-3 hidden xl:table-cell">
                    <span className="font-mono text-zinc-600 text-[10px]">{timeAgo(a.publishedAt)}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-center gap-1">
                      <button onClick={() => setPage('edit-article')} className="text-zinc-500 hover:text-white text-xs px-2 py-1 rounded-sm hover:bg-zinc-800">Edit</button>
                      <button className="text-zinc-500 hover:text-zinc-200 text-xs px-2 py-1 rounded-sm hover:bg-zinc-800">Pin</button>
                      <button className="text-zinc-500 hover:text-red-400 text-xs px-2 py-1 rounded-sm hover:bg-zinc-900">Del</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t border-zinc-900 flex items-center justify-between">
          <span className="text-zinc-500 text-xs font-mono">{filtered.length} articles shown</span>
          <div className="flex gap-1">
            {[1, 2, 3, '…', 48].map((p, i) => (
              <button key={i} className={`w-7 h-7 text-xs rounded-sm ${p === 1 ? 'bg-white text-black font-semibold' : 'text-zinc-500 hover:text-white hover:bg-zinc-800'}`}>{p}</button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ─── RSS Sources Page ───────────────────────────────────────────── */
function RSSSourcesPage() {
  const [showAdd, setShowAdd] = useState(false);
  const [sources, setSources] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const statusColor = { HEALTHY: 'green', DEGRADED: 'yellow', OFFLINE: 'red', DISABLED: 'zinc' } as const;

  useEffect(() => {
    fetchSources();
  }, []);

  const fetchSources = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      const res = await fetch('/api/admin/rss-sources', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setSources(await res.json());
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleRefreshAll = async () => {
    setRefreshing(true);
    try {
      const token = localStorage.getItem('adminToken');
      await fetch('/api/admin/rss/refresh', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      alert('RSS Refresh triggered. The background job is processing feeds.');
    } catch (err) {
      console.error('Failed to refresh RSS');
    } finally {
      setRefreshing(false);
    }
  };

  if (loading) return <div className="p-8 text-zinc-500 font-mono text-sm animate-pulse">Loading sources...</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex gap-4 text-xs text-zinc-400 font-mono flex-wrap">
          <span className="flex items-center gap-1.5">
            <span className="relative flex h-2 w-2"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" /><span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" /></span>
            {sources.filter(r => r.status === 'HEALTHY').length} Healthy
          </span>
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-yellow-500 inline-block" />{sources.filter(r => r.status === 'DEGRADED').length} Degraded</span>
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-red-500 inline-block" />{sources.filter(r => r.status === 'OFFLINE').length} Offline</span>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={handleRefreshAll}
            disabled={refreshing}
            className="text-xs text-zinc-300 border border-zinc-700 rounded-sm px-3 py-2 hover:border-zinc-500 transition-colors disabled:opacity-50">
            {refreshing ? '⟳ Refreshing...' : '⟳ Refresh All'}
          </button>
          <button onClick={() => setShowAdd(!showAdd)} className="text-xs font-semibold bg-white text-black px-3 py-2 rounded-sm hover:bg-zinc-200 transition-colors">+ Add Feed</button>
        </div>
      </div>

      {showAdd && (
        <div className="bg-zinc-950 border border-zinc-700 rounded-sm p-4 space-y-3">
          <div className="text-white font-medium text-sm">Add RSS Feed</div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 block mb-1">Source Name</label>
              <input type="text" placeholder="e.g. CoinDesk" className="w-full bg-zinc-900 border border-zinc-800 rounded-sm px-3 py-2 text-xs text-zinc-200 outline-none focus:border-zinc-600" />
            </div>
            <div>
              <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 block mb-1">RSS Feed URL</label>
              <input type="url" placeholder="https://example.com/rss" className="w-full bg-zinc-900 border border-zinc-800 rounded-sm px-3 py-2 text-xs text-zinc-200 font-mono outline-none focus:border-zinc-600" />
            </div>
            <div>
              <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 block mb-1">Category</label>
              <select className="w-full bg-zinc-900 border border-zinc-800 rounded-sm px-3 py-2 text-xs text-zinc-200 outline-none focus:border-zinc-600">
                {['General', 'Bitcoin', 'Ethereum', 'DeFi', 'NFTs', 'Regulation', 'Research', 'Institutional'].map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div className="flex gap-2">
            <button className="text-xs px-3 py-2 border border-zinc-700 text-zinc-300 rounded-sm hover:border-zinc-500">Test Connection</button>
            <button className="text-xs px-3 py-2 bg-white text-black rounded-sm font-semibold hover:bg-zinc-200">Add Feed</button>
            <button onClick={() => setShowAdd(false)} className="text-xs px-3 py-2 text-zinc-500 hover:text-zinc-300">Cancel</button>
          </div>
        </div>
      )}

      <div className="bg-zinc-950 border border-zinc-800 rounded-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px]">
            <thead>
              <tr className="border-b border-zinc-800 text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                <th className="px-4 py-3 text-left">Source</th>
                <th className="px-3 py-3 text-center">Status</th>
                <th className="px-3 py-3 text-right">Imported</th>
                <th className="px-3 py-3 text-right">Failed</th>
                <th className="px-3 py-3 text-right">Dupes</th>
                <th className="px-3 py-3 text-right">Response</th>
                <th className="px-3 py-3 text-right">Uptime</th>
                <th className="px-3 py-3 text-left hidden xl:table-cell">Last Sync</th>
                <th className="px-3 py-3 text-left hidden xl:table-cell">Next Sync</th>
                <th className="px-3 py-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-900">
              {sources.map(r => (
                <tr key={r.id} className="hover:bg-zinc-900 transition-colors group">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-zinc-100 text-sm">{r.name}</div>
                    <div className="font-mono text-[10px] text-zinc-600 truncate max-w-[220px]">{r.url}</div>
                    <div className="text-[10px] text-zinc-700 mt-0.5">{r.categoryName || 'General'}</div>
                  </td>
                  <td className="px-3 py-3 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <span className={`relative flex h-2 w-2`}>
                        {r.status === 'HEALTHY' && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />}
                        <span className={`relative inline-flex rounded-full h-2 w-2 ${r.status === 'HEALTHY' ? 'bg-green-500' : r.status === 'DEGRADED' ? 'bg-yellow-500' : 'bg-red-500'}`} />
                      </span>
                      <Badge color={statusColor[r.status as keyof typeof statusColor] || 'zinc'}>{r.status}</Badge>
                    </div>
                  </td>
                  <td className="px-3 py-3 text-right">
                    <span className="font-mono text-zinc-300 text-xs">{(r.articlesImported || 0).toLocaleString()}</span>
                  </td>
                  <td className="px-3 py-3 text-right">
                    <span className={`font-mono text-xs ${(r.failedImports || 0) > 100 ? 'text-red-400' : (r.failedImports || 0) > 30 ? 'text-yellow-400' : 'text-zinc-500'}`}>{r.failedImports || 0}</span>
                  </td>
                  <td className="px-3 py-3 text-right">
                    <span className="font-mono text-zinc-500 text-xs">{r.duplicateCount || 0}</span>
                  </td>
                  <td className="px-3 py-3 text-right">
                    <span className={`font-mono text-xs ${r.avgResponseMs === 0 ? 'text-red-400' : r.avgResponseMs > 1000 ? 'text-yellow-400' : 'text-green-400'}`}>
                      {r.avgResponseMs === 0 ? 'Timeout' : `${r.avgResponseMs}ms`}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right">
                    <div>
                      <div className="h-1 w-16 bg-zinc-900 rounded-full overflow-hidden mb-0.5 ml-auto">
                        <div className="h-full rounded-full" style={{ width: `${r.uptime || 100}%`, background: (r.uptime || 100) >= 99 ? '#16a34a' : (r.uptime || 100) >= 95 ? '#d97706' : '#dc2626' }} />
                      </div>
                      <span className={`font-mono text-[10px] ${(r.uptime || 100) >= 99 ? 'text-green-400' : (r.uptime || 100) >= 95 ? 'text-yellow-400' : 'text-red-400'}`}>{r.uptime || 100}%</span>
                    </div>
                  </td>
                  <td className="px-3 py-3 hidden xl:table-cell">
                    <span className="font-mono text-zinc-600 text-[10px]">{r.lastFetchAt ? new Date(r.lastFetchAt).toLocaleString() : 'Never'}</span>
                  </td>
                  <td className="px-3 py-3 hidden xl:table-cell">
                    <span className="font-mono text-zinc-600 text-[10px]">{r.nextFetchAt ? new Date(r.nextFetchAt).toLocaleString() : 'Pending'}</span>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex gap-1 justify-center">
                      <button className="text-zinc-600 hover:text-white text-[10px] px-1.5 py-1 rounded hover:bg-zinc-800 transition-colors">Test</button>
                      <button className="text-zinc-600 hover:text-white text-[10px] px-1.5 py-1 rounded hover:bg-zinc-800 transition-colors">Edit</button>
                      <button className="text-zinc-600 hover:text-yellow-400 text-[10px] px-1.5 py-1 rounded hover:bg-zinc-900 transition-colors">{r.status === 'OFFLINE' ? 'Enable' : 'Disable'}</button>
                      <button className="text-zinc-600 hover:text-red-400 text-[10px] px-1.5 py-1 rounded hover:bg-zinc-900 transition-colors">Del</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

/* ─── RSS Monitor Page ───────────────────────────────────────────── */
function RSSMonitorPage() {
  const [refreshing, setRefreshing] = useState(false)
  const [sources, setSources] = useState<any[]>([])

  useEffect(() => {
    const fetchSources = async () => {
      try {
        const token = localStorage.getItem('adminToken');
        const res = await fetch('/api/admin/rss-sources', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          setSources(await res.json());
        }
      } catch (err) {}
    };
    fetchSources();
  }, [])

  function handleRefreshAll() {
    setRefreshing(true)
    const token = localStorage.getItem('adminToken');
    fetch('/api/admin/rss/refresh', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` }
    }).finally(() => {
      setTimeout(() => setRefreshing(false), 2000)
    });
  }

  const queueItems = [
    { title: 'Ethereum Layer 2 TVL Hits New Record of $84 Billion', source: 'The Block', status: 'importing', time: 'just now' },
    { title: 'MicroStrategy Adds 12,000 BTC to Treasury Holdings', source: 'CoinDesk', status: 'waiting', time: '15s ago' },
    { title: 'Bitcoin ETF Inflows Top $2 Billion for Third Consecutive Day', source: 'Decrypt', status: 'duplicate', time: '28s ago' },
    { title: 'Tether Prints $1 Billion USDT Amid Market Rally', source: 'CoinTelegraph', status: 'failed', time: '44s ago' },
  ]

  const statusColor: Record<string, string> = { importing: 'blue', waiting: 'zinc', duplicate: 'yellow', failed: 'red', imported: 'green' }

  return (
    <div className="space-y-5">
      {/* Live stats row */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        {[
          { label: 'Currently Importing', value: '3', color: 'text-blue-400' },
          { label: 'Waiting Queue', value: '12', color: 'text-zinc-300' },
          { label: 'Imported Today', value: '284', color: 'text-green-400' },
          { label: 'Failed Imports', value: '4', color: 'text-red-400' },
          { label: 'Duplicates Blocked', value: '18', color: 'text-yellow-400' },
          { label: 'Sources Active', value: `${sources.filter(r => r.status !== 'OFFLINE').length}/${sources.length}`, color: 'text-white' },
        ].map(s => (
          <div key={s.label} className="bg-zinc-950 border border-zinc-800 rounded-sm p-4">
            <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-600 mb-1.5">{s.label}</div>
            <div className={`font-mono font-black text-2xl tabular-nums leading-none ${s.color}`}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Refresh all */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
          </span>
          <span className="text-green-400 text-xs font-mono font-semibold">Live Monitor</span>
          <span className="text-zinc-600 text-xs font-mono">· Auto-refresh every 30s</span>
        </div>
        <button onClick={handleRefreshAll}
          className={`text-xs font-semibold px-4 py-2 rounded-sm transition-colors ${refreshing ? 'bg-zinc-800 text-zinc-400 cursor-not-allowed' : 'bg-white text-black hover:bg-zinc-200'}`}
          disabled={refreshing}>
          {refreshing ? '⟳ Refreshing all feeds…' : '⟳ Refresh All RSS Feeds Now'}
        </button>
      </div>

      {/* Live queue */}
      <div className="bg-zinc-950 border border-zinc-800 rounded-sm">
        <div className="px-5 py-4 border-b border-zinc-900 flex items-center justify-between">
          <div className="text-white font-semibold text-sm">Live Import Queue</div>
          <div className="flex gap-3 text-[10px] font-mono text-zinc-500">
            <span>Auto-retry: enabled</span>
            <span>·</span>
            <span>Dedup: enabled</span>
          </div>
        </div>
        <div className="divide-y divide-zinc-900">
          {queueItems.map((q, i) => (
            <div key={i} className="px-5 py-3 flex items-center gap-4">
              <Badge color={statusColor[q.status]}>{q.status}</Badge>
              <div className="flex-1 min-w-0">
                <div className="text-zinc-200 text-xs font-medium truncate">{q.title}</div>
                <div className="text-zinc-600 text-[10px] font-mono mt-0.5">{q.source} · {q.time}</div>
              </div>
              <div className="flex gap-1 flex-shrink-0">
                {q.status === 'failed' && (
                  <button className="text-yellow-400 text-[10px] border border-yellow-900 px-2 py-0.5 rounded-sm hover:border-yellow-600">Retry</button>
                )}
                {q.status === 'duplicate' && (
                  <button className="text-blue-400 text-[10px] border border-blue-900 px-2 py-0.5 rounded-sm hover:border-blue-600">Import Anyway</button>
                )}
                {(q.status === 'waiting' || q.status === 'importing') && (
                  <button className="text-zinc-500 text-[10px] border border-zinc-800 px-2 py-0.5 rounded-sm hover:border-zinc-600">Skip</button>
                )}
              </div>
            </div>
          ))}
        </div>
        <div className="px-5 py-3 border-t border-zinc-900 flex items-center justify-between">
          <span className="text-zinc-600 text-xs font-mono">Showing live queue · Last imported: <span className="text-zinc-300">2m ago</span></span>
          <button className="text-xs text-zinc-500 hover:text-white">Retry all failed →</button>
        </div>
      </div>

      {/* Per-source health */}
      <div className="bg-zinc-950 border border-zinc-800 rounded-sm">
        <div className="px-5 py-4 border-b border-zinc-900 text-white font-semibold text-sm">Feed Health Overview</div>
        <div className="divide-y divide-zinc-900">
          {sources.map(r => (
            <div key={r.id} className="px-5 py-3 flex items-center gap-4 flex-wrap">
              <div className="flex items-center gap-2 w-28 flex-shrink-0">
                <span className={`relative flex h-2 w-2`}>
                  {r.status === 'HEALTHY' && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />}
                  <span className={`relative inline-flex rounded-full h-2 w-2 ${r.status === 'HEALTHY' ? 'bg-green-500' : r.status === 'DEGRADED' ? 'bg-yellow-500' : 'bg-red-500'}`} />
                </span>
                <span className="text-zinc-200 text-xs font-medium">{r.name}</span>
              </div>
              <div className="flex-1 min-w-[120px]">
                <div className="h-1.5 bg-zinc-900 rounded-full overflow-hidden">
                  <div className="h-full rounded-full transition-all" style={{ width: `${r.uptime || 100}%`, background: (r.uptime || 100) >= 99 ? '#16a34a' : (r.uptime || 100) >= 95 ? '#d97706' : '#dc2626' }} />
                </div>
              </div>
              <div className="flex gap-4 text-[10px] font-mono flex-shrink-0">
                <span className="text-zinc-500">↓ {(r.articlesImported || 0).toLocaleString()} articles</span>
                <span className={r.avgResponseMs === 0 ? 'text-red-400' : r.avgResponseMs > 1000 ? 'text-yellow-400' : 'text-green-400'}>
                  {r.avgResponseMs === 0 ? 'Timeout' : `${r.avgResponseMs || 0}ms`}
                </span>
                <span className={(r.uptime || 100) >= 99 ? 'text-green-400' : (r.uptime || 100) >= 95 ? 'text-yellow-400' : 'text-red-400'}>{r.uptime || 100}% uptime</span>
                <span className="text-zinc-600">Sync {r.lastFetchAt ? timeAgo(r.lastFetchAt) : 'Never'}</span>
              </div>
              <div className="flex gap-1">
                <button className="text-[10px] text-zinc-500 hover:text-white border border-zinc-800 px-2 py-0.5 rounded-sm hover:border-zinc-600">Sync Now</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ─── Import Queue Page ──────────────────────────────────────────── */
function ImportQueuePage() {
  const queue = [
    { id: 'q1', title: 'Ethereum Layer 2 TVL Hits New Record of $84 Billion', source: 'The Block', status: 'pending', detected: '2026-07-26T09:04:00Z', duplicate: false },
    { id: 'q2', title: 'MicroStrategy Adds 12,000 BTC to Treasury Holdings', source: 'CoinDesk', status: 'processing', detected: '2026-07-26T09:03:12Z', duplicate: false },
  ]

  const statusColor: Record<string, string> = { pending: 'zinc', processing: 'blue', duplicate: 'yellow', failed: 'red', done: 'green' }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-6 flex-wrap">
        {[
          { label: 'In Queue', value: 2, c: 'text-white' },
          { label: 'Processing', value: 1, c: 'text-blue-400' },
          { label: 'Duplicates', value: 4, c: 'text-yellow-400' },
          { label: 'Failed', value: 1, c: 'text-red-400' },
          { label: 'Done Today', value: 281, c: 'text-green-400' },
        ].map(s => (
          <div key={s.label} className="flex items-baseline gap-2">
            <span className={`font-mono font-bold text-xl tabular-nums ${s.c}`}>{s.value}</span>
            <span className="text-zinc-500 text-xs">{s.label}</span>
          </div>
        ))}
        <div className="flex-1" />
        <button className="text-xs px-3 py-2 border border-zinc-700 text-zinc-300 rounded-sm hover:border-zinc-500 transition-colors">Retry All Failed</button>
        <button className="text-xs px-3 py-2 border border-zinc-700 text-zinc-400 rounded-sm hover:border-zinc-500 transition-colors">Clear Done</button>
      </div>

      <div className="bg-zinc-950 border border-zinc-800 rounded-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px]">
            <thead>
              <tr className="border-b border-zinc-800 text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                <th className="px-5 py-3 text-left">Article</th>
                <th className="px-4 py-3 text-left">Source</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-left hidden md:table-cell">Detected</th>
                <th className="px-4 py-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-900">
              {queue.map(q => (
                <tr key={q.id} className="hover:bg-zinc-900 transition-colors">
                  <td className="px-5 py-3">
                    <div className="text-zinc-200 text-xs font-medium">{q.title}</div>
                    {q.duplicate && <div className="text-yellow-500 text-[10px] mt-0.5 font-mono">⚠ Duplicate of existing article</div>}
                  </td>
                  <td className="px-4 py-3 text-zinc-500 text-xs">{q.source}</td>
                  <td className="px-4 py-3 text-center"><Badge color={statusColor[q.status]}>{q.status}</Badge></td>
                  <td className="px-4 py-3 font-mono text-zinc-600 text-[10px] hidden md:table-cell">{timeAgo(q.detected)}</td>
                  <td className="px-4 py-3 text-center">
                    <div className="flex gap-1 justify-center">
                      {q.status === 'failed' && <button className="text-yellow-400 text-[10px] px-2 py-0.5 border border-yellow-900 rounded-sm hover:border-yellow-600">Retry</button>}
                      {q.status === 'duplicate' && <button className="text-blue-400 text-[10px] px-2 py-0.5 border border-blue-900 rounded-sm hover:border-blue-600">Import</button>}
                      {q.status === 'pending' && <button className="text-green-400 text-[10px] px-2 py-0.5 border border-green-900 rounded-sm hover:border-green-600">Approve</button>}
                      <button className="text-zinc-500 text-[10px] px-2 py-0.5 border border-zinc-800 rounded-sm hover:border-zinc-600">Skip</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

/* ─── Advertisements Page (Google AdSense Setup) ──────────────── */
function AdvertisementsPage() {
  return (
    <div className="space-y-5">
      <div className="bg-zinc-950 border border-zinc-800 rounded-sm p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-white rounded-sm flex items-center justify-center text-black font-black text-lg">G</div>
          <div>
            <div className="text-white font-semibold text-sm">Google AdSense Integration</div>
            <div className="text-zinc-500 text-xs font-mono mt-0.5">Manage your ad zones and placements</div>
          </div>
        </div>
        <p className="text-zinc-400 text-sm leading-relaxed mb-4">
          This site uses Google AdSense for advertising. Configure your Publisher ID in Settings, then manage ad zones below.
          Revenue tracking and analytics are available through your Google AdSense dashboard.
        </p>
        <a href="https://www.google.com/adsense" target="_blank" rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-xs font-semibold bg-white text-black px-4 py-2 rounded-sm hover:bg-zinc-200 transition-colors">
          Open Google AdSense Dashboard →
        </a>
      </div>

      {/* Ad Zones */}
      <div className="bg-zinc-950 border border-zinc-800 rounded-sm">
        <div className="px-5 py-4 border-b border-zinc-900">
          <div className="text-white font-semibold text-sm">Ad Zone Placements</div>
          <div className="text-zinc-500 text-xs font-mono mt-0.5">Zones where Google AdSense ads will appear</div>
        </div>
        <div className="divide-y divide-zinc-900">
          {[
            { name: 'Header / Leaderboard', size: '728×90', placement: 'Below navigation bar (currently disabled for clean look)' },
            { name: 'Sidebar Banner', size: '300×250', placement: 'Right sidebar, above fold' },
            { name: 'In-Feed Native Ad', size: 'Responsive', placement: 'Every 5–7 articles in feed' },
            { name: 'Article Footer Banner', size: '728×90', placement: 'End of article, before related' },
            { name: 'Mobile Banner', size: '320×50', placement: 'Top of mobile viewport' },
          ].map(z => (
            <div key={z.name} className="px-5 py-4 flex items-start gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-zinc-100 text-sm font-medium">{z.name}</span>
                  <span className="font-mono text-[10px] text-zinc-600 border border-zinc-800 rounded-sm px-1.5 py-0.5">{z.size}</span>
                </div>
                <div className="text-zinc-600 text-xs mt-0.5">{z.placement}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ─── Analytics Page ─────────────────────────────────────────── */
function AnalyticsPage() {
  const [articles, setArticles] = useState<Article[]>([])
  const [dashData, setDashData] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('adminToken');
    const headers = { 'Authorization': `Bearer ${token}` };
    Promise.all([
      fetch('/api/articles?limit=10').then(r => r.json()),
      fetch('/api/admin/dashboard', { headers }).then(r => r.json()),
    ]).then(([artData, dash]) => {
      setArticles(artData.articles || []);
      setDashData(dash);
    }).catch(console.error).finally(() => setLoading(false));
  }, [])

  if (loading) return <div className="p-8 text-zinc-500 font-mono text-sm animate-pulse">Loading analytics...</div>;

  const totalViews = dashData?.totalViews || 0;
  const totalArticles = dashData?.totalArticles || 0;
  const publishedArticles = dashData?.publishedArticles || 0;
  const totalImported = dashData?.totalImported || 0;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        <StatCard label="Total Views" value={totalViews.toLocaleString()} sub="all time" />
        <StatCard label="Total Articles" value={String(totalArticles)} sub="all time" />
        <StatCard label="Published" value={String(publishedArticles)} sub={`${dashData?.draftArticles || 0} drafts`} />
        <StatCard label="RSS Imported" value={String(totalImported)} sub="from feeds" />
      </div>

      <div className="bg-zinc-950 border border-zinc-800 rounded-sm p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-white rounded-sm flex items-center justify-center text-black font-black text-lg">G</div>
          <div>
            <div className="text-white font-semibold text-sm">Google Analytics Integration</div>
            <div className="text-zinc-500 text-xs font-mono mt-0.5">Connect Google Analytics for detailed traffic data</div>
          </div>
        </div>
        <p className="text-zinc-400 text-sm leading-relaxed mb-4">
          For detailed traffic analytics, session data, bounce rates, and referral sources, connect Google Analytics to your site.
          Add your GA tracking ID in Settings to enable full analytics.
        </p>
        <a href="https://analytics.google.com" target="_blank" rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-xs font-semibold bg-white text-black px-4 py-2 rounded-sm hover:bg-zinc-200 transition-colors">
          Open Google Analytics →
        </a>
      </div>

      <div className="bg-zinc-950 border border-zinc-800 rounded-sm">
        <div className="px-5 py-4 border-b border-zinc-900">
          <div className="text-white font-semibold text-sm">Top Articles by Views</div>
        </div>
        <div className="divide-y divide-zinc-900">
          {articles.slice(0, 10).map((a, i) => (
            <div key={a.id} className="px-5 py-3 flex items-center gap-3">
              <span className="font-mono text-zinc-700 text-lg font-black w-6 leading-none">{i + 1}</span>
              <div className="flex-1 min-w-0">
                <div className="text-zinc-300 text-xs line-clamp-1">{a.title}</div>
                <div className="text-zinc-600 text-[10px] font-mono">{a.views?.toLocaleString() || 0} views · {a.source}</div>
              </div>
            </div>
          ))}
          {articles.length === 0 && <div className="p-4 text-center text-zinc-500 font-mono text-xs">No articles yet.</div>}
        </div>
      </div>
    </div>
  )
}

/* ─── Categories & Tags ──────────────────────────────────────────── */
function CategoriesPage() {
  const cats = [
    { name: 'Bitcoin', slug: 'bitcoin', count: 4829, color: '#f97316' },
    { name: 'Ethereum', slug: 'ethereum', count: 3210, color: '#6366f1' },
    { name: 'DeFi', slug: 'defi', count: 2840, color: '#22c55e' },
    { name: 'NFTs', slug: 'nfts', count: 1920, color: '#ec4899' },
    { name: 'Markets', slug: 'markets', count: 3840, color: '#06b6d4' },
    { name: 'Regulation', slug: 'regulation', count: 2130, color: '#eab308' },
    { name: 'AI & Web3', slug: 'ai', count: 980, color: '#8b5cf6' },
    { name: 'Altcoins', slug: 'altcoins', count: 2180, color: '#f43f5e' },
  ]

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-zinc-400 text-xs font-mono">{cats.length} categories</span>
        <button className="text-xs font-semibold bg-white text-black px-3 py-2 rounded-sm hover:bg-zinc-200">+ Add Category</button>
      </div>
      <div className="bg-zinc-950 border border-zinc-800 rounded-sm overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-zinc-800 text-[10px] font-mono uppercase tracking-wider text-zinc-500">
              <th className="px-5 py-3 text-left">Category</th>
              <th className="px-4 py-3 text-left">Slug</th>
              <th className="px-4 py-3 text-right">Articles</th>
              <th className="px-4 py-3 text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-900">
            {cats.map(c => (
              <tr key={c.slug} className="hover:bg-zinc-900 transition-colors">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: c.color }} />
                    <span className="text-zinc-100 text-sm font-medium">{c.name}</span>
                  </div>
                </td>
                <td className="px-4 py-3 font-mono text-zinc-500 text-xs">/{c.slug}</td>
                <td className="px-4 py-3 text-right font-mono text-zinc-300 text-xs">{c.count.toLocaleString()}</td>
                <td className="px-4 py-3 text-center">
                  <div className="flex gap-1 justify-center">
                    <button className="text-zinc-500 hover:text-white text-xs px-2 py-1 rounded-sm hover:bg-zinc-800">Edit</button>
                    <button className="text-zinc-500 hover:text-red-400 text-xs px-2 py-1 rounded-sm hover:bg-zinc-900">Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/* ─── Tags Page ──────────────────────────────────────────────────── */
function TagsPage() {
  const tags = ['Bitcoin', 'ETF', 'Institutional', 'Markets', 'Bull Run', 'Ethereum', 'Layer 2', 'DeFi', 'NFT', 'Regulation', 'SEC', 'XRP', 'Solana', 'BlackRock', 'Stablecoins', 'USDT', 'Altcoins', 'AI', 'Web3', 'Ordinals']

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-zinc-400 text-xs font-mono">{tags.length} tags</span>
        <button className="text-xs font-semibold bg-white text-black px-3 py-2 rounded-sm hover:bg-zinc-200">+ Add Tag</button>
      </div>
      <div className="bg-zinc-950 border border-zinc-800 rounded-sm p-5">
        <div className="flex flex-wrap gap-2">
          {tags.map(t => (
            <div key={t} className="flex items-center gap-1 bg-zinc-900 border border-zinc-800 rounded-sm px-2.5 py-1.5">
              <span className="text-zinc-200 text-xs">{t}</span>
              <span className="text-zinc-600 text-[10px] font-mono">({Math.floor(Math.random() * 400 + 50)})</span>
              <button className="text-zinc-700 hover:text-red-400 text-xs ml-1 transition-colors">×</button>
            </div>
          ))}
        </div>
        <div className="mt-4 flex gap-2">
          <input type="text" placeholder="New tag…" className="text-xs px-3 py-2 border border-zinc-800 rounded-sm bg-zinc-900 text-white placeholder-zinc-600 outline-none focus:border-zinc-600 transition-colors" />
          <button className="text-xs px-3 py-2 bg-white text-black rounded-sm font-semibold hover:bg-zinc-200">Add</button>
        </div>
      </div>
    </div>
  )
}



/* ─── Settings Page ──────────────────────────────────────────────── */
function SettingsPage() {
  return (
    <div className="max-w-2xl space-y-6">
      {[
        {
          title: 'Site Settings',
          fields: [
            { label: 'Site Name', type: 'text', value: 'CryptoPulse' },
            { label: 'Site Description', type: 'textarea', value: 'Free crypto news, prices, and market intelligence' },
            { label: 'Site URL', type: 'url', value: 'https://cryptopulse.io' },
            { label: 'Contact Email', type: 'email', value: 'hello@cryptopulse.io' },
          ],
        },
        {
          title: 'RSS Settings',
          fields: [
            { label: 'Default Sync Interval (minutes)', type: 'number', value: '15' },
            { label: 'Max Articles Per Feed Per Sync', type: 'number', value: '20' },
            { label: 'Auto-enable Duplicate Detection', type: 'checkbox', value: 'true' },
            { label: 'AI Rewrite on Import', type: 'checkbox', value: 'false' },
          ],
        },
        {
          title: 'Advertisement Settings',
          fields: [
            { label: 'Google AdSense Publisher ID', type: 'text', value: 'ca-pub-XXXXXXXXXXXXXXXX' },
            { label: 'Show Ads to All Visitors', type: 'checkbox', value: 'true' },
            { label: 'Ad Refresh Interval (seconds)', type: 'number', value: '30' },
          ],
        },
      ].map(section => (
        <div key={section.title} className="bg-zinc-950 border border-zinc-800 rounded-sm">
          <div className="px-5 py-4 border-b border-zinc-900 text-white font-semibold text-sm">{section.title}</div>
          <div className="p-5 space-y-4">
            {section.fields.map(f => (
              <div key={f.label}>
                <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 block mb-1">{f.label}</label>
                {f.type === 'textarea' ? (
                  <textarea defaultValue={f.value} rows={2} className="w-full bg-zinc-900 border border-zinc-800 rounded-sm px-3 py-2 text-xs text-zinc-200 outline-none focus:border-zinc-600 resize-none transition-colors" />
                ) : f.type === 'checkbox' ? (
                  <input type="checkbox" defaultChecked={f.value === 'true'} className="accent-white w-4 h-4" />
                ) : (
                  <input type={f.type} defaultValue={f.value} className="w-full bg-zinc-900 border border-zinc-800 rounded-sm px-3 py-2 text-xs text-zinc-200 outline-none focus:border-zinc-600 transition-colors font-mono" />
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
      <button className="text-sm font-semibold bg-white text-black px-5 py-2.5 rounded-sm hover:bg-zinc-200 transition-colors">Save Settings</button>
    </div>
  )
}

/* ─── Root Admin Dashboard ───────────────────────────────────────── */
export default function AdminDashboard() {
  const [page, setPage] = useState<AdminPage>('dashboard')

  function renderPage() {
    switch (page) {
      case 'dashboard': return <DashboardPage setPage={setPage} />
      case 'articles': return <ArticlesPage setPage={setPage} />
      case 'create-article': return <ArticleEditorPage mode="create" />
      case 'edit-article': return <ArticleEditorPage mode="edit" />
      case 'rss-sources': return <RSSSourcesPage />
      case 'rss-monitor': return <RSSMonitorPage />
      case 'import-queue': return <ImportQueuePage />
      case 'advertisements': return <AdvertisementsPage />
      case 'analytics': return <AnalyticsPage />
      case 'categories': return <CategoriesPage />
      case 'tags': return <TagsPage />
      case 'media': return <MediaLibraryPage />
      case 'settings': return <SettingsPage />
      default: return <DashboardPage setPage={setPage} />
    }
  }

  return (
    <div className="flex h-screen overflow-hidden bg-zinc-950 text-white">
      <Sidebar page={page} setPage={setPage} />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <TopBar page={page} setPage={setPage} />
        <main className="flex-1 overflow-y-auto p-5">
          {renderPage()}
        </main>
      </div>
    </div>
  )
}
