// Shared TypeScript types for CryptoPulse

export type Article = {
  id: string
  title: string
  slug: string
  category: string
  categorySlug: string
  author: Author
  source: string
  sourceUrl: string
  sourceType: 'MANUAL' | 'RSS'
  publishedAt: string
  readTime: number
  image: string
  excerpt: string
  content: string
  tags: string[]
  views: number
  bookmarks: number
  isBreaking: boolean
  isEditorsPick: boolean
  isTrending: boolean
  isFeatured: boolean
  aiRewritten: boolean
  status: 'PUBLISHED' | 'DRAFT' | 'SCHEDULED' | 'ARCHIVED'
}

export type Author = {
  id: string
  name: string
  handle: string
  avatar: string
  bio: string
  articles: number
  followers: number
}

export type CryptoPrice = {
  rank: number
  symbol: string
  name: string
  price: number
  change1h: number
  change24h: number
  change7d: number
  marketCap: number
  volume24h: number
  sparkline: number[]
  image: string
}

export type RSSSource = {
  id: string
  name: string
  url: string
  category: string
  categoryName: string
  status: 'HEALTHY' | 'DEGRADED' | 'OFFLINE' | 'DISABLED'
  enabled: boolean
  lastFetchAt: string | null
  nextFetchAt: string | null
  articlesImported: number
  failedImports: number
  duplicateCount: number
  avgResponseMs: number
  uptime: number
  lastError: string | null
}

export type FearGreedData = {
  value: number
  label: string
  change: number
  history: number[]
}

export type CategoryInfo = {
  slug: string
  label: string
  count: number
}
