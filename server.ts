import express from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import { prisma } from './src/lib/prisma';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { processRssQueue, importFromSource } from './src/lib/rss/importer';
import { fetchAndParseFeed } from './src/lib/rss/parser';
import crypto from 'crypto';

dotenv.config();

const app = express();
const PORT = 3001;
const JWT_SECRET = process.env.JWT_SECRET || process.env.NEXTAUTH_SECRET || 'super-secret-key-change-me';

app.use(cors());
app.use(express.json({ limit: '50mb' }));

// ─── In-memory market data cache ─────────────────────────────────
let marketCache: any = null;
let marketCacheTime = 0;
const MARKET_CACHE_TTL = 60000; // 60s

let fearGreedCache: any = null;
let fearGreedCacheTime = 0;
const FEAR_GREED_CACHE_TTL = 3600000; // 1hr

// ─── Auth Middleware ─────────────────────────────────────────────
const authMiddleware = (req: any, res: any, next: any) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

// ═══════════════════════════════════════════════════════════════════
// PUBLIC ROUTES
// ═══════════════════════════════════════════════════════════════════

// --- Auth ---
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.status(400).json({ error: 'Invalid credentials' });

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) return res.status(400).json({ error: 'Invalid credentials' });

    const token = jwt.sign({ userId: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// --- Public Articles ---
app.get('/api/articles', async (req, res) => {
  try {
    const limit = Math.min(parseInt((req.query.limit as string) || '30'), 100);
    const offset = parseInt((req.query.offset as string) || '0');
    const category = req.query.category as string | undefined;
    const search = req.query.search as string | undefined;
    const breaking = req.query.breaking as string | undefined;
    const trending = req.query.trending as string | undefined;
    const editorsPick = req.query.editorsPick as string | undefined;

    const where: any = { status: 'PUBLISHED' };

    if (category) {
      where.category = { slug: category };
    }
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { excerpt: { contains: search, mode: 'insensitive' } },
        { content: { contains: search, mode: 'insensitive' } },
      ];
    }
    if (breaking === 'true') where.isBreaking = true;
    if (trending === 'true') where.isTrending = true;
    if (editorsPick === 'true') where.isEditorsPick = true;

    const [articles, total] = await Promise.all([
      prisma.article.findMany({
        where,
        orderBy: { publishedAt: 'desc' },
        skip: offset,
        take: limit,
        include: {
          category: true,
          user: { select: { id: true, name: true, avatar: true } },
        },
      }),
      prisma.article.count({ where }),
    ]);

    // Transform to frontend shape
    const transformed = articles.map(a => ({
      id: a.id,
      title: a.title,
      slug: a.slug,
      category: a.category?.name || 'General',
      categorySlug: a.category?.slug || 'general',
      author: {
        id: a.user?.id || 'system',
        name: a.originalAuthor || a.user?.name || a.source || 'CryptoPulse',
        handle: '',
        avatar: a.user?.avatar || '',
        bio: '',
        articles: 0,
        followers: 0,
      },
      source: a.source || 'CryptoPulse',
      sourceUrl: a.sourceUrl || '',
      sourceType: a.sourceType as 'MANUAL' | 'RSS',
      publishedAt: a.publishedAt?.toISOString() || a.createdAt.toISOString(),
      readTime: a.readTime,
      image: a.featuredImage || '',
      excerpt: a.excerpt || '',
      content: a.content,
      tags: [],
      views: a.views,
      bookmarks: a.bookmarks,
      isBreaking: a.isBreaking,
      isEditorsPick: a.isEditorsPick,
      isTrending: a.isTrending,
      isFeatured: a.isFeatured,
      aiRewritten: a.aiRewritten,
      status: a.status,
    }));

    res.json({ articles: transformed, total, limit, offset });
  } catch (error) {
    console.error('Error fetching articles:', error);
    res.status(500).json({ error: 'Failed to fetch articles' });
  }
});

