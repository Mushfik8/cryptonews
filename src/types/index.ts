import { Prisma } from '@prisma/client'

// Shared types that augment Prisma types or provide common interfaces

export type ArticleWithRelations = Prisma.ArticleGetPayload<{
  include: {
    category: true
    author: true
    tags: {
      include: {
        tag: true
      }
    }
  }
}>

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  totalPages: number
  hasMore: boolean
}
