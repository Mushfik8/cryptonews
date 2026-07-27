import { useState, useEffect } from 'react'
import type { Article, CryptoPrice, CategoryInfo, FearGreedData } from '../data/types'
import { fmt, fmtPrice, timeAgo } from '../data/utils'

/* ─── Live Indicator ─────────────────────────────────────────────── */
function LiveDot({ label = 'Live', updatedAgo = 'just now' }: { label?: string; updatedAgo?: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="relative flex h-2 w-2">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
        <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
      </span>
      <span className="text-[10px] font-mono text-green-500 font-semibold tracking-wide">{label}</span>
      <span className="text-[10px] font-mono text-zinc-500">· Updated {updatedAgo}</span>
    </div>
  )
}

/* ─── Ad Zones (Google AdSense placeholders — no fake data) ──────── */
function AdSidebar({ dark }: { dark: boolean }) { return null; }
function AdInFeed({ dark }: { dark: boolean }) { return null; }
function AdFooter({ dark }: { dark: boolean }) { return null; }
function AdMobileBanner({ dark }: { dark: boolean }) { return null; }

/* ─── Shared micro-components ───────────────────────────────────── */
function Sparkline({ data, positive }: { data: number[]; positive: boolean }) {
  const w = 72, h = 28
  const min = Math.min(...data), max = Math.max(...data)
  const r = max - min || 1
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - ((v - min) / r) * (h - 2) - 1}`)
  const color = positive ? '#16a34a' : '#dc2626'
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ overflow: 'visible' }}>
      <polyline points={pts.join(' ')} fill="none" stroke={color} strokeWidth="1.5"
        strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function Badge({ children, variant = 'default' }: { children: React.ReactNode; variant?: 'default' | 'red' | 'green' | 'yellow' | 'outline' }) {
  const cls = {
    default: 'bg-black text-white',
    red: 'bg-red-600 text-white',
    green: 'bg-green-600 text-white',
    yellow: 'bg-yellow-500 text-black',
    outline: 'border border-zinc-300 text-zinc-500 bg-transparent dark:border-zinc-700 dark:text-zinc-400',
  }[variant]
  return (
    <span className={`inline-block text-[10px] font-mono font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-sm ${cls}`}>
      {children}
    </span>
  )
}

function Change({ val }: { val: number }) {
  const up = val >= 0
  return (
    <span className={`font-mono text-xs font-medium tabular-nums ${up ? 'text-green-600' : 'text-red-600'}`}>
      {up ? '▲' : '▼'} {Math.abs(val).toFixed(2)}%
    </span>
  )
}

/* ─── Price Ticker ───────────────────────────────────────────────── */
function PriceTicker({ dark, prices }: { dark: boolean; prices: CryptoPrice[] }) {
  const items = [...prices, ...prices]
  if (prices.length === 0) return null;
  return (
    <div className={`border-b text-xs ${dark ? 'bg-black border-zinc-800' : 'bg-zinc-900 border-zinc-800'}`}>
      <div className="ticker-wrap">
        <div className="ticker-inner py-2">
          {items.map((p, i) => (
            <span key={i} className="inline-flex items-center gap-2 px-5 border-r border-zinc-700">
              <span className="font-mono font-semibold text-white">{p.symbol}</span>
              <span className="font-mono text-zinc-300">${fmtPrice(p.price)}</span>
              <span className={`font-mono ${p.change24h >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {p.change24h >= 0 ? '▲' : '▼'} {Math.abs(p.change24h).toFixed(2)}%
              </span>
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ─── NavBar ─────────────────────────────────────────────────────── */
function NavBar({ dark, setDark, currentPage, setPage }: {
  dark: boolean; setDark: (v: boolean) => void
  currentPage: string; setPage: (p: string) => void
}) {
  const [mobileNav, setMobileNav] = useState(false)
  const b = dark ? 'bg-black border-zinc-800 text-white' : 'bg-white border-zinc-200 text-black'
  const navItems = [
    { key: 'home', label: 'Home' },
    { key: 'breaking', label: 'Breaking' },
    { key: 'markets', label: 'Markets' },
    { key: 'bitcoin', label: 'Bitcoin' },
    { key: 'ethereum', label: 'Ethereum' },
    { key: 'defi', label: 'DeFi' },
    { key: 'nfts', label: 'NFTs' },
    { key: 'ai', label: 'AI' },
    { key: 'regulation', label: 'Regulation' },
  ]

  return (
    <nav className={`sticky top-0 z-50 border-b ${b}`}>
      <div className="max-w-screen-xl mx-auto px-4 flex items-center justify-between h-14 gap-3">
        {/* Logo */}
        <button onClick={() => setPage('home')} className="flex items-center gap-2 flex-shrink-0">
          <div className={`w-7 h-7 rounded-sm flex items-center justify-center font-black text-sm ${dark ? 'bg-white text-black' : 'bg-black text-white'}`}>₿</div>
          <span className="font-bold text-base tracking-tight hidden sm:block">CRYPTOPULSE</span>
        </button>

        {/* Desktop nav */}
        <div className="hidden lg:flex items-center gap-0.5 flex-1 justify-center">
          {navItems.map(n => (
            <button key={n.key} onClick={() => setPage(n.key)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-sm transition-colors ${currentPage === n.key
                ? (dark ? 'bg-white text-black' : 'bg-black text-white')
                : (dark ? 'text-zinc-400 hover:text-white hover:bg-zinc-800' : 'text-zinc-600 hover:text-black hover:bg-zinc-100')}`}>
              {n.label}
            </button>
          ))}
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <button onClick={() => setPage('search')}
            className={`flex items-center gap-1.5 text-xs px-2.5 py-1.5 border rounded-sm transition-colors ${dark ? 'border-zinc-700 text-zinc-400 hover:border-zinc-500 hover:text-white' : 'border-zinc-200 text-zinc-500 hover:border-zinc-400 hover:text-black'}`}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" /></svg>
            <span className="hidden md:inline">Search</span>
          </button>
          <button onClick={() => setDark(!dark)}
            className={`p-2 rounded-sm transition-colors ${dark ? 'text-zinc-400 hover:text-white hover:bg-zinc-800' : 'text-zinc-500 hover:text-black hover:bg-zinc-100'}`}
            aria-label="Toggle dark mode">
            {dark
              ? <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="5" /><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" /></svg>
              : <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" /></svg>
            }
          </button>
          {/* Mobile menu */}
          <button onClick={() => setMobileNav(!mobileNav)}
            className={`lg:hidden p-2 rounded-sm ${dark ? 'text-zinc-400 hover:bg-zinc-800' : 'text-zinc-600 hover:bg-zinc-100'}`}
            aria-label="Menu">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              {mobileNav
                ? <><path d="M18 6 6 18" /><path d="m6 6 12 12" /></>
                : <><line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" /></>
              }
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile nav dropdown */}
      {mobileNav && (
        <div className={`lg:hidden border-t ${dark ? 'border-zinc-800 bg-black' : 'border-zinc-200 bg-white'}`}>
          <div className="px-4 py-3 grid grid-cols-3 gap-1">
            {navItems.map(n => (
              <button key={n.key} onClick={() => { setPage(n.key); setMobileNav(false) }}
                className={`px-3 py-2 text-xs font-medium rounded-sm text-left transition-colors ${currentPage === n.key
                  ? (dark ? 'bg-white text-black' : 'bg-black text-white')
                  : (dark ? 'text-zinc-400 hover:bg-zinc-900 hover:text-white' : 'text-zinc-600 hover:bg-zinc-100 hover:text-black')}`}>
                {n.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </nav>
  )
}

/* ─── Right Sidebar ──────────────────────────────────────────────── */
function RightSidebar({ dark, setPage, prices, fearGreedIndex, articles }: { 
  dark: boolean; setPage: (p: string) => void; prices: CryptoPrice[]; fearGreedIndex: FearGreedData | null; articles: Article[] 
}) {
  const m = dark ? 'text-zinc-400' : 'text-zinc-500'
  const divider = dark ? 'border-zinc-800' : 'border-zinc-200'
  const card = dark ? 'bg-black border-zinc-800' : 'bg-white border-zinc-200'
  const rowHover = dark ? 'hover:bg-zinc-950' : 'hover:bg-zinc-50'

  const fearVal = fearGreedIndex?.value || 50
  const fearLabel = fearGreedIndex?.label || 'Neutral'
  const fearChange = fearGreedIndex?.change || 0

  const topGainers = [...prices].sort((a, b) => b.change24h - a.change24h).slice(0, 4)
  const topLosers = [...prices].sort((a, b) => a.change24h - b.change24h).slice(0, 4)

  return (
    <aside className="w-72 flex-shrink-0 hidden xl:block">
      <div className="sticky top-[168px] space-y-4 overflow-y-auto max-h-[calc(100vh-168px)] pb-4">

        {/* Ad sidebar */}
        <AdSidebar dark={dark} />

        {/* Fear & Greed */}
        <div className={`border rounded-sm p-4 ${card}`}>
          <div className="flex items-center justify-between mb-3">
            <div className={`text-[10px] font-mono font-semibold uppercase tracking-widest ${m}`}>Fear & Greed Index</div>
            <LiveDot updatedAgo="1m ago" />
          </div>
          <div className="flex items-center gap-4">
            <div className="relative w-16 h-16 flex-shrink-0">
              <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
                <circle cx="18" cy="18" r="15.9" fill="none" stroke={dark ? '#222' : '#f0f0f0'} strokeWidth="3.6" />
                <circle cx="18" cy="18" r="15.9" fill="none" strokeWidth="3.6"
                  stroke={fearVal >= 75 ? '#dc2626' : fearVal >= 50 ? '#d97706' : '#16a34a'}
                  strokeDasharray={`${fearVal} 100`} strokeLinecap="round" />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className={`font-mono font-bold text-sm ${dark ? 'text-white' : 'text-black'}`}>{fearVal}</span>
              </div>
            </div>
            <div>
              <div className={`font-bold text-sm ${fearVal >= 75 ? 'text-red-500' : 'text-yellow-500'}`}>{fearLabel}</div>
              <div className={`text-xs mt-0.5 ${m}`}>{fearChange >= 0 ? '+' : ''}{fearChange} from yesterday</div>
              <div className={`text-[10px] mt-2 font-mono ${m}`}>Auto-refresh: 60s</div>
            </div>
          </div>
        </div>

        {/* Market Snapshot */}
        <div className={`border rounded-sm ${card}`}>
          <div className={`px-4 py-3 border-b flex items-center justify-between ${divider}`}>
            <div className={`text-[10px] font-mono font-semibold uppercase tracking-widest ${m}`}>Market Snapshot</div>
            <LiveDot updatedAgo="just now" />
          </div>
          <div className={`divide-y ${dark ? 'divide-zinc-900' : 'divide-zinc-50'}`}>
            {prices.slice(0, 7).map(p => (
              <div key={p.symbol} className={`flex items-center justify-between px-4 py-2.5 cursor-pointer ${rowHover}`}>
                <span className={`font-mono text-xs font-semibold w-10 ${dark ? 'text-white' : 'text-black'}`}>{p.symbol}</span>
                <Sparkline data={p.sparkline} positive={p.change24h >= 0} />
                <div className="text-right">
                  <div className={`font-mono text-xs font-medium tabular-nums ${dark ? 'text-white' : 'text-black'}`}>${fmtPrice(p.price)}</div>
                  <Change val={p.change24h} />
                </div>
              </div>
            ))}
          </div>
          <div className={`px-4 py-2 border-t ${divider}`}>
            <button onClick={() => setPage('markets')} className={`text-xs font-medium ${m} hover:underline`}>View all markets →</button>
          </div>
        </div>

        {/* Top Gainers / Losers */}
        <div className={`border rounded-sm ${card}`}>
          <div className={`px-4 py-3 border-b flex items-center justify-between ${divider}`}>
            <div className={`text-[10px] font-mono font-semibold uppercase tracking-widest ${m}`}>Top Gainers 24h</div>
            <LiveDot updatedAgo="just now" />
          </div>
          <div className={`divide-y ${dark ? 'divide-zinc-900' : 'divide-zinc-50'}`}>
            {topGainers.map(p => (
              <div key={p.symbol} className={`flex items-center justify-between px-4 py-2 ${rowHover}`}>
                <span className={`font-mono text-xs font-semibold ${dark ? 'text-white' : 'text-black'}`}>{p.symbol}</span>
                <span className="font-mono text-xs text-green-500 font-semibold">+{p.change24h.toFixed(2)}%</span>
              </div>
            ))}
          </div>
        </div>

        <div className={`border rounded-sm ${card}`}>
          <div className={`px-4 py-3 border-b flex items-center justify-between ${divider}`}>
            <div className={`text-[10px] font-mono font-semibold uppercase tracking-widest ${m}`}>Top Losers 24h</div>
            <LiveDot updatedAgo="just now" />
          </div>
          <div className={`divide-y ${dark ? 'divide-zinc-900' : 'divide-zinc-50'}`}>
            {topLosers.map(p => (
              <div key={p.symbol} className={`flex items-center justify-between px-4 py-2 ${rowHover}`}>
                <span className={`font-mono text-xs font-semibold ${dark ? 'text-white' : 'text-black'}`}>{p.symbol}</span>
                <span className="font-mono text-xs text-red-500 font-semibold">{p.change24h.toFixed(2)}%</span>
              </div>
            ))}
          </div>
        </div>

        {/* Trending */}
        <div className={`border rounded-sm ${card}`}>
          <div className={`px-4 py-3 border-b flex items-center justify-between ${divider}`}>
            <div className={`text-[10px] font-mono font-semibold uppercase tracking-widest ${m}`}>Trending Now</div>
            <LiveDot updatedAgo="5m ago" />
          </div>
          <div className={`divide-y ${dark ? 'divide-zinc-900' : 'divide-zinc-50'}`}>
            {articles.filter(a => a.isTrending).slice(0, 5).map((a, i) => (
              <div key={a.id} className={`px-4 py-3 cursor-pointer ${rowHover}`} onClick={() => setPage('article')}>
                <div className="flex gap-3">
                  <span className={`font-mono text-2xl font-black leading-none select-none ${dark ? 'text-zinc-800' : 'text-zinc-200'}`}>
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0">
                    <div className={`text-xs font-medium leading-snug line-clamp-2 ${dark ? 'text-white' : 'text-black'}`}>{a.title}</div>
                    <div className={`text-[10px] mt-1 ${m}`}>{timeAgo(a.publishedAt)} · {a.category}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Newsletter — free, no paywall */}
        <div className={`border rounded-sm p-4 ${dark ? 'bg-white border-white' : 'bg-black border-black'}`}>
          <div className={`text-xs font-mono font-semibold uppercase tracking-widest mb-1 ${dark ? 'text-black' : 'text-white'}`}>Free Daily Briefing</div>
          <div className={`text-xs mb-3 ${dark ? 'text-zinc-600' : 'text-zinc-400'}`}>
            Top crypto stories delivered free every morning. No paywall, ever.
          </div>
          <input type="email" placeholder="your@email.com"
            className={`w-full text-xs px-3 py-2 rounded-sm mb-2 border outline-none ${dark ? 'bg-zinc-100 border-zinc-300 text-black placeholder-zinc-400' : 'bg-zinc-900 border-zinc-700 text-white placeholder-zinc-500'}`} />
          <button className={`w-full text-xs font-semibold py-2 rounded-sm ${dark ? 'bg-black text-white' : 'bg-white text-black'}`}>
            Subscribe — It's Free
          </button>
        </div>
      </div>
    </aside>
  )
}

/* ─── Article Card ───────────────────────────────────────────────── */
function ArticleCard({ article, dark, setPage, setCurrentArticle, variant = 'default' }: {
  article: Article; dark: boolean
  setPage: (p: string) => void
  setCurrentArticle: (a: Article) => void
  variant?: 'default' | 'featured' | 'compact'
}) {
  const t = dark ? 'text-white' : 'text-black'
  const m = dark ? 'text-zinc-400' : 'text-zinc-500'
  const card = dark ? 'bg-black border-zinc-800 hover:border-zinc-600' : 'bg-white border-zinc-200 hover:border-zinc-400'

  function open() { setCurrentArticle(article); setPage('article') }

  if (variant === 'compact') {
    return (
      <div className={`flex gap-3 py-3 border-b last:border-b-0 cursor-pointer group ${dark ? 'border-zinc-800' : 'border-zinc-100'}`} onClick={open}>
        <img src={article.image} alt={article.title} className="w-16 h-14 object-cover rounded-sm flex-shrink-0 bg-zinc-200" loading="lazy" />
        <div className="flex-1 min-w-0">
          <div className="flex gap-1 flex-wrap mb-1">
            {article.isBreaking && <Badge variant="red">Breaking</Badge>}
          </div>
          <div className={`text-xs font-medium leading-snug line-clamp-2 group-hover:underline ${t}`}>{article.title}</div>
          <div className={`text-[10px] mt-1 ${m} flex items-center gap-1 flex-wrap`}>
            <span className="font-mono">{article.source}</span>
            <span>·</span>
            <span>{timeAgo(article.publishedAt)}</span>
            <span>·</span>
            <span>{article.readTime}m</span>
          </div>
        </div>
      </div>
    )
  }

  if (variant === 'featured') {
    return (
      <div className={`border rounded-sm overflow-hidden cursor-pointer group ${card} transition-colors`} onClick={open}>
        <div className="relative">
          <img src={article.image} alt={article.title} className="w-full h-64 sm:h-72 object-cover bg-zinc-200" loading="lazy" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-5">
            <div className="flex gap-1.5 mb-2 flex-wrap">
              {article.isBreaking && <Badge variant="red">Breaking</Badge>}
              {article.isEditorsPick && <Badge>Editor's Pick</Badge>}
              <Badge>{article.category}</Badge>
            </div>
            <h2 className="text-white font-bold text-lg sm:text-xl leading-tight group-hover:underline line-clamp-2">{article.title}</h2>
            <div className="flex items-center gap-2 mt-2 text-zinc-300 text-xs flex-wrap">
              <span>{article.author.name}</span>
              <span>·</span>
              <span className="font-mono">{article.source}</span>
              <span>·</span>
              <span>{timeAgo(article.publishedAt)}</span>
              <span>·</span>
              <span>{article.readTime}m read</span>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={`border rounded-sm overflow-hidden cursor-pointer group ${card} transition-colors flex flex-col`} onClick={open}>
      <img src={article.image} alt={article.title} className="w-full h-40 object-cover bg-zinc-200 flex-shrink-0" loading="lazy" />
      <div className="p-4 flex flex-col flex-1">
        <div className="flex gap-1.5 mb-2 flex-wrap">
          {article.isBreaking && <Badge variant="red">Breaking</Badge>}
          <Badge>{article.category}</Badge>
        </div>
        <h3 className={`font-semibold text-sm leading-snug line-clamp-2 group-hover:underline mb-2 ${t}`}>{article.title}</h3>
        <p className={`text-xs leading-relaxed line-clamp-2 flex-1 ${m}`}>{article.excerpt}</p>
        {/* RSS metadata */}
        <div className={`mt-3 pt-3 border-t flex items-center justify-between text-[10px] font-mono ${dark ? 'border-zinc-900 text-zinc-600' : 'border-zinc-100 text-zinc-400'}`}>
          <span className="truncate">{article.source}</span>
          <span>{timeAgo(article.publishedAt)}</span>
        </div>
      </div>
    </div>
  )
}

/* ─── Home Page ──────────────────────────────────────────────────── */
function HomePage({ dark, setPage, setCurrentArticle, articles, prices, loadMore, hasMore, loadingMore }: { 
  dark: boolean; setPage: (p: string) => void; setCurrentArticle: (a: Article) => void; articles: Article[]; prices: CryptoPrice[]
  loadMore: () => void; hasMore: boolean; loadingMore: boolean
}) {
  const t = dark ? 'text-white' : 'text-black'
  const m = dark ? 'text-zinc-400' : 'text-zinc-500'
  const divider = dark ? 'border-zinc-800' : 'border-zinc-200'
  const card = dark ? 'bg-black border-zinc-800' : 'bg-white border-zinc-200'

  const breaking = articles.filter(a => a.isBreaking)
  const editorPicks = articles.filter(a => a.isEditorsPick)

  if (articles.length === 0) {
    return (
      <div className="text-center py-24">
        <div className={`font-mono text-4xl mb-4 ${m}`}>📰</div>
        <h2 className={`text-xl font-bold ${t}`}>No articles found</h2>
        <p className={`text-sm mt-2 ${m}`}>Articles will appear here once they are imported from RSS feeds.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Breaking News ticker */}
      {breaking.length > 0 && (
        <div className={`flex items-center gap-3 border-l-4 border-red-600 pl-4 py-2 min-w-0`}>
          <Badge variant="red">Breaking</Badge>
          <p className={`text-sm font-medium ${t} truncate cursor-pointer hover:underline`}
            onClick={() => { setCurrentArticle(breaking[0]); setPage('article') }}>
            {breaking[0]?.title}
          </p>
          <span className={`text-xs flex-shrink-0 font-mono ${m}`}>{timeAgo(breaking[0]?.publishedAt)}</span>
        </div>
      )}

      {/* Featured + Latest */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          {articles.length > 0 && <ArticleCard article={articles[0]} dark={dark} setPage={setPage} setCurrentArticle={setCurrentArticle} variant="featured" />}
        </div>
        <div className={`border rounded-sm p-4 ${card}`}>
          <div className={`text-[10px] font-mono font-semibold uppercase tracking-widest mb-3 flex items-center justify-between ${m}`}>
            <span>Latest</span>
            <LiveDot updatedAgo="just now" />
          </div>
          {articles.slice(1, 6).map(a => (
            <ArticleCard key={a.id} article={a} dark={dark} setPage={setPage} setCurrentArticle={setCurrentArticle} variant="compact" />
          ))}
        </div>
      </div>

      {/* Editor's Picks */}
      {editorPicks.length > 0 && (
        <section>
          <div className={`flex items-center justify-between mb-4 pb-2 border-b ${divider}`}>
            <h2 className={`font-bold text-base ${t}`}>Editor's Picks</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {editorPicks.slice(0, 3).map(a => (
              <ArticleCard key={a.id} article={a} dark={dark} setPage={setPage} setCurrentArticle={setCurrentArticle} />
            ))}
          </div>
        </section>
      )}

      {/* Market Overview */}
      <section className={`border rounded-sm ${card}`}>
        <div className={`px-5 py-3 border-b flex items-center justify-between flex-wrap gap-2 ${divider}`}>
          <h2 className={`font-bold text-sm ${t}`}>Market Overview</h2>
          <div className="flex items-center gap-3">
            <LiveDot updatedAgo="just now" />
            <button onClick={() => setPage('markets')} className={`text-xs ${m} hover:underline`}>Full markets →</button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[500px]">
            <thead>
              <tr className={`text-[10px] font-mono uppercase tracking-wider ${m} border-b ${divider}`}>
                <th className="px-5 py-2 text-left w-8">#</th>
                <th className="px-3 py-2 text-left">Asset</th>
                <th className="px-3 py-2 text-right">Price</th>
                <th className="px-3 py-2 text-right">24h %</th>
                <th className="px-3 py-2 text-right hidden md:table-cell">Mkt Cap</th>
                <th className="px-3 py-2 text-right">7D Chart</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${dark ? 'divide-zinc-900' : 'divide-zinc-50'}`}>
              {prices.slice(0, 8).map(p => (
                <tr key={p.symbol} className={`cursor-pointer transition-colors ${dark ? 'hover:bg-zinc-950' : 'hover:bg-zinc-50'}`}>
                  <td className={`px-5 py-3 font-mono text-xs ${m}`}>{p.rank}</td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2">
                      <span className={`font-mono text-xs font-bold ${t}`}>{p.symbol}</span>
                      <span className={`text-xs ${m} hidden sm:inline`}>{p.name}</span>
                    </div>
                  </td>
                  <td className={`px-3 py-3 text-right font-mono text-xs font-medium tabular-nums ${t}`}>${fmtPrice(p.price)}</td>
                  <td className="px-3 py-3 text-right"><Change val={p.change24h} /></td>
                  <td className={`px-3 py-3 text-right font-mono text-xs tabular-nums hidden md:table-cell ${m}`}>{fmt(p.marketCap)}</td>
                  <td className="px-3 py-3 text-right">
                    <div className="flex justify-end"><Sparkline data={p.sparkline} positive={p.change24h >= 0} /></div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Latest News grid */}
      {articles.length > 0 && (
        <section>
          <div className={`flex items-center justify-between mb-4 pb-2 border-b ${divider}`}>
            <h2 className={`font-bold text-base ${t}`}>Latest News</h2>
            <LiveDot updatedAgo="just now" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {articles.slice(6).map(a => (
              <ArticleCard key={a.id} article={a} dark={dark} setPage={setPage} setCurrentArticle={setCurrentArticle} />
            ))}
          </div>

          {/* Load More */}
          {hasMore && (
            <div className="flex justify-center mt-6">
              <button
                onClick={loadMore}
                disabled={loadingMore}
                className={`px-8 py-3 text-sm font-semibold rounded-sm transition-colors ${dark
                  ? 'bg-white text-black hover:bg-zinc-200 disabled:bg-zinc-800 disabled:text-zinc-500'
                  : 'bg-black text-white hover:bg-zinc-800 disabled:bg-zinc-200 disabled:text-zinc-400'
                }`}>
                {loadingMore ? 'Loading...' : 'Load More Articles'}
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  )
}

/* ─── Markets Page ───────────────────────────────────────────────── */
function MarketsPage({ dark, prices }: { dark: boolean; prices: CryptoPrice[] }) {
  const [search, setSearch] = useState<string>('')
  const [sortKey, setSortKey] = useState<keyof CryptoPrice>('rank')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')
  const t = dark ? 'text-white' : 'text-black'
  const m = dark ? 'text-zinc-400' : 'text-zinc-500'
  const card = dark ? 'bg-black border-zinc-800' : 'bg-white border-zinc-200'
  const divider = dark ? 'divide-zinc-900' : 'divide-zinc-50'
  const hdr = dark ? 'border-zinc-800' : 'border-zinc-200'

  const filtered = prices.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.symbol.toLowerCase().includes(search.toLowerCase())
  )

  function sort(key: keyof CryptoPrice) {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortKey(key); setSortDir('asc') }
  }

  const sorted = [...filtered].sort((a, b) => {
    const av = a[sortKey] as number, bv = b[sortKey] as number
    return sortDir === 'asc' ? av - bv : bv - av
  })

  const totalMC = prices.reduce((s, p) => s + p.marketCap, 0)
  const totalVol = prices.reduce((s, p) => s + p.volume24h, 0)

  const SortHdr = ({ label, k }: { label: string; k: keyof CryptoPrice }) => (
    <th className={`px-3 py-2.5 text-right cursor-pointer select-none hover:underline ${m}`} onClick={() => sort(k)}>
      {label} {sortKey === k ? (sortDir === 'asc' ? '↑' : '↓') : ''}
    </th>
  )

  return (
    <div className="space-y-5">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Total Mkt Cap', value: fmt(totalMC), sub: '+2.84%', up: true },
          { label: '24h Volume', value: fmt(totalVol), sub: '+18.2%', up: true },
          { label: 'BTC Dominance', value: '56.4%', sub: '+0.8%', up: true },
          { label: 'Active Assets', value: '23,841', sub: '', up: true },
        ].map(s => (
          <div key={s.label} className={`border rounded-sm p-4 ${card}`}>
            <div className={`text-[10px] font-mono uppercase tracking-widest ${m} mb-1`}>{s.label}</div>
            <div className={`font-mono font-bold text-xl tabular-nums ${t}`}>{s.value}</div>
            {s.sub && <div className={`text-xs font-mono mt-0.5 ${s.up ? 'text-green-500' : 'text-red-500'}`}>{s.sub}</div>}
          </div>
        ))}
      </div>

      {/* Gainers/Losers quick row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className={`border rounded-sm ${card}`}>
          <div className={`px-4 py-2.5 border-b text-[10px] font-mono font-semibold uppercase tracking-widest ${m} ${hdr} flex justify-between`}>
            <span>Top Gainers</span><LiveDot updatedAgo="just now" />
          </div>
          <div className={`divide-y ${divider}`}>
            {[...prices].sort((a,b)=>b.change24h-a.change24h).slice(0,4).map(p=>(
              <div key={p.symbol} className="flex items-center justify-between px-4 py-2">
                <span className={`font-mono text-xs font-semibold ${t}`}>{p.symbol}</span>
                <span className={`font-mono text-xs ${m}`}>${fmtPrice(p.price)}</span>
                <span className="font-mono text-xs text-green-500 font-semibold">+{p.change24h.toFixed(2)}%</span>
              </div>
            ))}
          </div>
        </div>
        <div className={`border rounded-sm ${card}`}>
          <div className={`px-4 py-2.5 border-b text-[10px] font-mono font-semibold uppercase tracking-widest ${m} ${hdr} flex justify-between`}>
            <span>Top Losers</span><LiveDot updatedAgo="just now" />
          </div>
          <div className={`divide-y ${divider}`}>
            {[...prices].sort((a,b)=>a.change24h-b.change24h).slice(0,4).map(p=>(
              <div key={p.symbol} className="flex items-center justify-between px-4 py-2">
                <span className={`font-mono text-xs font-semibold ${t}`}>{p.symbol}</span>
                <span className={`font-mono text-xs ${m}`}>${fmtPrice(p.price)}</span>
                <span className="font-mono text-xs text-red-500 font-semibold">{p.change24h.toFixed(2)}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Full table */}
      <div className={`border rounded-sm ${card}`}>
        <div className={`px-4 py-3 border-b flex flex-wrap items-center gap-3 ${hdr}`}>
          <h2 className={`font-bold text-sm ${t}`}>All Cryptocurrencies</h2>
          <LiveDot updatedAgo="just now" />
          <div className="flex-1" />
          <input
            type="text" placeholder="Search coins…" value={search} onChange={e => setSearch(e.target.value)}
            className={`text-xs px-3 py-1.5 border rounded-sm outline-none w-40 sm:w-48 ${dark ? 'bg-zinc-900 border-zinc-700 text-white placeholder-zinc-600' : 'bg-zinc-50 border-zinc-200 text-black placeholder-zinc-400'}`}
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px]">
            <thead>
              <tr className={`text-[10px] font-mono uppercase tracking-wider ${m} border-b ${hdr}`}>
                <th className={`px-4 py-2.5 text-left cursor-pointer select-none`} onClick={() => sort('rank')}># {sortKey === 'rank' ? (sortDir === 'asc' ? '↑' : '↓') : ''}</th>
                <th className="px-4 py-2.5 text-left">Asset</th>
                <SortHdr label="Price" k="price" />
                <SortHdr label="1h" k="change1h" />
                <SortHdr label="24h" k="change24h" />
                <SortHdr label="7d" k="change7d" />
                <SortHdr label="Mkt Cap" k="marketCap" />
                <SortHdr label="Volume 24h" k="volume24h" />
                <th className={`px-4 py-2.5 text-right ${m}`}>Chart</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${divider}`}>
              {sorted.map(p => (
                <tr key={p.symbol} className={`cursor-pointer transition-colors ${dark ? 'hover:bg-zinc-950' : 'hover:bg-zinc-50'}`}>
                  <td className={`px-4 py-3 font-mono text-xs ${m}`}>{p.rank}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className={`font-mono text-sm font-bold ${t}`}>{p.symbol}</span>
                      <span className={`text-xs ${m} hidden sm:inline`}>{p.name}</span>
                    </div>
                  </td>
                  <td className={`px-4 py-3 text-right font-mono text-sm font-medium tabular-nums ${t}`}>${fmtPrice(p.price)}</td>
                  <td className="px-4 py-3 text-right"><Change val={p.change1h} /></td>
                  <td className="px-4 py-3 text-right"><Change val={p.change24h} /></td>
                  <td className="px-4 py-3 text-right"><Change val={p.change7d} /></td>
                  <td className={`px-4 py-3 text-right font-mono text-xs tabular-nums ${m}`}>{fmt(p.marketCap)}</td>
                  <td className={`px-4 py-3 text-right font-mono text-xs tabular-nums ${m}`}>{fmt(p.volume24h)}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end"><Sparkline data={p.sparkline} positive={p.change24h >= 0} /></div>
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

/* ─── Breaking News Page ─────────────────────────────────────────── */
function BreakingNewsPage({ dark, setPage, setCurrentArticle, articles }: { 
  dark: boolean; setPage: (p: string) => void; setCurrentArticle: (a: Article) => void; articles: Article[] 
}) {
  const t = dark ? 'text-white' : 'text-black'
  const m = dark ? 'text-zinc-400' : 'text-zinc-500'
  const card = dark ? 'bg-black border-zinc-800 hover:border-zinc-600' : 'bg-white border-zinc-200 hover:border-zinc-400'
  
  const breaking = articles.filter(a => a.isBreaking);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <h1 className={`font-black text-2xl tracking-tight ${t}`}>Breaking News</h1>
        <LiveDot label="Live" updatedAgo="just now" />
      </div>
      {breaking.length === 0 ? (
        <div className={`p-8 text-center border rounded-sm ${card}`}>
          <p className={m}>No breaking news at the moment.</p>
        </div>
      ) : breaking.map((a, i) => (
        <div key={a.id}>
          <div className={`border rounded-sm p-4 flex gap-4 cursor-pointer transition-colors ${card}`}
            onClick={() => { setCurrentArticle(a); setPage('article') }}>
            <div className={`font-mono text-3xl font-black leading-none select-none flex-shrink-0 ${dark ? 'text-zinc-800' : 'text-zinc-200'}`}>
              {String(i + 1).padStart(2, '0')}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex gap-1.5 flex-wrap mb-2">
                {a.isBreaking && <Badge variant="red">Breaking</Badge>}
                <Badge>{a.category}</Badge>
                {a.aiRewritten && <Badge variant="yellow">AI Enhanced</Badge>}
              </div>
              <h2 className={`font-bold text-base leading-snug mb-1.5 ${t}`}>{a.title}</h2>
              <p className={`text-sm leading-relaxed line-clamp-2 ${m}`}>{a.excerpt}</p>
              {/* RSS meta */}
              <div className={`flex flex-wrap items-center gap-x-3 gap-y-1 mt-2.5 text-[10px] font-mono ${m}`}>
                <span>📰 {a.source}</span>
                <span>· {a.author.name}</span>
                <span>· Published {timeAgo(a.publishedAt)}</span>
                <span>· Imported {timeAgo(a.publishedAt)}</span>
                <span>· {a.readTime}m read</span>
                <span>· {a.views.toLocaleString()} views</span>
              </div>
            </div>
            <img src={a.image} alt="" className="w-28 h-20 sm:w-32 sm:h-24 object-cover rounded-sm flex-shrink-0 bg-zinc-200 hidden sm:block" loading="lazy" />
          </div>
          {/* In-feed ad every 5 articles */}
          {(i + 1) % 5 === 0 && <div className="my-3"><AdInFeed dark={dark} /></div>}
        </div>
      ))}
    </div>
  )
}

/* ─── Article Page ───────────────────────────────────────────────── */
function ArticlePage({ article, dark, setPage, setCurrentArticle, articles }: {
  article: Article; dark: boolean; setPage: (p: string) => void; setCurrentArticle: (a: Article) => void; articles: Article[]
}) {
  const [bookmarked, setBookmarked] = useState(false)
  const t = dark ? 'text-white' : 'text-black'
  const m = dark ? 'text-zinc-400' : 'text-zinc-500'
  const divider = dark ? 'border-zinc-800' : 'border-zinc-200'
  const related = articles.filter(a => a.id !== article.id && a.category === article.category).slice(0, 3)

  return (
    <article className="max-w-2xl w-full">
      {/* Breadcrumb */}
      <div className={`flex items-center gap-1.5 text-xs ${m} mb-4 flex-wrap`}>
        <button onClick={() => setPage('home')} className="hover:underline">Home</button>
        <span>/</span>
        <button onClick={() => setPage(article.categorySlug)} className="hover:underline">{article.category}</button>
        <span>/</span>
        <span className="truncate max-w-[200px]">{article.title.substring(0, 40)}…</span>
      </div>

      {/* Badges */}
      <div className="flex flex-wrap gap-1.5 mb-4">
        {article.isBreaking && <Badge variant="red">Breaking</Badge>}
        {article.isEditorsPick && <Badge>Editor's Pick</Badge>}
        <Badge>{article.category}</Badge>
        {article.aiRewritten && <Badge variant="yellow">AI Enhanced</Badge>}
      </div>

      {/* Title */}
      <h1 className={`font-black text-2xl sm:text-3xl leading-tight mb-4 ${t}`}>{article.title}</h1>

      {/* RSS & Source Metadata */}
      <div className={`rounded-sm border px-4 py-3 mb-5 ${dark ? 'bg-zinc-950 border-zinc-800' : 'bg-zinc-50 border-zinc-200'}`}>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[10px] font-mono">
          <div>
            <div className={`${m} mb-0.5 uppercase tracking-widest`}>Source</div>
            <div className={`font-semibold ${t}`}>{article.source}</div>
          </div>
          <div>
            <div className={`${m} mb-0.5 uppercase tracking-widest`}>Author</div>
            <div className={`font-semibold ${t}`}>{article.author.name}</div>
          </div>
          <div>
            <div className={`${m} mb-0.5 uppercase tracking-widest`}>Published</div>
            <div className={`font-semibold ${t}`}>{timeAgo(article.publishedAt)}</div>
          </div>
          <div>
            <div className={`${m} mb-0.5 uppercase tracking-widest`}>Imported via</div>
            <div className={`font-semibold ${t}`}>{article.sourceType} · {timeAgo(article.publishedAt)}</div>
          </div>
        </div>
      </div>

      {/* Hero image */}
      {article.image && (
        <img src={article.image} alt={article.title} className="w-full h-56 sm:h-72 object-cover rounded-sm mb-5 bg-zinc-200" loading="lazy" />
      )}

      {/* Stats row */}
      <div className={`grid grid-cols-3 gap-3 mb-6 p-4 rounded-sm border ${dark ? 'bg-zinc-950 border-zinc-800' : 'bg-zinc-50 border-zinc-200'}`}>
        {[
          { label: 'Views', value: article.views.toLocaleString() },
          { label: 'Saves', value: article.bookmarks.toLocaleString() },
          { label: 'Read Time', value: `${article.readTime} min` },
        ].map(s => (
          <div key={s.label} className="text-center">
            <div className={`font-mono font-bold text-lg tabular-nums ${t}`}>{s.value}</div>
            <div className={`text-[10px] font-mono uppercase tracking-wider mt-0.5 ${m}`}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Share bar */}
      <div className={`flex items-center justify-between mb-5 pb-4 border-b ${divider}`}>
        <div className="flex items-center gap-2">
          {article.author.avatar && <img src={article.author.avatar} alt="" className="w-7 h-7 rounded-full" loading="lazy" />}
          <span className={`text-sm font-medium ${t}`}>{article.author.name}</span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setBookmarked(!bookmarked)}
            className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 border rounded-sm transition-colors ${
              bookmarked
                ? (dark ? 'bg-white text-black border-white' : 'bg-black text-white border-black')
                : (dark ? 'border-zinc-700 text-zinc-400 hover:border-zinc-500' : 'border-zinc-200 text-zinc-500 hover:border-zinc-400')
            }`}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill={bookmarked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z" /></svg>
            {bookmarked ? 'Saved' : 'Save'}
          </button>
          <button className={`text-xs px-3 py-1.5 border rounded-sm ${dark ? 'border-zinc-700 text-zinc-400 hover:border-zinc-500' : 'border-zinc-200 text-zinc-500 hover:border-zinc-400'}`}>
            Share
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="space-y-5">
        <div className={`text-sm leading-7 ${m}`} dangerouslySetInnerHTML={{ __html: article.content }} />
      </div>

      {/* Mid-article ad */}
      <div className="my-8">
        <AdInFeed dark={dark} />
      </div>

      {/* Tags */}
      <div className={`flex flex-wrap gap-2 mt-6 pt-5 border-t ${divider}`}>
        {article.tags.map(tag => (
          <span key={tag} className={`text-xs font-mono px-2.5 py-1 border rounded-sm cursor-pointer transition-colors ${dark ? 'border-zinc-800 text-zinc-500 hover:border-zinc-600 hover:text-zinc-300' : 'border-zinc-200 text-zinc-500 hover:border-zinc-400 hover:text-zinc-700'}`}>
            #{tag}
          </span>
        ))}
      </div>

      {/* Author bio */}
      <div className={`mt-6 p-4 sm:p-5 border rounded-sm flex gap-4 ${dark ? 'bg-zinc-950 border-zinc-800' : 'bg-zinc-50 border-zinc-200'}`}>
        {article.author.avatar && <img src={article.author.avatar} alt="" className="w-12 h-12 sm:w-14 sm:h-14 rounded-full flex-shrink-0" loading="lazy" />}
        <div className="min-w-0">
          <div className={`font-bold text-sm ${t}`}>{article.author.name}</div>
          <div className={`text-xs ${m} mt-0.5`}>@{article.author.handle || article.author.name.replace(/\s+/g,'').toLowerCase()} · {article.author.articles} articles</div>
          <p className={`text-xs leading-relaxed mt-2 ${m}`}>{article.author.bio}</p>
        </div>
      </div>

      {/* Footer ad */}
      <div className="mt-6">
        <AdFooter dark={dark} />
      </div>

      {/* Related */}
      {related.length > 0 && (
        <div className={`mt-6 pt-6 border-t ${divider}`}>
          <h3 className={`font-bold text-base mb-4 ${t}`}>Related Articles</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {related.map(a => (
              <ArticleCard key={a.id} article={a} dark={dark} setPage={setPage} setCurrentArticle={setCurrentArticle} />
            ))}
          </div>
        </div>
      )}
    </article>
  )
}

/* ─── Category Page ──────────────────────────────────────────────── */
function CategoryPage({ category, dark, setPage, setCurrentArticle, articles }: { 
  category: string; dark: boolean; setPage: (p: string) => void; setCurrentArticle: (a: Article) => void; articles: Article[] 
}) {
  const t = dark ? 'text-white' : 'text-black'
  const m = dark ? 'text-zinc-400' : 'text-zinc-500'
  const filtered = articles.filter(a => a.categorySlug === category || a.category.toLowerCase() === category)
  const all = filtered.length > 0 ? filtered : articles

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 flex-wrap">
        <h1 className={`font-black text-3xl capitalize tracking-tight ${t}`}>{category}</h1>
        <LiveDot updatedAgo={timeAgo(all[0]?.publishedAt)} />
      </div>
      <p className={`text-sm ${m}`}>{all.length} articles</p>
      {all[0] && (
        <ArticleCard article={all[0]} dark={dark} setPage={setPage} setCurrentArticle={setCurrentArticle} variant="featured" />
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {all.slice(1, 4).map(a => (
          <ArticleCard key={a.id} article={a} dark={dark} setPage={setPage} setCurrentArticle={setCurrentArticle} />
        ))}
      </div>
      <AdInFeed dark={dark} />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {all.slice(4).map(a => (
          <ArticleCard key={a.id} article={a} dark={dark} setPage={setPage} setCurrentArticle={setCurrentArticle} />
        ))}
      </div>
    </div>
  )
}

/* ─── Search Page ────────────────────────────────────────────────── */
function SearchPage({ dark, setPage, setCurrentArticle, articles }: { 
  dark: boolean; setPage: (p: string) => void; setCurrentArticle: (a: Article) => void; articles: Article[] 
}) {
  const [q, setQ] = useState('')
  const [results, setResults] = useState<Article[]>([])
  const [loading, setLoading] = useState(false)
  const t = dark ? 'text-white' : 'text-black'
  const m = dark ? 'text-zinc-400' : 'text-zinc-500'
  const card = dark ? 'bg-black border-zinc-800 hover:border-zinc-600' : 'bg-white border-zinc-200 hover:border-zinc-400'
  
  useEffect(() => {
    if (q.length > 1) {
      setLoading(true);
      fetch(`/api/articles?search=${encodeURIComponent(q)}&limit=20`)
        .then(res => res.json())
        .then(data => {
          setResults(data.articles || [])
        })
        .finally(() => setLoading(false))
    } else {
      setResults([])
    }
  }, [q])

  return (
    <div className="space-y-6">
      <h1 className={`font-black text-3xl tracking-tight ${t}`}>Search</h1>
      <input type="text" value={q} onChange={e => setQ(e.target.value)} placeholder="Search news, coins, topics…" autoFocus
        className={`w-full text-base sm:text-lg px-4 sm:px-5 py-3 sm:py-4 border-2 rounded-sm outline-none transition-colors font-medium ${dark ? 'bg-black border-zinc-700 text-white placeholder-zinc-600 focus:border-zinc-400' : 'bg-white border-zinc-200 text-black placeholder-zinc-400 focus:border-zinc-900'}`} />

      {q.length > 1 ? (
        <div>
          {loading ? (
            <p className={`text-sm ${m} mb-4`}>Searching...</p>
          ) : (
            <>
              <p className={`text-sm ${m} mb-4`}>{results.length} results for "<strong>{q}</strong>"</p>
              <div className="space-y-3">
                {results.map(a => (
                  <div key={a.id} className={`flex gap-4 p-4 border rounded-sm cursor-pointer transition-colors ${card}`}
                    onClick={() => { setCurrentArticle(a); setPage('article') }}>
                    <img src={a.image} alt="" className="w-20 h-16 object-cover rounded-sm flex-shrink-0 bg-zinc-200 hidden sm:block" loading="lazy" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap gap-1 mb-1">
                        <Badge>{a.category}</Badge>
                      </div>
                      <h3 className={`font-semibold text-sm mt-1 mb-1 hover:underline line-clamp-2 ${t}`}>{a.title}</h3>
                      <p className={`text-xs line-clamp-2 ${m}`}>{a.excerpt}</p>
                      <div className={`text-[10px] font-mono mt-2 ${m}`}>{a.source} · {timeAgo(a.publishedAt)}</div>
                    </div>
                  </div>
                ))}
                {results.length === 0 && <p className={m}>No results found for "{q}".</p>}
              </div>
            </>
          )}
        </div>
      ) : (
        <div>
          <p className={`text-sm font-medium ${t} mb-3`}>Popular topics</p>
          <div className="flex flex-wrap gap-2">
            {['Bitcoin', 'Ethereum', 'DeFi', 'NFTs', 'SEC', 'ETF', 'Regulation', 'Altcoins', 'Layer 2', 'Stablecoins', 'BlackRock', 'Solana'].map(tag => (
              <button key={tag} onClick={() => setQ(tag)}
                className={`text-sm px-3 py-1.5 border rounded-sm transition-colors ${dark ? 'border-zinc-700 text-zinc-300 hover:border-zinc-500 hover:text-white' : 'border-zinc-200 text-zinc-700 hover:border-zinc-400 hover:text-black'}`}>
                {tag}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

/* ─── Newsletter Page ────────────────────────────────────────────── */
function NewsletterPage({ dark }: { dark: boolean }) {
  const [email, setEmail] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const t = dark ? 'text-white' : 'text-black'
  const m = dark ? 'text-zinc-400' : 'text-zinc-500'

  return (
    <div className="max-w-lg mx-auto py-12 sm:py-16 text-center space-y-6 px-4">
      <div className={`w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center mx-auto font-black text-2xl ${dark ? 'bg-white text-black' : 'bg-black text-white'}`}>✉</div>
      <h1 className={`font-black text-3xl sm:text-4xl tracking-tight ${t}`}>Free Daily Briefing</h1>
      <p className={`text-sm leading-relaxed ${m}`}>
        The most important crypto news, market data, and analysis — delivered free to your inbox every morning.
        No subscriptions. No paywalls. No spam. Ever.
      </p>
      <div className={`text-sm ${m} space-y-1.5`}>
        <div>📰 5 top stories curated daily</div>
        <div>📈 Market summary & key price moves</div>
        <div>🔍 Regulatory & institutional updates</div>
        <div>🔥 DeFi & protocol highlights</div>
      </div>
      {!submitted ? (
        <div className="space-y-3">
          <input type="email" placeholder="Enter your email address" value={email} onChange={e => setEmail(e.target.value)}
            className={`w-full text-base px-4 py-3 border rounded-sm outline-none ${dark ? 'bg-zinc-900 border-zinc-700 text-white placeholder-zinc-500 focus:border-zinc-400' : 'bg-white border-zinc-200 text-black placeholder-zinc-400 focus:border-zinc-900'}`} />
          <button onClick={() => setSubmitted(true)}
            className={`w-full py-3 rounded-sm font-bold text-sm transition-colors ${dark ? 'bg-white text-black hover:bg-zinc-200' : 'bg-black text-white hover:bg-zinc-800'}`}>
            Subscribe Free — No Credit Card Required
          </button>
          <p className={`text-xs ${m}`}>84,200+ subscribers · Unsubscribe anytime · 100% free</p>
        </div>
      ) : (
        <div className={`p-6 border rounded-sm ${dark ? 'border-green-800 bg-green-950' : 'border-green-200 bg-green-50'}`}>
          <div className="text-green-500 text-3xl mb-2">✓</div>
          <p className={`font-bold ${t}`}>You're subscribed!</p>
          <p className={`text-sm mt-1 ${m}`}>Check your inbox to confirm. You'll get your first briefing tomorrow morning.</p>
        </div>
      )}
    </div>
  )
}

/* ─── About Page ─────────────────────────────────────────────────── */
function AboutPage({ dark }: { dark: boolean }) {
  const t = dark ? 'text-white' : 'text-black'
  const m = dark ? 'text-zinc-400' : 'text-zinc-500'
  const card = dark ? 'bg-black border-zinc-800' : 'bg-white border-zinc-200'

  return (
    <div className="max-w-2xl space-y-8">
      <h1 className={`font-black text-4xl tracking-tight ${t}`}>About CryptoPulse</h1>
      <p className={`text-base leading-relaxed ${m}`}>
        CryptoPulse is a free, independent cryptocurrency news platform delivering real-time news, market intelligence, and analysis. We aggregate from 20+ trusted sources and publish immediately — no paywalls, no subscriptions. Revenue comes from non-intrusive advertising.
      </p>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[['12M+', 'Monthly Readers'], ['100%', 'Free Access'], ['25+', 'RSS Sources'], ['24/7', 'Live Updates']].map(([v, l]) => (
          <div key={l} className={`border rounded-sm p-4 text-center ${card}`}>
            <div className={`font-mono font-black text-2xl ${t}`}>{v}</div>
            <div className={`text-xs ${m} mt-1`}>{l}</div>
          </div>
        ))}
      </div>
      <div className={`space-y-4 text-sm leading-relaxed ${m}`}>
        <p>Founded in 2021, CryptoPulse aggregates news from the world's leading crypto publications in real time. Every article shows its original source and import time so you always know where information comes from.</p>
        <p>We earn revenue through display advertising — never through subscriptions, paywalls, or data sales. Ads are native, non-intrusive, and clearly labeled.</p>
      </div>
    </div>
  )
}

/* ─── 404 Page ───────────────────────────────────────────────────── */
function NotFoundPage({ dark, setPage }: { dark: boolean; setPage: (p: string) => void }) {
  const t = dark ? 'text-white' : 'text-black'
  const m = dark ? 'text-zinc-400' : 'text-zinc-500'
  return (
    <div className="text-center py-24 space-y-4">
      <div className={`font-mono font-black text-8xl ${dark ? 'text-zinc-800' : 'text-zinc-200'}`}>404</div>
      <h1 className={`font-bold text-2xl ${t}`}>Page not found</h1>
      <p className={`text-sm ${m}`}>The page you're looking for doesn't exist or has been moved.</p>
      <button onClick={() => setPage('home')} className={`text-sm font-semibold px-4 py-2 rounded-sm mt-4 ${dark ? 'bg-white text-black hover:bg-zinc-200' : 'bg-black text-white hover:bg-zinc-800'}`}>
        Return home
      </button>
    </div>
  )
}

/* ─── Footer ─────────────────────────────────────────────────────── */
function Footer({ dark, setPage }: { dark: boolean; setPage: (p: string) => void }) {
  const m = dark ? 'text-zinc-500' : 'text-zinc-400'
  const border = dark ? 'border-zinc-800' : 'border-zinc-200'
  const t = dark ? 'text-zinc-300' : 'text-zinc-700'

  return (
    <footer className={`border-t mt-12 pt-10 pb-6 ${border}`}>
      {/* Footer ad */}
      <AdFooter dark={dark} />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8 mb-10">
        <div className="col-span-2 md:col-span-1">
          <div className={`font-bold mb-2 ${dark ? 'text-white' : 'text-black'}`}>CryptoPulse</div>
          <p className={`text-xs leading-relaxed ${m} mt-1`}>Free crypto news, prices, and market intelligence. No paywall, no subscriptions — funded by non-intrusive advertising.</p>
        </div>
        {[
          { title: 'Coverage', links: ['Bitcoin', 'Ethereum', 'DeFi', 'NFTs', 'AI & Web3', 'Regulation'] },
          { title: 'Markets', links: ['Live Prices', 'Market Cap', 'Price Charts', 'Fear & Greed'] },
          { title: 'Info', links: ['About', 'Newsletter', 'Contact', 'Privacy Policy', 'Terms'] },
        ].map(col => (
          <div key={col.title}>
            <div className={`text-[10px] font-mono font-semibold uppercase tracking-widest mb-3 ${m}`}>{col.title}</div>
            <ul className="space-y-2">
              {col.links.map(l => (
                <li key={l}>
                  <button onClick={() => setPage(l.toLowerCase().replace(/[\s&]+/g, '-'))}
                    className={`text-xs hover:underline ${t}`}>{l}</button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className={`border-t pt-5 flex flex-col sm:flex-row items-center justify-between gap-3 ${border}`}>
        <p className={`text-xs ${m}`}>© 2026 CryptoPulse. Free to read, always. Funded by advertising.</p>
        <div className="flex flex-wrap gap-3 justify-center">
          {['Privacy Policy', 'Terms', 'Disclaimer', 'Cookie Policy'].map(l => (
            <button key={l} className={`text-xs ${m} hover:underline`}>{l}</button>
          ))}
        </div>
      </div>
    </footer>
  )
}

/* ─── Root Public Site ───────────────────────────────────────────── */
export default function PublicSite({ darkMode, setDarkMode }: { darkMode: boolean; setDarkMode: (v: boolean) => void }) {
  const [page, setPage] = useState('home')
  const [currentArticle, setCurrentArticle] = useState<Article | null>(null)

  const [articles, setArticles] = useState<Article[]>([])
  const [prices, setPrices] = useState<CryptoPrice[]>([])
  const [categories, setCategories] = useState<CategoryInfo[]>([])
  const [fearGreedIndex, setFearGreedIndex] = useState<FearGreedData | null>(null)
  const [totalArticles, setTotalArticles] = useState(0)
  const [loadingMore, setLoadingMore] = useState(false)
  
  const [loading, setLoading] = useState(true)

  const fetchAppData = async () => {
    try {
      const [artRes, priceRes, catRes, fgRes] = await Promise.all([
        fetch('/api/articles?limit=30'),
        fetch('/api/market-data'),
        fetch('/api/categories'),
        fetch('/api/fear-greed')
      ]);

      if (artRes.ok) {
        const artData = await artRes.json();
        setArticles(artData.articles || []);
        setTotalArticles(artData.total || 0);
      }
      if (priceRes.ok) {
        setPrices(await priceRes.json());
      }
      if (catRes.ok) {
        setCategories(await catRes.json());
      }
      if (fgRes.ok) {
        setFearGreedIndex(await fgRes.json());
      }
    } catch (err) {
      console.error('Failed to fetch data', err);
    } finally {
      setLoading(false);
    }
  }

  const loadMoreArticles = async () => {
    setLoadingMore(true);
    try {
      const res = await fetch(`/api/articles?limit=30&offset=${articles.length}`);
      if (res.ok) {
        const data = await res.json();
        setArticles(prev => [...prev, ...(data.articles || [])]);
        setTotalArticles(data.total || totalArticles);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingMore(false);
    }
  };

  const hasMore = articles.length < totalArticles;

  // Initial fetch and intervals
  useEffect(() => {
    fetchAppData();
    
    const marketInterval = setInterval(() => {
      fetch('/api/market-data').then(r => r.json()).then(data => setPrices(data)).catch(() => {});
      fetch('/api/fear-greed').then(r => r.json()).then(data => setFearGreedIndex(data)).catch(() => {});
    }, 60000); // 1 minute

    return () => {
      clearInterval(marketInterval);
    }
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page, currentArticle]);


  const mainBg = darkMode ? 'bg-[#0a0a0a]' : 'bg-white'
  const CATEGORY_PAGES = ['bitcoin', 'ethereum', 'defi', 'nfts', 'ai', 'ai-web3', 'ai-&-web3', 'regulation', 'markets', 'altcoins']
  const categorySlugs = categories.map(c => c.slug)

  function renderContent() {
    if (loading) return (
      <div className="py-24 text-center">
        <div className={`animate-spin w-8 h-8 mx-auto border-4 border-t-transparent rounded-full ${darkMode ? 'border-white' : 'border-black'}`} />
        <p className={`mt-4 font-mono text-sm ${darkMode ? 'text-zinc-400' : 'text-zinc-500'}`}>Loading CryptoPulse...</p>
      </div>
    );
    if (page === 'home') return <HomePage dark={darkMode} setPage={setPage} setCurrentArticle={setCurrentArticle} articles={articles} prices={prices} loadMore={loadMoreArticles} hasMore={hasMore} loadingMore={loadingMore} />
    if (page === 'breaking') return <BreakingNewsPage dark={darkMode} setPage={setPage} setCurrentArticle={setCurrentArticle} articles={articles} />
    if (page === 'markets' || page === 'live-prices') return <MarketsPage dark={darkMode} prices={prices} />
    if (page === 'article' && currentArticle) return <ArticlePage article={currentArticle} dark={darkMode} setPage={setPage} setCurrentArticle={setCurrentArticle} articles={articles} />
    if (page === 'search') return <SearchPage dark={darkMode} setPage={setPage} setCurrentArticle={setCurrentArticle} articles={articles} />
    if (page === 'newsletter') return <NewsletterPage dark={darkMode} />
    if (page === 'about') return <AboutPage dark={darkMode} />
    if (CATEGORY_PAGES.includes(page) || categorySlugs.includes(page)) return <CategoryPage category={page} dark={darkMode} setPage={setPage} setCurrentArticle={setCurrentArticle} articles={articles} />
    return <NotFoundPage dark={darkMode} setPage={setPage} />
  }

  return (
    <div className={`min-h-screen flex flex-col ${mainBg}`}>
      <PriceTicker dark={darkMode} prices={prices} />
      <NavBar dark={darkMode} setDark={setDarkMode} currentPage={page} setPage={setPage} />


      <div className="max-w-screen-xl mx-auto px-4 py-5 w-full flex-1">
        <div className="flex gap-5 xl:gap-6">

          {/* Left sidebar — categories */}
          <aside className="w-40 flex-shrink-0 hidden xl:block">
            <div className="sticky top-[168px] space-y-0.5">
              <div className={`text-[9px] font-mono font-semibold uppercase tracking-widest mb-2 px-2 ${darkMode ? 'text-zinc-600' : 'text-zinc-400'}`}>Categories</div>
              {categories.map(c => (
                <button key={c.slug} onClick={() => setPage(c.slug)}
                  className={`w-full text-left px-2 py-1.5 text-xs rounded-sm flex items-center justify-between transition-colors ${page === c.slug
                    ? (darkMode ? 'bg-white text-black font-semibold' : 'bg-black text-white font-semibold')
                    : (darkMode ? 'text-zinc-500 hover:bg-zinc-900 hover:text-white' : 'text-zinc-600 hover:bg-zinc-100 hover:text-black')}`}>
                  <span>{c.label || (c as any).name}</span>
                  <span className={`font-mono text-[9px] ${page === c.slug ? 'opacity-50' : (darkMode ? 'text-zinc-700' : 'text-zinc-400')}`}>{(c.count || 0).toLocaleString()}</span>
                </button>
              ))}
              <div className={`w-full h-px my-2 ${darkMode ? 'bg-zinc-800' : 'bg-zinc-200'}`} />
              {[
                { key: 'search', label: 'Search' },
                { key: 'newsletter', label: 'Newsletter' },
                { key: 'about', label: 'About' },
              ].map(n => (
                <button key={n.key} onClick={() => setPage(n.key)}
                  className={`w-full text-left px-2 py-1.5 text-xs rounded-sm transition-colors ${page === n.key
                    ? (darkMode ? 'bg-white text-black font-semibold' : 'bg-black text-white font-semibold')
                    : (darkMode ? 'text-zinc-600 hover:bg-zinc-900 hover:text-white' : 'text-zinc-500 hover:bg-zinc-100 hover:text-black')}`}>
                  {n.label}
                </button>
              ))}
            </div>
          </aside>

          {/* Main content */}
          <main className="flex-1 min-w-0">
            {renderContent()}
            <Footer dark={darkMode} setPage={setPage} />
          </main>

          {/* Right sidebar */}
          <RightSidebar dark={darkMode} setPage={setPage} prices={prices} fearGreedIndex={fearGreedIndex} articles={articles} />
        </div>
      </div>
    </div>
  )
}