app.get('/api/articles/:slug', async (req, res) => {
  try {
    const article = await prisma.article.findUnique({
      where: { slug: req.params.slug },
      include: {
        category: true,
        user: { select: { id: true, name: true, avatar: true } },
      },
    });
    if (!article) return res.status(404).json({ error: 'Not found' });

    // Increment views
    await prisma.article.update({
      where: { id: article.id },
      data: { views: { increment: 1 } },
    }).catch(() => {});

    res.json({
      id: article.id,
      title: article.title,
      slug: article.slug,
      category: article.category?.name || 'General',
      categorySlug: article.category?.slug || 'general',
      author: {
        id: article.user?.id || 'system',
        name: article.originalAuthor || article.user?.name || article.source || 'CryptoPulse',
        handle: '',
        avatar: article.user?.avatar || '',
        bio: '',
        articles: 0,
        followers: 0,
      },
      source: article.source || 'CryptoPulse',
      sourceUrl: article.sourceUrl || '',
      sourceType: article.sourceType,
      publishedAt: article.publishedAt?.toISOString() || article.createdAt.toISOString(),
      readTime: article.readTime,
      image: article.featuredImage || '',
      excerpt: article.excerpt || '',
      content: article.content,
      tags: [],
      views: article.views,
      bookmarks: article.bookmarks,
      isBreaking: article.isBreaking,
      isEditorsPick: article.isEditorsPick,
      isTrending: article.isTrending,
      isFeatured: article.isFeatured,
      aiRewritten: article.aiRewritten,
      status: article.status,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch article' });
  }
});

// --- Public Categories ---
app.get('/api/categories', async (_req, res) => {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { name: 'asc' },
    });

    // Get real article counts
    const counts = await prisma.article.groupBy({
      by: ['categoryId'],
      where: { status: 'PUBLISHED' },
      _count: true,
    });

    const countMap = new Map(counts.map(c => [c.categoryId, c._count]));

    const result = categories.map(c => ({
      slug: c.slug,
      label: c.name,
      count: countMap.get(c.id) || 0,
      id: c.id,
    }));

    res.json(result);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

// --- Live Market Data (CoinGecko) ---
app.get('/api/market-data', async (_req, res) => {
  try {
    const now = Date.now();
    if (marketCache && (now - marketCacheTime) < MARKET_CACHE_TTL) {
      return res.json(marketCache);
    }

    const coins = 'bitcoin,ethereum,binancecoin,solana,ripple,dogecoin,cardano,tron,the-open-network,sui';
    const url = `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${coins}&order=market_cap_desc&per_page=20&page=1&sparkline=true&price_change_percentage=1h,24h,7d`;

    const response = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      // Return cache even if stale, or fallback
      if (marketCache) return res.json(marketCache);
      throw new Error(`CoinGecko returned ${response.status}`);
    }

    const data = await response.json();

    const prices = (data as any[]).map((coin: any, i: number) => ({
      rank: i + 1,
      symbol: coin.symbol.toUpperCase(),
      name: coin.name,
      price: coin.current_price || 0,
      change1h: coin.price_change_percentage_1h_in_currency || 0,
      change24h: coin.price_change_percentage_24h || 0,
      change7d: coin.price_change_percentage_7d_in_currency || 0,
      marketCap: coin.market_cap || 0,
      volume24h: coin.total_volume || 0,
      sparkline: coin.sparkline_in_7d?.price?.slice(-24) || [],
      image: coin.image || '',
    }));

    marketCache = prices;
    marketCacheTime = now;

    res.json(prices);
  } catch (error) {
    console.error('Market data error:', error);
    if (marketCache) return res.json(marketCache);
    res.status(500).json({ error: 'Failed to fetch market data' });
  }
});

// --- Fear & Greed Index ---
app.get('/api/fear-greed', async (_req, res) => {
  try {
    const now = Date.now();
    if (fearGreedCache && (now - fearGreedCacheTime) < FEAR_GREED_CACHE_TTL) {
      return res.json(fearGreedCache);
    }

    const response = await fetch('https://api.alternative.me/fng/?limit=7', {
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      if (fearGreedCache) return res.json(fearGreedCache);
      throw new Error(`Fear/Greed API returned ${response.status}`);
    }

    const raw = await response.json();
    const entries = (raw as any).data || [];

    const current = entries[0];
    const previous = entries[1];

    const result = {
      value: parseInt(current?.value || '50'),
      label: current?.value_classification || 'Neutral',
      change: previous ? parseInt(current?.value || '50') - parseInt(previous?.value || '50') : 0,
      history: entries.map((e: any) => parseInt(e.value || '50')).reverse(),
    };

    fearGreedCache = result;
    fearGreedCacheTime = now;

    res.json(result);
  } catch (error) {
    console.error('Fear/Greed error:', error);
    if (fearGreedCache) return res.json(fearGreedCache);
    res.json({ value: 50, label: 'Neutral', change: 0, history: [50] });
  }
});


// ═══════════════════════════════════════════════════════════════════
// ADMIN ROUTES (all require auth)
// ═══════════════════════════════════════════════════════════════════

// --- Dashboard Stats ---
app.get('/api/admin/dashboard', authMiddleware, async (_req, res) => {
  try {
    const [totalArticles, publishedArticles, draftArticles, totalRss, healthyRss, offlineRss] = await Promise.all([
      prisma.article.count(),
      prisma.article.count({ where: { status: 'PUBLISHED' } }),
      prisma.article.count({ where: { status: 'DRAFT' } }),
      prisma.rssSource.count(),
      prisma.rssSource.count({ where: { status: 'HEALTHY' } }),
      prisma.rssSource.count({ where: { status: 'OFFLINE' } }),
    ]);

    const recentArticles = await prisma.article.findMany({
      orderBy: { createdAt: 'desc' },
      take: 10,
      include: { category: true },
    });

    const recentLogs = await prisma.feedLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 10,
      include: { rssSource: true },
    });

    const totalImported = await prisma.importedArticle.count();
    const totalViews = await prisma.article.aggregate({ _sum: { views: true } });

    res.json({
      totalArticles,
      publishedArticles,
      draftArticles,
      totalRss,
      healthyRss,
      offlineRss,
      totalImported,
      totalViews: totalViews._sum.views || 0,
      recentArticles: recentArticles.map(a => ({
        id: a.id,
        title: a.title,
        status: a.status,
        source: a.source || 'Manual',
        sourceType: a.sourceType,
        category: a.category?.name || '',
        publishedAt: a.publishedAt?.toISOString() || a.createdAt.toISOString(),
        views: a.views,
      })),
      recentLogs: recentLogs.map(l => ({
        id: l.id,
        sourceName: l.rssSource?.name || 'Unknown',
        status: l.status,
        articlesNew: l.articlesNew,
        duplicates: l.duplicates,
        errors: l.errors,
        responseMs: l.responseMs,
        createdAt: l.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch dashboard data' });
  }
});

// --- Admin Articles ---
app.get('/api/admin/articles', authMiddleware, async (req, res) => {
  try {
    const limit = Math.min(parseInt((req.query.limit as string) || '50'), 200);
    const offset = parseInt((req.query.offset as string) || '0');
    const status = req.query.status as string | undefined;
    const search = req.query.search as string | undefined;
    const sourceType = req.query.sourceType as string | undefined;

    const where: any = {};
    if (status) where.status = status;
    if (sourceType) where.sourceType = sourceType;
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { source: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [articles, total] = await Promise.all([
      prisma.article.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: offset,
        take: limit,
        include: { category: true, user: { select: { name: true } } },
      }),
      prisma.article.count({ where }),
    ]);

    res.json({
      articles: articles.map(a => ({
        id: a.id,
        title: a.title,
        slug: a.slug,
        status: a.status,
        source: a.source || 'Manual',
        sourceType: a.sourceType,
        category: a.category?.name || '',
        categoryId: a.categoryId,
        author: a.user?.name || a.originalAuthor || 'System',
        featuredImage: a.featuredImage || '',
        publishedAt: a.publishedAt?.toISOString() || null,
        createdAt: a.createdAt.toISOString(),
        updatedAt: a.updatedAt.toISOString(),
        views: a.views,
        isBreaking: a.isBreaking,
        isEditorsPick: a.isEditorsPick,
        isTrending: a.isTrending,
        isFeatured: a.isFeatured,
      })),
      total,
      limit,
      offset,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch articles' });
  }
});

app.get('/api/admin/articles/:id', authMiddleware, async (req, res) => {
  try {
    const article = await prisma.article.findUnique({
      where: { id: req.params.id },
      include: { category: true },
    });
    if (!article) return res.status(404).json({ error: 'Not found' });
    res.json(article);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch article' });
  }
});

app.post('/api/admin/articles', authMiddleware, async (req: any, res) => {
  try {
    const data = req.body;
    const slug = data.slug || data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

    // Check slug uniqueness
    const existing = await prisma.article.findUnique({ where: { slug } });
    const finalSlug = existing ? `${slug}-${Date.now().toString(36)}` : slug;

    // Calculate reading time
    const wordCount = (data.content || '').split(/\s+/).filter(Boolean).length;
    const readTime = Math.max(1, Math.ceil(wordCount / 200));

    const article = await prisma.article.create({
      data: {
        title: data.title,
        slug: finalSlug,
        excerpt: data.excerpt || '',
        content: data.content || '',
        featuredImage: data.featuredImage || null,
        readTime,
        status: data.status || 'DRAFT',
        sourceType: 'MANUAL',
        source: 'CryptoPulse',
        isBreaking: data.isBreaking || false,
        isEditorsPick: data.isEditorsPick || false,
        isTrending: data.isTrending || false,
        isFeatured: data.isFeatured || false,
        categoryId: data.categoryId,
        userId: req.user.userId,
        publishedAt: data.status === 'PUBLISHED' ? new Date() : (data.scheduledAt ? new Date(data.scheduledAt) : null),
        metaTitle: data.metaTitle || null,
        metaDescription: data.metaDescription || null,
      },
    });

    // Update category count
    if (data.status === 'PUBLISHED') {
      await prisma.category.update({
        where: { id: data.categoryId },
        data: { articleCount: { increment: 1 } },
      }).catch(() => {});
    }

    res.json(article);
  } catch (error) {
    console.error('Create article error:', error);
    res.status(500).json({ error: 'Failed to create article' });
  }
});

app.put('/api/admin/articles/:id', authMiddleware, async (req, res) => {
  try {
    const data = req.body;
    const existing = await prisma.article.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ error: 'Not found' });

    // Prevent overwriting MANUAL articles with RSS data
    if (existing.sourceType === 'MANUAL' && data.sourceType === 'RSS') {
      return res.status(400).json({ error: 'Cannot overwrite manual articles with RSS data' });
    }

    const wordCount = (data.content || existing.content).split(/\s+/).filter(Boolean).length;
    const readTime = Math.max(1, Math.ceil(wordCount / 200));

    const wasPublished = existing.status === 'PUBLISHED';
    const willPublish = data.status === 'PUBLISHED';

    const article = await prisma.article.update({
      where: { id: req.params.id },
      data: {
        title: data.title ?? existing.title,
        slug: data.slug ?? existing.slug,
        excerpt: data.excerpt ?? existing.excerpt,
        content: data.content ?? existing.content,
        featuredImage: data.featuredImage ?? existing.featuredImage,
        readTime,
        status: data.status ?? existing.status,
        isBreaking: data.isBreaking ?? existing.isBreaking,
        isEditorsPick: data.isEditorsPick ?? existing.isEditorsPick,
        isTrending: data.isTrending ?? existing.isTrending,
        isFeatured: data.isFeatured ?? existing.isFeatured,
        categoryId: data.categoryId ?? existing.categoryId,
        publishedAt: (!wasPublished && willPublish) ? new Date() : existing.publishedAt,
        metaTitle: data.metaTitle ?? existing.metaTitle,
        metaDescription: data.metaDescription ?? existing.metaDescription,
      },
    });

    res.json(article);
  } catch (error) {
    console.error('Update article error:', error);
    res.status(500).json({ error: 'Failed to update article' });
  }
});

app.delete('/api/admin/articles/:id', authMiddleware, async (req, res) => {
  try {
    // Soft delete: archive instead of hard delete
    const article = await prisma.article.update({
      where: { id: req.params.id },
      data: { status: 'ARCHIVED' },
    });
    res.json({ success: true, article });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete article' });
  }
});

// Hard delete (permanent)
app.delete('/api/admin/articles/:id/permanent', authMiddleware, async (req, res) => {
  try {
    await prisma.article.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to permanently delete article' });
  }
});

// --- Admin Categories ---
app.get('/api/admin/categories', authMiddleware, async (_req, res) => {
  try {
    const categories = await prisma.category.findMany({ orderBy: { name: 'asc' } });

    const counts = await prisma.article.groupBy({
      by: ['categoryId'],
      where: { status: 'PUBLISHED' },
      _count: true,
    });
    const countMap = new Map(counts.map(c => [c.categoryId, c._count]));

    res.json(categories.map(c => ({
      ...c,
      articleCount: countMap.get(c.id) || 0,
    })));
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

app.post('/api/admin/categories', authMiddleware, async (req, res) => {
  try {
    const { name, slug, description } = req.body;
    const category = await prisma.category.create({
      data: { name, slug: slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), description },
    });
    res.json(category);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create category' });
  }
});

app.put('/api/admin/categories/:id', authMiddleware, async (req, res) => {
  try {
    const { name, slug, description } = req.body;
    const category = await prisma.category.update({
      where: { id: req.params.id },
      data: { name, slug, description },
    });
    res.json(category);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update category' });
  }
});

app.delete('/api/admin/categories/:id', authMiddleware, async (req, res) => {
  try {
    await prisma.category.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete category' });
  }
});

// --- RSS Sources ---
app.get('/api/admin/rss-sources', authMiddleware, async (_req, res) => {
  try {
    const sources = await prisma.rssSource.findMany({
      orderBy: { name: 'asc' },
    });

    // Get last imported article for each source
    const lastArticles = await prisma.importedArticle.findMany({
      orderBy: { importedAt: 'desc' },
      distinct: ['rssSourceId'],
      select: { rssSourceId: true, title: true, importedAt: true },
    });
    const lastArticleMap = new Map(lastArticles.map(a => [a.rssSourceId, a]));

    res.json(sources.map(s => ({
      id: s.id,
      name: s.name,
      url: s.url,
      categoryName: s.categoryName || 'General',
      enabled: s.enabled,
      status: s.status,
      lastFetchAt: s.lastFetchAt?.toISOString() || null,
      nextFetchAt: s.nextFetchAt?.toISOString() || null,
      articlesImported: s.articlesImported,
      failedImports: s.failedImports,
      duplicateCount: s.duplicateCount,
      avgResponseMs: s.avgResponseMs,
      uptime: s.uptime,
      lastError: s.lastError,
      lastImportedArticle: lastArticleMap.get(s.id)?.title || null,
      lastImportedAt: lastArticleMap.get(s.id)?.importedAt?.toISOString() || null,
    })));
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch RSS sources' });
  }
});

app.post('/api/admin/rss/refresh', authMiddleware, async (_req, res) => {
  try {
    processRssQueue().catch(err => console.error('RSS refresh error:', err));
    res.json({ message: 'RSS refresh triggered for all feeds' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to trigger refresh' });
  }
});

app.post('/api/admin/rss/refresh/:id', authMiddleware, async (req, res) => {
  try {
    importFromSource(req.params.id).catch(err => console.error('Single feed refresh error:', err));
    res.json({ message: 'Feed refresh triggered' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to refresh feed' });
  }
});

app.post('/api/admin/rss/test/:id', authMiddleware, async (req, res) => {
  try {
    const source = await prisma.rssSource.findUnique({ where: { id: req.params.id } });
    if (!source) return res.status(404).json({ error: 'Source not found' });

    const startTime = Date.now();
    const articles = await fetchAndParseFeed(source.url);
    const duration = Date.now() - startTime;

    res.json({
      success: true,
      url: source.url,
      articlesFound: articles.length,
      responseMs: duration,
      sampleTitles: articles.slice(0, 3).map(a => a.title),
    });
  } catch (error: any) {
    res.json({
      success: false,
      error: error.message || 'Feed test failed',
    });
  }
});

app.post('/api/admin/rss/retry/:id', authMiddleware, async (req, res) => {
  try {
    // Reset status to HEALTHY and retry
    await prisma.rssSource.update({
      where: { id: req.params.id },
      data: { status: 'HEALTHY', lastError: null },
    });

    importFromSource(req.params.id).catch(err => console.error('Retry error:', err));
    res.json({ message: 'Feed retry triggered' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to retry feed' });
  }
});

// Toggle enable/disable
app.put('/api/admin/rss-sources/:id', authMiddleware, async (req, res) => {
  try {
    const { enabled } = req.body;
    const source = await prisma.rssSource.update({
      where: { id: req.params.id },
      data: { enabled },
    });
    res.json(source);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update RSS source' });
  }
});

// --- RSS Monitor ---
app.get('/api/admin/rss/monitor', authMiddleware, async (_req, res) => {
  try {
    const [totalSources, activeSources, offlineSources, degradedSources] = await Promise.all([
      prisma.rssSource.count(),
      prisma.rssSource.count({ where: { status: 'HEALTHY', enabled: true } }),
      prisma.rssSource.count({ where: { status: 'OFFLINE' } }),
      prisma.rssSource.count({ where: { status: 'DEGRADED' } }),
    ]);

    const totalImported = await prisma.importedArticle.count();
    const failedTotal = await prisma.feedLog.count({ where: { status: 'FAILED' } });

    const recentImports = await prisma.importedArticle.findMany({
      orderBy: { importedAt: 'desc' },
      take: 20,
      include: { rssSource: { select: { name: true } } },
    });

    const lastSync = await prisma.feedLog.findFirst({
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true },
    });

    const queueSize = await prisma.importedArticle.count({ where: { processed: false } });

    res.json({
      totalSources,
      activeSources,
      offlineSources,
      degradedSources,
      totalImported,
      failedTotal,
      queueSize,
      lastSyncAt: lastSync?.createdAt?.toISOString() || null,
      recentImports: recentImports.map(i => ({
        id: i.id,
        title: i.title,
        source: i.rssSource?.name || 'Unknown',
        importedAt: i.importedAt.toISOString(),
        processed: i.processed,
      })),
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch monitor data' });
  }
});

// --- Media Library ---
app.get('/api/admin/media', authMiddleware, async (req, res) => {
  try {
    const limit = parseInt((req.query.limit as string) || '50');
    const offset = parseInt((req.query.offset as string) || '0');
    const search = req.query.search as string | undefined;

    const where: any = {};
    if (search) {
      where.OR = [
        { filename: { contains: search, mode: 'insensitive' } },
        { alt: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [media, total] = await Promise.all([
      prisma.media.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: offset,
        take: limit,
      }),
      prisma.media.count({ where }),
    ]);

    res.json({ media, total });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch media' });
  }
});

app.post('/api/admin/media/upload', authMiddleware, async (req, res) => {
  try {
    const { filename, url, mimeType, size, width, height, alt } = req.body;

    const media = await prisma.media.create({
      data: {
        filename: filename || 'uploaded-image',
        url,
        mimeType: mimeType || 'image/jpeg',
        size: size || 0,
        width: width || null,
        height: height || null,
        alt: alt || '',
      },
    });

    res.json(media);
  } catch (error) {
    res.status(500).json({ error: 'Failed to upload media' });
  }
});

app.delete('/api/admin/media/:id', authMiddleware, async (req, res) => {
  try {
    await prisma.media.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete media' });
  }
});

// ═══════════════════════════════════════════════════════════════════
// BACKGROUND WORKERS
// ═══════════════════════════════════════════════════════════════════

// RSS import every 5 minutes
setInterval(() => {
  console.log('[RSS Worker] Running background RSS refresh...');
  processRssQueue().catch(err => console.error('[RSS Worker] Error:', err));
}, 300000);

// Pre-warm market data cache on startup
setTimeout(async () => {
  try {
    console.log('[Market] Pre-warming market data cache...');
    const coins = 'bitcoin,ethereum,binancecoin,solana,ripple,dogecoin,cardano,tron,the-open-network,sui';
    const url = `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${coins}&order=market_cap_desc&per_page=20&page=1&sparkline=true&price_change_percentage=1h,24h,7d`;
    const response = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(10000) });
    if (response.ok) {
      const data = await response.json();
      marketCache = (data as any[]).map((coin: any, i: number) => ({
        rank: i + 1,
        symbol: coin.symbol.toUpperCase(),
        name: coin.name,
        price: coin.current_price || 0,
        change1h: coin.price_change_percentage_1h_in_currency || 0,
        change24h: coin.price_change_percentage_24h || 0,
        change7d: coin.price_change_percentage_7d_in_currency || 0,
        marketCap: coin.market_cap || 0,
        volume24h: coin.total_volume || 0,
        sparkline: coin.sparkline_in_7d?.price?.slice(-24) || [],
        image: coin.image || '',
      }));
      marketCacheTime = Date.now();
      console.log(`[Market] Cached ${marketCache.length} coins`);
    }
  } catch (e) {
    console.error('[Market] Pre-warm failed:', e);
  }
}, 2000);

// ═══════════════════════════════════════════════════════════════════
// START
// ═══════════════════════════════════════════════════════════════════

app.listen(PORT, () => {
  console.log(`Backend API running on http://localhost:${PORT}`);
});
