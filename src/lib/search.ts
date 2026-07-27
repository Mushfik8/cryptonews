import { prisma } from '@/lib/prisma'
import { Prisma } from '@prisma/client'

export async function searchArticles(query: string, page = 1, limit = 10) {
  const skip = (page - 1) * limit
  
  // Use PostgreSQL full text search if query is provided
  let where: Prisma.ArticleWhereInput = { status: 'PUBLISHED' }
  
  if (query && query.trim() !== '') {
    // Basic ilike search for title/excerpt (In a real production app, use actual full text search config)
    where = {
      ...where,
      OR: [
        { title: { contains: query, mode: 'insensitive' } },
        { excerpt: { contains: query, mode: 'insensitive' } },
        { tags: { some: { tag: { name: { contains: query, mode: 'insensitive' } } } } }
      ]
    }
  }

  const [total, articles] = await Promise.all([
    prisma.article.count({ where }),
    prisma.article.findMany({
      where,
      orderBy: { publishedAt: 'desc' },
      skip,
      take: limit,
      include: {
        category: true,
        author: true,
        tags: { include: { tag: true } }
      }
    })
  ])

  return {
    articles,
    total,
    page,
    totalPages: Math.ceil(total / limit)
  }
}
