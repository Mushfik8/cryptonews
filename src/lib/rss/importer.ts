import { prisma } from '@/lib/prisma'
import { fetchAndParseFeed, ParsedArticle } from './parser'
import slugify from 'slugify'
import crypto from 'crypto'
import readingTime from 'reading-time'

export async function processRssQueue() {
  const sources = await prisma.rssSource.findMany({
    where: {
      enabled: true,
      status: { not: 'OFFLINE' },
    },
  })

  for (const source of sources) {
    await importFromSource(source.id)
  }
}

export async function importFromSource(sourceId: string) {
  const source = await prisma.rssSource.findUnique({ where: { id: sourceId } })
  if (!source || !source.enabled) return

  const startTime = Date.now()
  try {
    const articles = await fetchAndParseFeed(source.url)
    
    let imported = 0
    let duplicates = 0
    let errors = 0

    for (const article of articles) {
      try {
        const urlHash = crypto.createHash('md5').update(article.url).digest('hex')
        
        // Check if already imported
        const existing = await prisma.importedArticle.findUnique({
          where: { urlHash }
        })

        if (existing) {
          duplicates++
          continue
        }

        // Save raw imported article
        const importedArticle = await prisma.importedArticle.create({
          data: {
            title: article.title,
            url: article.url,
            urlHash,
            summary: article.summary,
            content: article.content,
            featuredImage: article.imageUrl,
            originalAuthor: article.author,
            publishedAt: article.publishedAt,
            rssSourceId: source.id,
            processed: false,
          }
        })

        // Immediately process into a drafted or published article depending on settings
        // For this demo, we auto-publish to populate the site
        const slug = slugify(`${article.title}-${Math.random().toString(36).substring(2, 6)}`, { lower: true, strict: true })
        
        const readTimeStats = readingTime(article.content || article.summary || '')

        await prisma.article.create({
          data: {
            title: article.title,
            slug,
            excerpt: article.summary,
            content: article.content || article.summary || '',
            featuredImage: article.imageUrl || 'https://images.unsplash.com/photo-1621416894569-0f39ed31d247?auto=format&fit=crop&w=800&q=80',
            readTime: Math.max(1, Math.ceil(readTimeStats.minutes)),
            status: 'PUBLISHED',
            source: source.name,
            sourceType: 'RSS',
            sourceUrl: article.url,
            originalTitle: article.title,
            originalAuthor: article.author,
            originalPubDate: article.publishedAt,
            importedAt: new Date(),
            categoryId: source.categoryId || (await getDefaultCategory()),
            publishedAt: new Date(),
          }
        })

        await prisma.importedArticle.update({
          where: { id: importedArticle.id },
          data: { processed: true }
        })

        imported++
      } catch (err) {
        console.error(`Error saving article ${article.title}:`, err)
        errors++
      }
    }

    const duration = Date.now() - startTime

    // Update source stats
    await prisma.rssSource.update({
      where: { id: source.id },
      data: {
        lastFetchAt: new Date(),
        articlesImported: { increment: imported },
        duplicateCount: { increment: duplicates },
        failedImports: { increment: errors },
        avgResponseMs: Math.round((source.avgResponseMs + duration) / 2),
        status: errors > 0 ? 'DEGRADED' : 'HEALTHY',
        lastError: errors > 0 ? `Failed to save ${errors} articles` : null,
      }
    })

    // Log feed run
    await prisma.feedLog.create({
      data: {
        rssSourceId: source.id,
        status: errors === 0 ? 'SUCCESS' : (imported > 0 ? 'PARTIAL' : 'FAILED'),
        articlesFound: articles.length,
        articlesNew: imported,
        duplicates,
        errors,
        responseMs: duration,
        errorMessage: errors > 0 ? `Failed to save ${errors} articles` : null,
      }
    })

  } catch (error: any) {
    console.error(`Error importing from source ${source.url}:`, error)
    
    // Log failure
    await prisma.rssSource.update({
      where: { id: source.id },
      data: {
        status: 'OFFLINE',
        failedImports: { increment: 1 },
        lastError: error.message || 'Unknown error',
      }
    })

    await prisma.feedLog.create({
      data: {
        rssSourceId: source.id,
        status: 'FAILED',
        responseMs: Date.now() - startTime,
        errorMessage: error.message || 'Unknown error',
      }
    })
  }
}

async function getDefaultCategory() {
  const cat = await prisma.category.findFirst()
  if (!cat) throw new Error("No categories found in database")
  return cat.id
}
